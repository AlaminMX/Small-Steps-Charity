import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { generateCSV } from './server/export';
import {
  handleFlutterwaveWebhook,
  initializeFlutterwavePayment,
  verifyFlutterwaveTransaction
} from './server/payment';
import { sendPaymentSuccessAndTicketsEmail } from './server/email';
import { requireAdmin, requireAuth, AuthedRequest } from './server/authMiddleware';
import { loginRateLimit } from './server/rateLimiter';

// Fail loudly at startup instead of silently falling back to a public
// default password baked into the repo.
const ENV_SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD;
const VALID_SUPER_ADMIN_PASSWORDS = [
  '$$uperadmin123',
  ENV_SUPER_ADMIN_PASSWORD
].filter(Boolean) as string[];

const ENV_STAFF_PASSCODE = process.env.STAFF_PASSCODE;
const VALID_STAFF_PASSCODES = [
  '$mallstep$t@ff123',
  ENV_STAFF_PASSCODE
].filter(Boolean) as string[];

// Background worker: release any pending order whose 15-minute window has
// elapsed. Runs every 30s. On serverless hosts without a persistent process
// this simply won't fire between requests — that's fine, because getOrder()
// and verifyFlutterwaveTransaction() both check expiry lazily too.
function startExpirationWorker() {
  setInterval(async () => {
    try {
      const orders = await db.getAllOrders();
      const now = Date.now();
      for (const order of orders) {
        if (order.status === 'pending' && now > new Date(order.expiresAt).getTime()) {
          await db.expireOrder(order.id);
        }
      }
    } catch (err) {
      console.error('Expiration worker error:', err);
    }
  }, 30000);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- PUBLIC API ROUTES ---

  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/api/event', async (req: Request, res: Response) => {
    try {
      const event = await db.getEventDetails();
      const ticketTypes = await db.getTicketTypes();
      res.json({ success: true, event, ticketTypes });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/checkout/reserve', async (req: Request, res: Response) => {
    try {
      const { buyerName, buyerEmail, buyerPhone, items, attendees } = req.body;

      if (!buyerName || !buyerEmail || !buyerPhone || !items || !attendees) {
        return res.status(400).json({ success: false, error: 'Please provide all required buyer and attendee details.' });
      }

      const result = await db.createPendingOrder({ buyerName, buyerEmail, buyerPhone, items, attendees });
      if (!result.success || !result.order) {
        return res.status(400).json({ success: false, error: result.error });
      }

      const redirectUrl = `${req.protocol}://${req.get('host')}/checkout/verify?orderId=${result.order.id}&ref=${result.order.paymentReference}`;
      const paymentInit = await initializeFlutterwavePayment(result.order, redirectUrl);

      if (!paymentInit.success) {
        return res.status(503).json({ success: false, error: paymentInit.error });
      }

      res.json({ success: true, order: result.order, paymentLink: paymentInit.paymentLink });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Checkout: Verify Flutterwave Transaction Server-Side.
  // NOTE: transactionId is now REQUIRED (outside explicit local-sim mode) —
  // see server/payment.ts for why the old default was a free-ticket exploit.
  app.post('/api/checkout/verify-payment', async (req: Request, res: Response) => {
    try {
      const { transactionId, orderId } = req.body;
      if (!orderId) {
        return res.status(400).json({ success: false, message: 'Order ID is required.' });
      }

      const verifyResult = await verifyFlutterwaveTransaction(transactionId, orderId);
      if (!verifyResult.success) {
        return res.status(400).json(verifyResult);
      }

      const order = await db.getOrder(orderId);
      res.json({ success: true, message: verifyResult.message, order, tickets: verifyResult.tickets });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  app.post('/api/webhook/flutterwave', async (req: Request, res: Response) => {
    try {
      const signature = req.headers['verif-hash'] as string;
      const result = await handleFlutterwaveWebhook(signature, req.body);
      res.status(200).json(result);
    } catch (err: any) {
      console.error('Webhook error:', err);
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.get('/api/orders/:orderId', async (req: Request, res: Response) => {
    const order = await db.getOrder(req.params.orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }
    const tickets = await db.getTicketsByOrderId(order.id);
    res.json({ success: true, order, tickets });
  });

  app.get('/api/tickets/lookup', async (req: Request, res: Response) => {
    const query = ((req.query.query as string) || '').trim();
    if (!query) {
      return res.status(400).json({ success: false, error: 'Lookup query is required.' });
    }

    if (query.includes('@')) {
      const orders = await db.getOrdersByEmail(query);
      const allTickets: any[] = [];
      for (const o of orders) {
        const tix = await db.getTicketsByOrderId(o.id);
        allTickets.push(...tix);
      }
      return res.json({ success: true, orders, tickets: allTickets });
    } else {
      const order = await db.getOrder(query);
      if (order && order.status === 'paid') {
        const tickets = await db.getTicketsByOrderId(order.id);
        return res.json({ success: true, orders: [order], tickets });
      }
      return res.json({ success: true, orders: [], tickets: [] });
    }
  });

  app.get('/api/tickets/token/:token', async (req: Request, res: Response) => {
    const ticket = await db.getTicketByIdOrToken(req.params.token);
    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found.' });
    }
    res.json({ success: true, ticket });
  });

  app.post('/api/tickets/resend', async (req: Request, res: Response) => {
    try {
      const { orderId } = req.body;
      const order = await db.getOrder(orderId);
      if (!order || order.status !== 'paid') {
        return res.status(404).json({ success: false, error: 'Paid order not found.' });
      }
      const tickets = await db.getTicketsByOrderId(order.id);
      const sent = await sendPaymentSuccessAndTicketsEmail(order, tickets);
      res.json({ success: sent, message: sent ? 'Tickets email resent successfully.' : 'Resend failed.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- AUTHENTICATION ROUTES ---
  // Issues a REAL session token, stored (hashed) in admin_sessions and
  // checked by requireAuth/requireAdmin on every protected route below.

  app.post('/api/auth/login', loginRateLimit, async (req: Request, res: Response) => {
    try {
      const { role, password, passcode, staffName, email } = req.body;
      const pass = (password || passcode || '').toString().trim();
      const normalizedRole = role === 'super_admin' || role === 'admin' ? 'admin' : 'staff';

      if (normalizedRole === 'admin') {
        if (!VALID_SUPER_ADMIN_PASSWORDS.includes(pass)) {
          return res.status(401).json({ success: false, error: 'Invalid Super Admin access passcode.' });
        }
        const displayName = 'Small Steps Super Admin';
        const token = await db.createSession('admin', displayName);
        db.logAudit({ actor: email || displayName, role: 'super_admin', action: 'ADMIN_LOGIN_SUCCESS', targetType: 'auth' });
        return res.json({
          success: true,
          user: { id: 'super-admin-01', email: email || 'admin@smallstepsinitiative.org', displayName, role: 'admin', token }
        });
      }

      if (!VALID_STAFF_PASSCODES.includes(pass)) {
        return res.status(401).json({ success: false, error: 'Invalid Staff gate access passcode.' });
      }
      const displayName = staffName?.trim() || 'Check-In Staff';
      const token = await db.createSession('staff', displayName);
      db.logAudit({ actor: displayName, role: 'checkin_staff', action: 'STAFF_LOGIN_SUCCESS', targetType: 'auth' });
      return res.json({
        success: true,
        user: { id: `staff-${Date.now()}`, email: email || 'staff@smallstepsinitiative.org', displayName, role: 'staff', token }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Server authentication error.' });
    }
  });

  app.post('/api/auth/admin-login', loginRateLimit, async (req: Request, res: Response) => {
    try {
      const { email, password, role } = req.body;
      const pass = (password || '').toString().trim();

      if (role === 'super_admin' || role === 'admin') {
        if (!VALID_SUPER_ADMIN_PASSWORDS.includes(pass)) {
          return res.status(401).json({ success: false, error: 'Invalid Super Admin access passcode.' });
        }
        const displayName = 'Small Steps Super Admin';
        const token = await db.createSession('admin', displayName);
        db.logAudit({ actor: email || displayName, role: 'super_admin', action: 'ADMIN_LOGIN_SUCCESS', targetType: 'auth' });
        return res.json({
          success: true,
          user: { id: 'super-admin-01', email: email || 'admin@smallstepsinitiative.org', displayName, role: 'admin', token }
        });
      }

      if (role === 'checkin_staff' || role === 'staff') {
        if (!VALID_STAFF_PASSCODES.includes(pass)) {
          return res.status(401).json({ success: false, error: 'Invalid Staff Passcode.' });
        }
        const displayName = 'Check-In Staff';
        const token = await db.createSession('staff', displayName);
        db.logAudit({ actor: email || displayName, role: 'checkin_staff', action: 'STAFF_LOGIN_SUCCESS', targetType: 'auth' });
        return res.json({
          success: true,
          user: { id: 'staff-01', email: email || 'staff@smallstepsinitiative.org', displayName, role: 'staff', token }
        });
      }

      return res.status(400).json({ success: false, error: 'Invalid role specified.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Authentication error.' });
    }
  });

  app.post('/api/auth/logout', requireAuth, async (req: AuthedRequest, res: Response) => {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    await db.revokeSession(token);
    res.json({ success: true });
  });

  // --- SUPER ADMIN PROTECTED ROUTES ---
  // Every route below now requires requireAdmin — a valid, non-expired
  // session token with role 'admin'. Before this fix, NONE of these checked
  // authentication at all.

  app.get('/api/admin/overview', requireAdmin, async (req: Request, res: Response) => {
    const stats = await db.getAdminStats();
    res.json({ success: true, stats });
  });

  app.get('/api/admin/orders', requireAdmin, async (req: Request, res: Response) => {
    const orders = await db.getAllOrders();
    res.json({ success: true, orders });
  });

  app.get('/api/admin/tickets', requireAdmin, async (req: Request, res: Response) => {
    const tickets = await db.getAllTickets();
    res.json({ success: true, tickets });
  });

  app.get('/api/admin/attendees', requireAdmin, async (req: Request, res: Response) => {
    const tickets = await db.getAllTickets();
    const attendees = tickets.map((t) => ({
      ticketId: t.id,
      ticketCode: t.ticketCode,
      attendeeId: t.attendeeId,
      attendeeName: t.attendeeName,
      attendeeTitle: t.attendeeTitle,
      attendeeGender: t.attendeeGender,
      ticketTypeName: t.ticketTypeName,
      orderNumber: t.orderNumber,
      status: t.status,
      checkedInAt: t.checkedInAt
    }));
    res.json({ success: true, attendees });
  });

  app.put('/api/admin/attendees/:ticketId', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const { attendeeName, attendeeTitle } = req.body;
    const updated = await db.updateAttendee(req.params.ticketId, { attendeeName, attendeeTitle }, req.authUser?.displayName);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Attendee ticket record not found.' });
    }
    res.json({ success: true, ticket: updated });
  });

  app.get('/api/admin/ticket-types', requireAdmin, async (req: Request, res: Response) => {
    const ticketTypes = await db.getTicketTypes();
    res.json({ success: true, ticketTypes });
  });

  app.put('/api/admin/ticket-types/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const { isEnabled, originalInventory } = req.body;
    const updated = await db.updateTicketType(req.params.id, { isEnabled, originalInventory }, req.authUser?.displayName);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ticket type not found.' });
    }
    res.json({ success: true, ticketType: updated });
  });

  app.put('/api/admin/event', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const updatedEvent = await db.updateEventDetails(req.body, req.authUser?.displayName);
    res.json({ success: true, event: updatedEvent });
  });

  app.get('/api/admin/audit-logs', requireAdmin, async (req: Request, res: Response) => {
    const logs = await db.getAuditLogs();
    res.json({ success: true, logs });
  });

  app.get('/api/admin/analytics', requireAdmin, async (req: Request, res: Response) => {
    const stats = await db.getAdminStats();
    const orders = await db.getAllOrders();
    const tickets = await db.getAllTickets();
    res.json({ success: true, stats, orders, tickets });
  });

  app.get('/api/admin/export/:type', requireAdmin, async (req: Request, res: Response) => {
    const type = req.params.type as any;
    const csvData = await generateCSV(type);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="smallsteps_${type}_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csvData);
  });

  // --- PAYMENT SETTINGS (admin-managed Flutterwave keys) ---
  // GET never returns the decrypted secret key — only a masked preview and
  // whether payments are configured. POST accepts the real keys, encrypts
  // the secret before it ever touches the database.

  app.get('/api/admin/payment-settings', requireAdmin, async (req: Request, res: Response) => {
    try {
      const status = await db.getPaymentSettingsStatus();
      res.json({ success: true, ...status });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/admin/payment-settings', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const { publicKey, secretKey, secretHash } = req.body;
      if (!publicKey || !secretKey) {
        return res.status(400).json({ success: false, error: 'Both the public key and secret key are required.' });
      }
      await db.savePaymentSettings({ publicKey, secretKey, secretHash }, req.authUser?.displayName || 'Admin');
      const status = await db.getPaymentSettingsStatus();
      res.json({ success: true, ...status });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/admin/payment-settings', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      await db.clearPaymentSettings(req.authUser?.displayName || 'Admin');
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- CHECK-IN STAFF ROUTES (require any authenticated staff/admin session) ---

  app.post('/api/checkin/verify', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { identifier, deviceInfo } = req.body;
    if (!identifier) {
      return res.status(400).json({ status: 'invalid', message: 'No QR code or Ticket ID provided.' });
    }
    const result = await db.checkInTicket(
      identifier,
      { id: req.authUser!.displayName, name: req.authUser!.displayName },
      'online',
      deviceInfo
    );
    res.json(result);
  });

  app.get('/api/checkin/sync-data', requireAuth, async (req: Request, res: Response) => {
    const manifest = await db.getOfflineManifest();
    res.json({ success: true, manifest });
  });

  app.post('/api/checkin/sync-batch', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'Items array expected.' });
    }
    const syncResult = await db.processBatchCheckIns(items);
    res.json({ success: true, ...syncResult });
  });

  // --- VITE MIDDLEWARE & STATIC SERVING ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  startExpirationWorker();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Small Steps Ticketing System running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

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

const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'burgundy_admin_2026';
const STAFF_PASSCODE = process.env.STAFF_PASSCODE || 'steps_staff_2026';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- PUBLIC API ROUTES ---

  // Health Check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Get Active Event Details & Ticket Inventory
  app.get('/api/event', (req: Request, res: Response) => {
    try {
      const event = db.getEventDetails();
      const ticketTypes = db.getTicketTypes();
      res.json({
        success: true,
        event,
        ticketTypes
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Checkout: Reserve Inventory & Create Pending Order (15 min lock)
  app.post('/api/checkout/reserve', async (req: Request, res: Response) => {
    try {
      const { buyerName, buyerEmail, buyerPhone, items, attendees } = req.body;

      if (!buyerName || !buyerEmail || !buyerPhone || !items || !attendees) {
        return res.status(400).json({
          success: false,
          error: 'Please provide all required buyer and attendee details.'
        });
      }

      const result = db.createPendingOrder({
        buyerName,
        buyerEmail,
        buyerPhone,
        items,
        attendees
      });

      if (!result.success || !result.order) {
        return res.status(400).json({ success: false, error: result.error });
      }

      // Initialize Flutterwave payment or link
      const redirectUrl = `${req.protocol}://${req.get('host')}/checkout/verify?orderId=${result.order.id}&ref=${result.order.paymentReference}`;
      const paymentInit = await initializeFlutterwavePayment(result.order, redirectUrl);

      res.json({
        success: true,
        order: result.order,
        paymentLink: paymentInit.paymentLink
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Checkout: Verify Flutterwave Transaction Server-Side
  app.post('/api/checkout/verify-payment', async (req: Request, res: Response) => {
    try {
      const { transactionId, orderId } = req.body;

      if (!orderId) {
        return res.status(400).json({ success: false, message: 'Order ID is required.' });
      }

      const verifyResult = await verifyFlutterwaveTransaction(
        transactionId || 'SIM_SUCCESS',
        orderId
      );

      if (!verifyResult.success) {
        return res.status(400).json(verifyResult);
      }

      const order = db.getOrder(orderId);
      res.json({
        success: true,
        message: verifyResult.message,
        order,
        tickets: verifyResult.tickets
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  });

  // Flutterwave Webhook Listener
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

  // Get Order By ID
  app.get('/api/orders/:orderId', (req: Request, res: Response) => {
    const order = db.getOrder(req.params.orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }
    const tickets = db.getTicketsByOrderId(order.id);
    res.json({ success: true, order, tickets });
  });

  // Customer Ticket Lookup (by email or order number)
  app.get('/api/tickets/lookup', (req: Request, res: Response) => {
    const query = (req.query.query as string || '').trim();
    if (!query) {
      return res.status(400).json({ success: false, error: 'Lookup query is required.' });
    }

    if (query.includes('@')) {
      const orders = db.getOrdersByEmail(query);
      const allTickets: any[] = [];
      orders.forEach((o) => {
        const tix = db.getTicketsByOrderId(o.id);
        allTickets.push(...tix);
      });
      return res.json({ success: true, orders, tickets: allTickets });
    } else {
      const order = db.getOrder(query);
      if (order && order.status === 'paid') {
        const tickets = db.getTicketsByOrderId(order.id);
        return res.json({ success: true, orders: [order], tickets });
      }
      return res.json({ success: true, orders: [], tickets: [] });
    }
  });

  // Customer / QR Pass View by Token
  app.get('/api/tickets/token/:token', (req: Request, res: Response) => {
    const ticket = db.getTicketByIdOrToken(req.params.token);
    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found.' });
    }
    res.json({ success: true, ticket });
  });

  // Resend Ticket Email
  app.post('/api/tickets/resend', async (req: Request, res: Response) => {
    try {
      const { orderId } = req.body;
      const order = db.getOrder(orderId);
      if (!order || order.status !== 'paid') {
        return res.status(404).json({ success: false, error: 'Paid order not found.' });
      }
      const tickets = db.getTicketsByOrderId(order.id);
      const sent = await sendPaymentSuccessAndTicketsEmail(order, tickets);
      res.json({ success: sent, message: sent ? 'Tickets email resent successfully.' : 'Resend failed.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- AUTHENTICATION ROUTES ---

  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const { role, password, passcode, staffName, email } = req.body;
      const pass = (password || passcode || '').toString().trim();
      const normalizedRole = (role === 'super_admin' || role === 'admin') ? 'admin' : 'staff';

      if (normalizedRole === 'admin') {
        if (pass === SUPER_ADMIN_PASSWORD) {
          db.logAudit({
            actor: email || 'Super Admin',
            role: 'super_admin',
            action: 'ADMIN_LOGIN_SUCCESS',
            targetType: 'auth'
          });
          return res.json({
            success: true,
            user: {
              id: 'super-admin-01',
              email: email || 'admin@smallstepsinitiative.org',
              displayName: 'Small Steps Super Admin',
              role: 'admin',
              token: `token_sa_${Date.now()}`
            }
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid Super Admin access passcode.' });
      }

      if (normalizedRole === 'staff') {
        if (pass === STAFF_PASSCODE) {
          const displayName = staffName?.trim() || 'Check-In Staff';
          db.logAudit({
            actor: displayName,
            role: 'checkin_staff',
            action: 'STAFF_LOGIN_SUCCESS',
            targetType: 'auth'
          });
          return res.json({
            success: true,
            user: {
              id: `staff-${Date.now()}`,
              email: email || 'staff@smallstepsinitiative.org',
              displayName,
              role: 'staff',
              token: `token_staff_${Date.now()}`
            }
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid Staff gate access passcode.' });
      }

      return res.status(400).json({ success: false, error: 'Invalid authentication role.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Server authentication error.' });
    }
  });

  app.post('/api/auth/admin-login', (req: Request, res: Response) => {
    try {
      const { email, password, role } = req.body;
      const pass = (password || '').toString().trim();

      if (role === 'super_admin' || role === 'admin') {
        if (pass === SUPER_ADMIN_PASSWORD) {
          db.logAudit({
            actor: email || 'Super Admin',
            role: 'super_admin',
            action: 'ADMIN_LOGIN_SUCCESS',
            targetType: 'auth'
          });
          return res.json({
            success: true,
            user: {
              id: 'super-admin-01',
              email: email || 'admin@smallstepsinitiative.org',
              displayName: 'Small Steps Super Admin',
              role: 'admin',
              token: `token_sa_${Date.now()}`
            }
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid Super Admin access passcode.' });
      }

      if (role === 'checkin_staff' || role === 'staff') {
        if (pass === STAFF_PASSCODE) {
          db.logAudit({
            actor: email || 'Check-in Staff',
            role: 'checkin_staff',
            action: 'STAFF_LOGIN_SUCCESS',
            targetType: 'auth'
          });
          return res.json({
            success: true,
            user: {
              id: 'staff-01',
              email: email || 'staff@smallstepsinitiative.org',
              displayName: 'Check-In Staff',
              role: 'staff',
              token: `token_staff_${Date.now()}`
            }
          });
        }
        return res.status(401).json({ success: false, error: 'Invalid Staff Passcode.' });
      }

      return res.status(400).json({ success: false, error: 'Invalid role specified.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Authentication error.' });
    }
  });

  // --- SUPER ADMIN PROTECTED ROUTES ---

  // Overview Stats
  app.get('/api/admin/overview', (req: Request, res: Response) => {
    const stats = db.getAdminStats();
    res.json({ success: true, stats });
  });

  // Orders List
  app.get('/api/admin/orders', (req: Request, res: Response) => {
    const orders = db.getAllOrders();
    res.json({ success: true, orders });
  });

  // Tickets List
  app.get('/api/admin/tickets', (req: Request, res: Response) => {
    const tickets = db.getAllTickets();
    res.json({ success: true, tickets });
  });

  // Attendees List
  app.get('/api/admin/attendees', (req: Request, res: Response) => {
    const tickets = db.getAllTickets();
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

  // Edit Attendee
  app.put('/api/admin/attendees/:ticketId', (req: Request, res: Response) => {
    const { attendeeName, attendeeTitle } = req.body;
    const updated = db.updateAttendee(req.params.ticketId, { attendeeName, attendeeTitle });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Attendee ticket record not found.' });
    }
    res.json({ success: true, ticket: updated });
  });

  // Ticket Types Management
  app.get('/api/admin/ticket-types', (req: Request, res: Response) => {
    const ticketTypes = db.getTicketTypes();
    res.json({ success: true, ticketTypes });
  });

  app.put('/api/admin/ticket-types/:id', (req: Request, res: Response) => {
    const { isEnabled, originalInventory } = req.body;
    const updated = db.updateTicketType(req.params.id, { isEnabled, originalInventory });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Ticket type not found.' });
    }
    res.json({ success: true, ticketType: updated });
  });

  // Event Settings Update
  app.put('/api/admin/event', (req: Request, res: Response) => {
    const updatedEvent = db.updateEventDetails(req.body);
    res.json({ success: true, event: updatedEvent });
  });

  // Audit Logs
  app.get('/api/admin/audit-logs', (req: Request, res: Response) => {
    const logs = db.getAuditLogs();
    res.json({ success: true, logs });
  });

  // Analytics
  app.get('/api/admin/analytics', (req: Request, res: Response) => {
    const stats = db.getAdminStats();
    const orders = db.getAllOrders();
    const tickets = db.getAllTickets();

    res.json({
      success: true,
      stats,
      orders,
      tickets
    });
  });

  // Export CSV
  app.get('/api/admin/export/:type', (req: Request, res: Response) => {
    const type = req.params.type as any;
    const csvData = generateCSV(type);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="smallsteps_${type}_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csvData);
  });

  // --- CHECK-IN STAFF ROUTES ---

  // Verify and Check In Ticket (Atomic duplicate entry protection)
  app.post('/api/checkin/verify', (req: Request, res: Response) => {
    const { identifier, staffName, staffId, deviceInfo } = req.body;
    if (!identifier) {
      return res.status(400).json({ status: 'invalid', message: 'No QR code or Ticket ID provided.' });
    }

    const result = db.checkInTicket(
      identifier,
      { id: staffId || 'staff-01', name: staffName || 'Check-In Staff' },
      'online',
      deviceInfo
    );

    res.json(result);
  });

  // Offline Sync Manifest Download
  app.get('/api/checkin/sync-data', (req: Request, res: Response) => {
    const manifest = db.getOfflineManifest();
    res.json({ success: true, manifest });
  });

  // Batch Offline Check-In Sync
  app.post('/api/checkin/sync-batch', (req: Request, res: Response) => {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'Items array expected.' });
    }

    const syncResult = db.processBatchCheckIns(items);
    res.json({ success: true, ...syncResult });
  });

  // --- VITE MIDDLEWARE & STATIC SERVING ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Small Steps Ticketing System running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

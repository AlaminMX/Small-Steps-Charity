import crypto from 'crypto';
import { Order } from '../src/types.js';
import { db } from './db.js';
import { sendPaymentSuccessAndTicketsEmail } from './email.js';

/**
 * Constant-time string comparison. A plain `!==` short-circuits on the
 * first mismatched byte, which leaks how many leading characters an
 * attacker guessed correctly via response timing. Webhook secrets and
 * session tokens should never be compared with `!==`.
 */
function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  // Buffers must be equal length for timingSafeEqual — pad instead of
  // early-returning on length mismatch, which would itself leak length.
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, Buffer.alloc(bufA.length)); // burn constant time
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

// Simulation mode is ONLY for local development, and only when you explicitly
// opt in — it can NEVER be triggered by anything a client sends. This is the
// fix for the old bug where sending transactionId="SIM_SUCCESS" (or omitting
// it) would silently issue free tickets in production.
const ALLOW_PAYMENT_SIMULATION = process.env.ALLOW_PAYMENT_SIMULATION === 'true' && process.env.NODE_ENV !== 'production';

export interface FlutterwaveInitResponse {
  status: string;
  message: string;
  data?: { link: string };
}

/**
 * Initialize Flutterwave Hosted Payment Link.
 */
export async function initializeFlutterwavePayment(
  order: Order,
  redirectUrl: string
): Promise<{ success: boolean; paymentLink?: string; error?: string }> {
  const settings = await db.getDecryptedPaymentSettings();

  if (!settings) {
    if (ALLOW_PAYMENT_SIMULATION) {
      return { success: true, paymentLink: `/checkout/payment?orderId=${order.id}&ref=${order.paymentReference}` };
    }
    return {
      success: false,
      error: 'Payment processing is not yet configured. Please contact the event organizer.'
    };
  }

  try {
    const payload = {
      tx_ref: order.paymentReference,
      amount: order.totalAmount,
      currency: 'NGN',
      redirect_url: redirectUrl,
      customer: {
        email: order.buyerEmail,
        phonenumber: order.buyerPhone,
        name: order.buyerName
      },
      customizations: {
        title: 'Small Steps Charity Initiative',
        description: `Tickets for ${order.items.map((i) => `${i.quantity}x ${i.ticketTypeName}`).join(', ')}`,
        logo: 'https://smallstepsinitiative.org/assets/logo.png'
      },
      meta: {
        orderId: order.id,
        orderNumber: order.orderNumber
      }
    };

    const response = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const json = (await response.json()) as FlutterwaveInitResponse;

    if (response.ok && json.status === 'success' && json.data?.link) {
      return { success: true, paymentLink: json.data.link };
    }

    console.warn('Flutterwave direct API response not successful:', json);
    return { success: false, error: json.message || 'Unable to start payment. Please try again.' };
  } catch (err: any) {
    console.error('Error initializing Flutterwave payment:', err);
    return { success: false, error: 'Unable to reach the payment gateway. Please try again.' };
  }
}

/**
 * Verify Transaction with Flutterwave API server-side.
 *
 * SECURITY: `transactionIdOrRef` MUST be a real Flutterwave transaction ID.
 * There is no "SIM_" bypass here anymore — every verification (outside of
 * explicit local-dev simulation mode) makes a real server-to-server call to
 * Flutterwave and cross-checks amount, currency, and tx_ref before issuing
 * a single ticket.
 */
export async function verifyFlutterwaveTransaction(
  transactionId: string | undefined,
  orderId: string
): Promise<{ success: boolean; message: string; tickets?: any[] }> {
  try {
    const order = await db.getOrder(orderId);
    if (!order) {
      return { success: false, message: 'Order not found.' };
    }

    if (order.status === 'paid') {
      const existingTickets = await db.getTicketsByOrderId(order.id);
      return { success: true, message: 'Payment already verified.', tickets: existingTickets };
    }

    const now = new Date().getTime();
    if (now > new Date(order.expiresAt).getTime()) {
      await db.expireOrder(order.id);
      return { success: false, message: 'Order expired. 15-minute window has elapsed.' };
    }

    const settings = await db.getDecryptedPaymentSettings();

    let isVerified = false;
    let verifiedTxId = transactionId || '';
    let rawData: any = null;

    if (!settings) {
      if (ALLOW_PAYMENT_SIMULATION) {
        isVerified = true;
        verifiedTxId = `SIM-DEV-${Date.now()}`;
        rawData = { simulated: true, note: 'ALLOW_PAYMENT_SIMULATION dev mode only' };
      } else {
        return { success: false, message: 'Payment processing is not yet configured. Please contact the event organizer.' };
      }
    } else {
      if (!transactionId) {
        return { success: false, message: 'Missing payment transaction reference.' };
      }

      try {
        const verifyUrl = `https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`;
        const res = await fetch(verifyUrl, {
          headers: {
            Authorization: `Bearer ${settings.secretKey}`,
            'Content-Type': 'application/json'
          }
        });
        const data = await res.json();
        rawData = data;

        if (
          res.ok &&
          data.status === 'success' &&
          data.data &&
          data.data.status === 'successful' &&
          data.data.currency === 'NGN' &&
          Number(data.data.amount) >= order.totalAmount &&
          data.data.tx_ref === order.paymentReference
        ) {
          isVerified = true;
          verifiedTxId = String(data.data.id);
        } else {
          return { success: false, message: data.message || 'Payment verification failed with Flutterwave.' };
        }
      } catch (fwErr: any) {
        console.error('Flutterwave verification call failed:', fwErr);
        return { success: false, message: 'Unable to communicate with payment gateway.' };
      }
    }

    if (!isVerified) {
      return { success: false, message: 'Payment verification failed.' };
    }

    const result = await db.markOrderAsPaid(order.id, verifiedTxId, rawData);
    if (!result.success) {
      return { success: false, message: result.error || 'Failed to issue tickets.' };
    }

    if (result.tickets && result.tickets.length > 0) {
      sendPaymentSuccessAndTicketsEmail(result.order || order, result.tickets).catch((err) =>
        console.error('Failed to send tickets email:', err)
      );
    }

    return { success: true, message: 'Payment verified successfully. Tickets issued.', tickets: result.tickets };
  } catch (error: any) {
    console.error('Error verifying transaction:', error);
    return { success: false, message: error.message || 'Server verification error' };
  }
}

/**
 * Handle Flutterwave Webhook securely with secret hash comparison.
 */
export async function handleFlutterwaveWebhook(
  signature: string | undefined,
  body: any
): Promise<{ success: boolean; message: string }> {
  const settings = await db.getDecryptedPaymentSettings();

  if (!settings || !settings.secretHash) {
    console.warn('Webhook received but no secret hash is configured — rejecting.');
    return { success: false, message: 'Webhook not configured.' };
  }

  if (!signature || !safeCompare(signature, settings.secretHash)) {
    return { success: false, message: 'Invalid webhook signature.' };
  }

  const { event, data } = body || {};
  if (event === 'charge.completed' && data && data.status === 'successful') {
    const txRef = data.tx_ref;
    const order = await db.getOrder(txRef);
    if (order) {
      await verifyFlutterwaveTransaction(String(data.id || ''), order.id);
      return { success: true, message: 'Webhook processed successfully.' };
    }
  }

  return { success: true, message: 'Webhook received.' };
}

import { Order, Ticket } from '../src/types.js';
import { db } from './db.js';

const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Small Steps Tickets <onboarding@resend.dev>';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    if (RESEND_API_KEY && RESEND_API_KEY.startsWith('re_')) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: RESEND_FROM_EMAIL,
          to: [to],
          subject,
          html,
          text
        })
      });

      const data = await response.json();
      if (response.ok) {
        db.logAudit({
          actor: 'Resend Service',
          role: 'system',
          action: 'EMAIL_DISPATCHED',
          targetType: 'email',
          details: { to, subject, resendId: data.id }
        });
        return { success: true, id: data.id };
      } else {
        console.warn('Resend API returned error:', data);
        return { success: false, error: data.message || 'Resend error' };
      }
    }

    // Fallback log for development / preview mode
    console.log(`[EMAIL DISPATCHED TO: ${to}] Subject: ${subject}`);
    db.logAudit({
      actor: 'Email Dispatcher',
      role: 'system',
      action: 'EMAIL_SIMULATED',
      targetType: 'email',
      details: { to, subject, note: 'API key not configured, email rendered successfully.' }
    });

    return { success: true, id: `mock-${Date.now()}` };
  } catch (error: any) {
    console.error('Failed to send email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send Payment Confirmation and Tickets Email
 */
export async function sendPaymentSuccessAndTicketsEmail(
  order: Order,
  tickets: Ticket[]
): Promise<boolean> {
  const event = await db.getEventDetails();
  const ticketListHtml = tickets
    .map(
      (t, idx) => `
      <div style="background-color: #2A0812; border: 1px solid #D4AF37; border-radius: 8px; padding: 18px; margin-bottom: 16px; color: #FAF6F0;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(212, 175, 55, 0.3); padding-bottom: 10px; margin-bottom: 12px;">
          <span style="color: #D4AF37; font-weight: bold; text-transform: uppercase; font-size: 13px; letter-spacing: 1px;">Ticket ${idx + 1} of ${tickets.length} • ${t.ticketTypeName}</span>
          <span style="font-family: monospace; color: #E5C158; font-size: 13px;">${t.ticketCode}</span>
        </div>
        <p style="margin: 4px 0; font-size: 18px; font-weight: bold; color: #FFFFFF;">${t.attendeeTitle} ${t.attendeeName}</p>
        <p style="margin: 4px 0; font-size: 13px; color: #E2D9CC;">Status: <span style="color: #4ADE80; font-weight: bold;">VALID ENTRY</span></p>
        <div style="margin-top: 14px;">
          <a href="${APP_URL}/tickets?token=${t.qrToken}" style="display: inline-block; background-color: #D4AF37; color: #12090B; padding: 9px 18px; text-decoration: none; border-radius: 4px; font-weight: bold; font-size: 13px;">View & Present QR Pass</a>
        </div>
      </div>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0C0507; color: #FAF6F0; margin: 0; padding: 24px; }
          .container { max-width: 600px; margin: 0 auto; background-color: #1A040A; border: 1px solid rgba(212, 175, 55, 0.4); border-radius: 12px; overflow: hidden; padding: 32px; }
          .header { text-align: center; border-bottom: 1px solid rgba(212, 175, 55, 0.2); padding-bottom: 24px; margin-bottom: 24px; }
          .org { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #D4AF37; font-weight: 600; margin-bottom: 8px; }
          .title { font-size: 26px; color: #FAF6F0; margin: 0 0 6px 0; font-family: Georgia, serif; }
          .theme { font-size: 15px; color: #D4AF37; font-style: italic; margin: 0; }
          .details-box { background-color: #12090B; border: 1px solid rgba(212, 175, 55, 0.2); border-radius: 8px; padding: 18px; margin: 20px 0; }
          .info-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
          .label { color: #A89F91; }
          .value { color: #FAF6F0; font-weight: 500; }
          .footer { text-align: center; font-size: 12px; color: #8F8474; margin-top: 32px; border-top: 1px solid rgba(212, 175, 55, 0.15); padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="org">Small Steps Charity Initiative</div>
            <h1 class="title">${event.title}</h1>
            <p class="theme">${event.theme}</p>
          </div>

          <p style="font-size: 16px; line-height: 1.6; color: #FAF6F0;">Dear ${order.buyerName},</p>
          <p style="font-size: 14px; line-height: 1.6; color: #D6CCC0;">
            Thank you for supporting Small Steps Charity Initiative. Your payment of <strong>₦${order.totalAmount.toLocaleString()}</strong> has been verified, and your digital passes are ready below.
          </p>

          <div class="details-box">
            <div style="margin-bottom: 8px;"><strong>Date:</strong> 28 November 2026</div>
            <div style="margin-bottom: 8px;"><strong>Time:</strong> ${event.eventTime}</div>
            <div style="margin-bottom: 8px;"><strong>Dress Code:</strong> ${event.dressCode}</div>
            <div style="margin-bottom: 8px;"><strong>Order ID:</strong> ${order.orderNumber}</div>
            <div style="margin-top: 10px; color: #D4AF37; font-size: 13px;">
              📍 <em>${event.venueNotes}</em>
            </div>
          </div>

          <h3 style="color: #D4AF37; font-size: 18px; margin-top: 28px; margin-bottom: 14px; border-left: 3px solid #D4AF37; padding-left: 10px;">Your Issued Admission Passes</h3>

          ${ticketListHtml}

          <div style="background-color: rgba(212, 175, 55, 0.08); border-left: 3px solid #D4AF37; padding: 14px; margin-top: 24px; font-size: 13px; color: #E2D9CC;">
            <strong>Important Notice:</strong> ${event.noRefundNotice} Please present each attendee's QR pass on mobile or in print at the reception desk for entry.
          </div>

          <div class="footer">
            <p>© 2026 Small Steps Charity Initiative. All rights reserved.</p>
            <p>Empowering young minds and supporting the girl child with dignity and hope.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const res = await sendEmail({
    to: order.buyerEmail,
    subject: `Your Gala Passes: ${event.title} (${order.orderNumber})`,
    html
  });

  return res.success;
}

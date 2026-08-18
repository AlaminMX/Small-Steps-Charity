import { db } from './db';

/**
 * Generate clean CSV formatted string for administrative datasets
 */
export function generateCSV(type: 'orders' | 'tickets' | 'attendees' | 'checkins' | 'payments'): string {
  switch (type) {
    case 'orders': {
      const orders = db.getAllOrders();
      const headers = [
        'Order ID',
        'Order Number',
        'Buyer Name',
        'Buyer Email',
        'Buyer Phone',
        'Total Amount (NGN)',
        'Status',
        'Payment Reference',
        'Items Summary',
        'Created At',
        'Updated At'
      ];
      const rows = orders.map((o) => [
        `"${o.id}"`,
        `"${o.orderNumber}"`,
        `"${o.buyerName.replace(/"/g, '""')}"`,
        `"${o.buyerEmail}"`,
        `"${o.buyerPhone}"`,
        o.totalAmount,
        o.status,
        `"${o.paymentReference}"`,
        `"${o.items.map((i) => `${i.quantity}x ${i.ticketTypeName}`).join(', ')}"`,
        `"${o.createdAt}"`,
        `"${o.updatedAt}"`
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    case 'tickets': {
      const tickets = db.getAllTickets();
      const headers = [
        'Ticket ID',
        'Ticket Code',
        'Attendee Title',
        'Attendee Name',
        'Ticket Type',
        'Price (NGN)',
        'Status',
        'Order Number',
        'QR Token',
        'Checked In At',
        'Checked In By',
        'Created At'
      ];
      const rows = tickets.map((t) => [
        `"${t.id}"`,
        `"${t.ticketCode}"`,
        `"${t.attendeeTitle}"`,
        `"${t.attendeeName.replace(/"/g, '""')}"`,
        `"${t.ticketTypeName}"`,
        t.price,
        t.status,
        `"${t.orderNumber}"`,
        `"${t.qrToken}"`,
        `"${t.checkedInAt || ''}"`,
        `"${t.checkedInBy || ''}"`,
        `"${t.createdAt}"`
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    case 'attendees': {
      const tickets = db.getAllTickets();
      const headers = [
        'Attendee ID',
        'Title',
        'Full Name',
        'Gender',
        'Ticket Type',
        'Ticket Code',
        'Order Number',
        'Check-In Status'
      ];
      const rows = tickets.map((t) => [
        `"${t.attendeeId}"`,
        `"${t.attendeeTitle}"`,
        `"${t.attendeeName.replace(/"/g, '""')}"`,
        `"${t.attendeeGender}"`,
        `"${t.ticketTypeName}"`,
        `"${t.ticketCode}"`,
        `"${t.orderNumber}"`,
        `"${t.status}"`
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    case 'checkins': {
      const stats = db.getAdminStats();
      const headers = [
        'Check-In ID',
        'Ticket Code',
        'Attendee Name',
        'Ticket Type',
        'Staff Name',
        'Mode',
        'Scanned At'
      ];
      const rows = stats.recentCheckIns.map((c) => [
        `"${c.id}"`,
        `"${c.ticketCode}"`,
        `"${c.attendeeName.replace(/"/g, '""')}"`,
        `"${c.ticketTypeName}"`,
        `"${c.staffName}"`,
        `"${c.mode}"`,
        `"${c.scannedAt}"`
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    case 'payments': {
      const orders = db.getAllOrders();
      const headers = [
        'Order Number',
        'Buyer Email',
        'Amount (NGN)',
        'Currency',
        'Payment Reference',
        'Status',
        'Transaction ID',
        'Timestamp'
      ];
      const rows = orders.map((o) => [
        `"${o.orderNumber}"`,
        `"${o.buyerEmail}"`,
        o.totalAmount,
        o.currency,
        `"${o.paymentReference}"`,
        o.status,
        `"${o.flutterwaveTxId || 'N/A'}"`,
        `"${o.updatedAt}"`
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    default:
      return 'No data available';
  }
}

import {
  AdminStats,
  AdminUser,
  AttendeeInput,
  AuditLog,
  EventDetails,
  Order,
  Ticket,
  TicketType
} from '../types';

const API_BASE = '/api';

async function safeJson(res: Response, fallbackError = 'Request failed'): Promise<any> {
  const text = await res.text();
  let data: any = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { success: false, error: text.slice(0, 150) || fallbackError };
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `HTTP ${res.status}: ${fallbackError}`);
  }
  return data;
}

export const api = {
  // Public Event Details & Tickets
  async getEvent(): Promise<{ event: EventDetails; ticketTypes: TicketType[] }> {
    const res = await fetch(`${API_BASE}/event`);
    const data = await safeJson(res, 'Failed to load event');
    if (!data.success) throw new Error(data.error || 'Failed to load event');
    return { event: data.event, ticketTypes: data.ticketTypes };
  },

  // Checkout Reservation (15 min lock)
  async reserveCheckout(payload: {
    buyerName: string;
    buyerEmail: string;
    buyerPhone: string;
    items: { ticketTypeId: string; quantity: number }[];
    attendees: AttendeeInput[];
  }): Promise<{ order: Order; paymentLink: string }> {
    const res = await fetch(`${API_BASE}/checkout/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Failed to reserve tickets');
    if (!data.success) throw new Error(data.error || 'Failed to reserve tickets');
    return { order: data.order, paymentLink: data.paymentLink };
  },

  // Verify Payment
  async verifyPayment(orderId: string, transactionId?: string): Promise<{ order: Order; tickets: Ticket[]; message: string }> {
    const res = await fetch(`${API_BASE}/checkout/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, transactionId })
    });
    const data = await safeJson(res, 'Payment verification failed');
    if (!data.success) throw new Error(data.message || 'Payment verification failed');
    return { order: data.order, tickets: data.tickets, message: data.message };
  },

  // Order Lookup
  async getOrder(orderId: string): Promise<{ order: Order; tickets: Ticket[] }> {
    const res = await fetch(`${API_BASE}/orders/${orderId}`);
    const data = await safeJson(res, 'Order not found');
    if (!data.success) throw new Error(data.error || 'Order not found');
    return { order: data.order, tickets: data.tickets };
  },

  // Customer Ticket Lookup
  async lookupTickets(query: string): Promise<{ orders: Order[]; tickets: Ticket[] }> {
    const res = await fetch(`${API_BASE}/tickets/lookup?query=${encodeURIComponent(query)}`);
    const data = await safeJson(res, 'Lookup failed');
    if (!data.success) throw new Error(data.error || 'Lookup failed');
    return { orders: data.orders, tickets: data.tickets };
  },

  // Single Ticket by Token
  async getTicketByToken(token: string): Promise<Ticket> {
    const res = await fetch(`${API_BASE}/tickets/token/${encodeURIComponent(token)}`);
    const data = await safeJson(res, 'Ticket not found');
    if (!data.success) throw new Error(data.error || 'Ticket not found');
    return data.ticket;
  },

  // Resend Email
  async resendTicketEmail(orderId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/tickets/resend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId })
    });
    return safeJson(res, 'Resend failed');
  },

  // Admin / Staff Login
  async login(role: 'admin' | 'staff', passcode: string, staffName?: string): Promise<{ success: boolean; user: any }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, password: passcode, staffName })
    });
    const data = await safeJson(res, 'Authentication failed');
    if (!data.success) throw new Error(data.error || 'Authentication failed');
    return { success: true, user: data.user };
  },

  async adminLogin(payload: { email: string; password: string; role: 'super_admin' | 'checkin_staff' }): Promise<{ user: AdminUser }> {
    const res = await fetch(`${API_BASE}/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Login failed');
    if (!data.success) throw new Error(data.error || 'Login failed');
    return { user: data.user };
  },

  // Admin Stats
  async getAdminStats(): Promise<AdminStats> {
    const res = await fetch(`${API_BASE}/admin/overview`);
    const data = await res.json();
    if (!data.success) throw new Error('Failed to load admin stats');
    return data.stats;
  },

  // Admin Orders
  async getAdminOrders(): Promise<Order[]> {
    const res = await fetch(`${API_BASE}/admin/orders`);
    const data = await res.json();
    return data.orders || [];
  },

  // Admin Tickets
  async getAdminTickets(): Promise<Ticket[]> {
    const res = await fetch(`${API_BASE}/admin/tickets`);
    const data = await res.json();
    return data.tickets || [];
  },

  // Admin Attendees
  async getAdminAttendees(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/attendees`);
    const data = await res.json();
    return data.attendees || [];
  },

  // Update Attendee
  async updateAttendee(ticketId: string, payload: { attendeeName?: string; attendeeTitle?: string }): Promise<Ticket> {
    const res = await fetch(`${API_BASE}/admin/attendees/${ticketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Failed to update attendee');
    return data.ticket;
  },

  // Admin Ticket Types
  async getAdminTicketTypes(): Promise<TicketType[]> {
    const res = await fetch(`${API_BASE}/admin/ticket-types`);
    const data = await res.json();
    return data.ticketTypes || [];
  },

  async updateTicketType(id: string, payload: { isEnabled?: boolean; originalInventory?: number }): Promise<TicketType> {
    const res = await fetch(`${API_BASE}/admin/ticket-types/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Failed to update ticket type');
    return data.ticketType;
  },

  // Update Event Settings
  async updateEvent(payload: Partial<EventDetails>): Promise<EventDetails> {
    const res = await fetch(`${API_BASE}/admin/event`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || 'Failed to update event');
    return data.event;
  },

  // Audit Logs
  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs`);
    const data = await res.json();
    return data.logs || [];
  },

  // Staff Check-In
  async checkInTicket(payload: {
    identifier: string;
    staffName?: string;
    staffId?: string;
    deviceInfo?: string;
  }): Promise<{
    status: 'success' | 'already_used' | 'invalid';
    message: string;
    ticket?: Ticket;
    scannedAt?: string;
  }> {
    const res = await fetch(`${API_BASE}/checkin/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  // Offline Sync
  async getOfflineManifest(): Promise<{ syncTimestamp: string; tickets: any[] }> {
    const res = await fetch(`${API_BASE}/checkin/sync-data`);
    const data = await res.json();
    return data.manifest;
  },

  async syncBatchCheckIns(items: any[]): Promise<{ synced: number; conflicts: number; results: any[] }> {
    const res = await fetch(`${API_BASE}/checkin/sync-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items })
    });
    return res.json();
  }
};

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
const TOKEN_STORAGE_KEY = 'ss_auth_token';

// ---------------------------------------------------------------------------
// Session token management. Previously the login response's `token` field
// was received and then thrown away — nothing ever sent it back to the
// server, so every "protected" admin route was actually wide open. Now the
// token is persisted and attached to every admin/staff request.
// ---------------------------------------------------------------------------

export function setAuthToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    /* localStorage unavailable — session just won't survive a refresh */
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearAuthToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* no-op */
  }
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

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
  if (res.status === 401 || res.status === 403) {
    // Session invalid/expired — clear it so the UI can prompt a fresh login
    clearAuthToken();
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

  async getOrder(orderId: string): Promise<{ order: Order; tickets: Ticket[] }> {
    const res = await fetch(`${API_BASE}/orders/${orderId}`);
    const data = await safeJson(res, 'Order not found');
    if (!data.success) throw new Error(data.error || 'Order not found');
    return { order: data.order, tickets: data.tickets };
  },

  async lookupTickets(query: string): Promise<{ orders: Order[]; tickets: Ticket[] }> {
    const res = await fetch(`${API_BASE}/tickets/lookup?query=${encodeURIComponent(query)}`);
    const data = await safeJson(res, 'Lookup failed');
    if (!data.success) throw new Error(data.error || 'Lookup failed');
    return { orders: data.orders, tickets: data.tickets };
  },

  async getTicketByToken(token: string): Promise<Ticket> {
    const res = await fetch(`${API_BASE}/tickets/token/${encodeURIComponent(token)}`);
    const data = await safeJson(res, 'Ticket not found');
    if (!data.success) throw new Error(data.error || 'Ticket not found');
    return data.ticket;
  },

  async resendTicketEmail(orderId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/tickets/resend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId })
    });
    return safeJson(res, 'Resend failed');
  },

  // Admin / Staff Login — the returned user.token is what setAuthToken()
  // should be called with immediately after a successful login.
  async login(role: 'admin' | 'staff', passcode: string, staffName?: string): Promise<{ success: boolean; user: any }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, password: passcode, staffName })
    });
    const data = await safeJson(res, 'Authentication failed');
    if (!data.success) throw new Error(data.error || 'Authentication failed');
    if (data.user?.token) setAuthToken(data.user.token);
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
    if (data.user?.token) setAuthToken(data.user.token);
    return { user: data.user };
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: 'POST', headers: { ...authHeaders() } });
    } finally {
      clearAuthToken();
    }
  },

  // Admin Stats
  async getAdminStats(): Promise<AdminStats> {
    const res = await fetch(`${API_BASE}/admin/overview`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load admin stats');
    if (!data.success) throw new Error('Failed to load admin stats');
    return data.stats;
  },

  async getAdminOrders(): Promise<Order[]> {
    const res = await fetch(`${API_BASE}/admin/orders`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load orders');
    return data.orders || [];
  },

  async getAdminTickets(): Promise<Ticket[]> {
    const res = await fetch(`${API_BASE}/admin/tickets`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load tickets');
    return data.tickets || [];
  },

  async getAdminAttendees(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/admin/attendees`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load attendees');
    return data.attendees || [];
  },

  async updateAttendee(ticketId: string, payload: { attendeeName?: string; attendeeTitle?: string }): Promise<Ticket> {
    const res = await fetch(`${API_BASE}/admin/attendees/${ticketId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Failed to update attendee');
    if (!data.success) throw new Error(data.error || 'Failed to update attendee');
    return data.ticket;
  },

  async getAdminTicketTypes(): Promise<TicketType[]> {
    const res = await fetch(`${API_BASE}/admin/ticket-types`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load ticket types');
    return data.ticketTypes || [];
  },

  async updateTicketType(id: string, payload: { isEnabled?: boolean; originalInventory?: number }): Promise<TicketType> {
    const res = await fetch(`${API_BASE}/admin/ticket-types/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Failed to update ticket type');
    if (!data.success) throw new Error(data.error || 'Failed to update ticket type');
    return data.ticketType;
  },

  async updateEvent(payload: Partial<EventDetails>): Promise<EventDetails> {
    const res = await fetch(`${API_BASE}/admin/event`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Failed to update event');
    if (!data.success) throw new Error(data.error || 'Failed to update event');
    return data.event;
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load audit logs');
    return data.logs || [];
  },

  // Payment Settings — admin-managed Flutterwave keys. getPaymentSettings()
  // never returns the real secret key, only whether it's configured and a
  // masked preview of the public key.
  async getPaymentSettings(): Promise<{ isConfigured: boolean; publicKeyPreview: string | null; updatedAt: string | null; updatedBy: string | null }> {
    const res = await fetch(`${API_BASE}/admin/payment-settings`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load payment settings');
    if (!data.success) throw new Error(data.error || 'Failed to load payment settings');
    return data;
  },

  async savePaymentSettings(payload: { publicKey: string; secretKey: string; secretHash?: string }): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/payment-settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload)
    });
    const data = await safeJson(res, 'Failed to save payment settings');
    if (!data.success) throw new Error(data.error || 'Failed to save payment settings');
  },

  async clearPaymentSettings(): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/payment-settings`, { method: 'DELETE', headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to clear payment settings');
    if (!data.success) throw new Error(data.error || 'Failed to clear payment settings');
  },

  // Staff Check-In
  async checkInTicket(payload: {
    identifier: string;
    staffName?: string;
    staffId?: string;
    deviceInfo?: string;
  }): Promise<{ status: 'success' | 'already_used' | 'invalid'; message: string; ticket?: Ticket; scannedAt?: string }> {
    const res = await fetch(`${API_BASE}/checkin/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getOfflineManifest(): Promise<{ syncTimestamp: string; tickets: any[] }> {
    const res = await fetch(`${API_BASE}/checkin/sync-data`, { headers: { ...authHeaders() } });
    const data = await safeJson(res, 'Failed to load offline manifest');
    return data.manifest;
  },

  async syncBatchCheckIns(items: any[]): Promise<{ synced: number; conflicts: number; results: any[] }> {
    const res = await fetch(`${API_BASE}/checkin/sync-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ items })
    });
    return safeJson(res, 'Sync failed');
  }
};

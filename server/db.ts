import crypto from 'crypto';
import { supabase } from './supabaseClient.js';
import { encryptSecret, decryptSecret, maskSecret, generateSessionToken, hashToken } from './crypto.js';
import {
  AdminStats,
  AttendeeInput,
  AuditLog,
  CheckInRecord,
  EventDetails,
  Order,
  OrderItem,
  Ticket,
  TicketType
} from '../src/types.js';

// ---------------------------------------------------------------------------
// Row -> App type mappers (DB is snake_case, app types are camelCase)
// ---------------------------------------------------------------------------

function mapEvent(row: any): EventDetails {
  return {
    id: row.id,
    title: row.title,
    theme: row.theme,
    eventDate: row.event_date,
    eventTime: row.event_time,
    dressCode: row.dress_code,
    venueNotes: row.venue_notes,
    description: row.description,
    currency: row.currency,
    currencySymbol: row.currency_symbol,
    noRefundNotice: row.no_refund_notice,
    timezone: row.timezone,
    isActive: row.is_active,
    updatedAt: row.updated_at
  };
}

function mapTicketType(row: any): TicketType {
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    price: Number(row.price),
    originalInventory: row.original_inventory,
    availableInventory: row.available_inventory,
    soldCount: row.sold_count,
    reservedCount: row.reserved_count,
    isEnabled: row.is_enabled,
    description: row.description,
    perks: row.perks || [],
    sortOrder: row.sort_order
  };
}

function mapOrder(row: any, items: OrderItem[], attendees: AttendeeInput[]): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    buyerPhone: row.buyer_phone,
    totalAmount: Number(row.total_amount),
    currency: row.currency,
    status: row.status,
    paymentReference: row.payment_reference,
    flutterwaveTxId: row.flutterwave_tx_id || undefined,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    attendees
  };
}

function mapOrderItem(row: any): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    ticketTypeId: row.ticket_type_id,
    ticketTypeName: row.ticket_type_name,
    unitPrice: Number(row.unit_price),
    quantity: row.quantity,
    subtotal: Number(row.subtotal)
  };
}

function mapAttendee(row: any): AttendeeInput {
  return {
    id: row.id,
    title: row.title,
    fullName: row.full_name,
    gender: row.gender,
    ticketTypeId: row.ticket_type_id,
    ticketTypeName: row.ticket_type_name,
    ticketPrice: 0
  };
}

function mapTicket(row: any, orderNumber: string, event: EventDetails): Ticket {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    qrToken: row.qr_token,
    orderId: row.order_id,
    orderNumber,
    attendeeId: row.attendee_id,
    attendeeName: row.attendee_name,
    attendeeTitle: row.attendee_title,
    attendeeGender: row.attendee_gender,
    ticketTypeId: row.ticket_type_id,
    ticketTypeName: row.ticket_type_name,
    price: Number(row.price),
    status: row.status,
    checkedInAt: row.checked_in_at || undefined,
    checkedInBy: row.checked_in_by || undefined,
    createdAt: row.created_at,
    eventDetails: {
      title: event.title,
      theme: event.theme,
      eventDate: event.eventDate,
      eventTime: event.eventTime,
      dressCode: event.dressCode,
      venueNotes: event.venueNotes
    }
  };
}

function mapCheckIn(row: any): CheckInRecord {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    ticketCode: row.ticket_code,
    attendeeName: row.attendee_name,
    ticketTypeName: row.ticket_type_name,
    staffId: row.staff_id,
    staffName: row.staff_name,
    mode: row.mode,
    scannedAt: row.scanned_at,
    deviceInfo: row.device_info || undefined
  };
}

function mapAuditLog(row: any): AuditLog {
  return {
    id: row.id,
    actor: row.actor,
    role: row.role,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id || undefined,
    details: row.details || undefined,
    ipAddress: row.ip_address || undefined,
    createdAt: row.created_at
  };
}

const EVENT_ID = '00000000-0000-0000-0000-000000000001';

class DatabaseStore {
  // -------------------------------------------------------------------------
  // Event Details
  // -------------------------------------------------------------------------

  async getEventDetails(): Promise<EventDetails> {
    const { data, error } = await supabase.from('events').select('*').eq('id', EVENT_ID).single();
    if (error || !data) throw new Error('Event not found.');
    return mapEvent(data);
  }

  async updateEventDetails(updates: Partial<EventDetails>, actor = 'Super Admin'): Promise<EventDetails> {
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.title !== undefined) patch.title = updates.title;
    if (updates.theme !== undefined) patch.theme = updates.theme;
    if (updates.eventDate !== undefined) patch.event_date = updates.eventDate;
    if (updates.eventTime !== undefined) patch.event_time = updates.eventTime;
    if (updates.dressCode !== undefined) patch.dress_code = updates.dressCode;
    if (updates.venueNotes !== undefined) patch.venue_notes = updates.venueNotes;
    if (updates.description !== undefined) patch.description = updates.description;
    if (updates.noRefundNotice !== undefined) patch.no_refund_notice = updates.noRefundNotice;
    if (updates.isActive !== undefined) patch.is_active = updates.isActive;

    const { data, error } = await supabase.from('events').update(patch).eq('id', EVENT_ID).select().single();
    if (error || !data) throw new Error(error?.message || 'Failed to update event.');

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'EVENT_SETTINGS_UPDATED',
      targetType: 'event',
      targetId: EVENT_ID,
      details: updates
    });

    return mapEvent(data);
  }

  // -------------------------------------------------------------------------
  // Ticket Types
  // -------------------------------------------------------------------------

  async getTicketTypes(): Promise<TicketType[]> {
    const { data, error } = await supabase.from('ticket_types').select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return (data || []).map(mapTicketType);
  }

  async updateTicketType(
    id: string,
    updates: { isEnabled?: boolean; originalInventory?: number },
    actor = 'Super Admin'
  ): Promise<TicketType | null> {
    const { data: existing, error: fetchErr } = await supabase
      .from('ticket_types')
      .select('*')
      .eq('id', id)
      .single();
    if (fetchErr || !existing) return null;

    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.isEnabled !== undefined) patch.is_enabled = updates.isEnabled;
    if (updates.originalInventory !== undefined) {
      const diff = updates.originalInventory - existing.original_inventory;
      patch.original_inventory = updates.originalInventory;
      patch.available_inventory = Math.max(0, existing.available_inventory + diff);
    }

    const { data, error } = await supabase.from('ticket_types').update(patch).eq('id', id).select().single();
    if (error || !data) return null;

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'TICKET_TYPE_UPDATED',
      targetType: 'ticket_type',
      targetId: id,
      details: { name: existing.name, ...updates }
    });

    return mapTicketType(data);
  }

  // -------------------------------------------------------------------------
  // Orders — reservation uses the atomic create_pending_order() RPC so
  // concurrent buyers can never oversell a ticket type.
  // -------------------------------------------------------------------------

  async createPendingOrder(data: {
    buyerName: string;
    buyerEmail: string;
    buyerPhone: string;
    items: { ticketTypeId: string; quantity: number }[];
    attendees: AttendeeInput[];
  }): Promise<{ success: boolean; order?: Order; error?: string }> {
    const validItems = data.items.filter((i) => i.quantity > 0);
    if (validItems.length === 0) {
      return { success: false, error: 'No tickets selected.' };
    }

    const totalRequestedTickets = validItems.reduce((acc, i) => acc + i.quantity, 0);
    if (data.attendees.length !== totalRequestedTickets) {
      return { success: false, error: `Please provide details for all ${totalRequestedTickets} attendees.` };
    }

    const orderId = crypto.randomUUID();
    const orderNumber = `SSG-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const paymentReference = `FLW-SS-${orderId.slice(0, 8)}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { data: rpcResult, error } = await supabase.rpc('create_pending_order', {
      p_order_id: orderId,
      p_order_number: orderNumber,
      p_buyer_name: data.buyerName.trim(),
      p_buyer_email: data.buyerEmail.trim().toLowerCase(),
      p_buyer_phone: data.buyerPhone.trim(),
      p_payment_reference: paymentReference,
      p_expires_at: expiresAt,
      p_items: validItems,
      p_attendees: data.attendees
    });

    if (error) {
      const msg = error.message || '';
      if (msg.includes('INSUFFICIENT_INVENTORY')) {
        const parts = msg.split(':');
        return { success: false, error: `Insufficient inventory for ${parts[1] || 'this ticket type'}. Only ${parts[2] || '0'} ticket(s) remaining.` };
      }
      if (msg.includes('TICKET_TYPE_DISABLED')) {
        return { success: false, error: `Ticket category "${msg.split(':')[1] || ''}" is not available.` };
      }
      if (msg.includes('TICKET_TYPE_NOT_FOUND')) {
        return { success: false, error: 'One or more ticket categories could not be found.' };
      }
      return { success: false, error: 'Unable to reserve tickets. Please try again.' };
    }

    if (!rpcResult?.success) {
      return { success: false, error: 'Unable to reserve tickets. Please try again.' };
    }

    const order = await this.getOrder(orderId);
    if (!order) {
      return { success: false, error: 'Order was created but could not be retrieved.' };
    }

    return { success: true, order };
  }

  async expireOrder(orderId: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('expire_order', { p_order_id: orderId });
    if (error) return false;

    if (data) {
      this.logAudit({
        actor: 'Auto-Expiration Worker',
        role: 'system',
        action: 'ORDER_EXPIRED',
        targetType: 'order',
        targetId: orderId,
        details: { reason: '15-minute payment window elapsed' }
      });
    }
    return !!data;
  }

  async markOrderAsPaid(
    orderId: string,
    flutterwaveTxId: string,
    rawPaymentData?: any
  ): Promise<{ success: boolean; order?: Order; tickets?: Ticket[]; error?: string }> {
    const order = await this.getOrder(orderId);
    if (!order) return { success: false, error: 'Order not found.' };

    if (order.status === 'paid') {
      const tickets = await this.getTicketsByOrderId(orderId);
      return { success: true, order, tickets };
    }
    if (order.status === 'expired' || order.status === 'cancelled') {
      return { success: false, error: 'Order has expired and cannot be marked as paid.' };
    }

    const event = await this.getEventDetails();

    // Build ticket rows in Node (random codes), insert atomically via RPC
    const ticketRows = order.attendees.map((attendee) => {
      const prefix = attendee.ticketTypeName === 'VIP' ? 'VIP' : attendee.ticketTypeName === 'Early Bird' ? 'EB' : 'REG';
      const randomSeq = crypto.randomInt(10000, 99999);
      const randomAlpha = crypto.randomBytes(2).toString('hex').toUpperCase();
      return {
        id: crypto.randomUUID(),
        ticketCode: `SSCA-2026-${prefix}-${randomSeq}${randomAlpha}`,
        qrToken: crypto.randomBytes(24).toString('hex'),
        attendeeId: attendee.id || crypto.randomUUID(),
        attendeeName: attendee.fullName,
        attendeeTitle: attendee.title || 'Mr',
        attendeeGender: attendee.gender || 'male',
        ticketTypeId: attendee.ticketTypeId,
        ticketTypeName: attendee.ticketTypeName,
        price:
          order.items.find((i) => i.ticketTypeId === attendee.ticketTypeId)?.unitPrice ?? 0
      };
    });

    const { data: rpcResult, error } = await supabase.rpc('mark_order_paid', {
      p_order_id: orderId,
      p_tx_id: flutterwaveTxId,
      p_raw_response: rawPaymentData || {},
      p_tickets: ticketRows
    });

    if (error || !rpcResult?.success) {
      return { success: false, error: error?.message || rpcResult?.error || 'Failed to issue tickets.' };
    }

    const tickets = (rpcResult.tickets || []).map((row: any) => mapTicket(row, order.orderNumber, event));

    this.logAudit({
      actor: order.buyerEmail,
      role: 'customer',
      action: 'PAYMENT_VERIFIED_TICKETS_ISSUED',
      targetType: 'order',
      targetId: order.id,
      details: { orderNumber: order.orderNumber, amount: order.totalAmount, ticketCount: tickets.length, txId: flutterwaveTxId }
    });

    const updatedOrder = await this.getOrder(orderId);
    return { success: true, order: updatedOrder, tickets };
  }

  async getOrder(orderIdOrRef: string): Promise<Order | undefined> {
    let query = supabase.from('orders').select('*');
    // UUID lookup vs order-number/payment-ref lookup
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderIdOrRef);
    const { data, error } = isUuid
      ? await query.eq('id', orderIdOrRef).maybeSingle()
      : await query.or(`order_number.eq.${orderIdOrRef},payment_reference.eq.${orderIdOrRef}`).maybeSingle();

    if (error || !data) return undefined;

    const [{ data: itemRows }, { data: attendeeRows }] = await Promise.all([
      supabase.from('order_items').select('*').eq('order_id', data.id),
      supabase.from('attendees').select('*').eq('order_id', data.id)
    ]);

    return mapOrder(data, (itemRows || []).map(mapOrderItem), (attendeeRows || []).map(mapAttendee));
  }

  async getAllOrders(): Promise<Order[]> {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];

    const orderIds = data.map((o) => o.id);
    const [{ data: allItems }, { data: allAttendees }] = await Promise.all([
      supabase.from('order_items').select('*').in('order_id', orderIds.length ? orderIds : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('attendees').select('*').in('order_id', orderIds.length ? orderIds : ['00000000-0000-0000-0000-000000000000'])
    ]);

    return data.map((row) =>
      mapOrder(
        row,
        (allItems || []).filter((i: any) => i.order_id === row.id).map(mapOrderItem),
        (allAttendees || []).filter((a: any) => a.order_id === row.id).map(mapAttendee)
      )
    );
  }

  async getOrdersByEmail(email: string): Promise<Order[]> {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('buyer_email', cleanEmail)
      .eq('status', 'paid')
      .order('created_at', { ascending: false });
    if (error || !data) return [];

    const orderIds = data.map((o) => o.id);
    const [{ data: allItems }, { data: allAttendees }] = await Promise.all([
      supabase.from('order_items').select('*').in('order_id', orderIds.length ? orderIds : ['00000000-0000-0000-0000-000000000000']),
      supabase.from('attendees').select('*').in('order_id', orderIds.length ? orderIds : ['00000000-0000-0000-0000-000000000000'])
    ]);

    return data.map((row) =>
      mapOrder(
        row,
        (allItems || []).filter((i: any) => i.order_id === row.id).map(mapOrderItem),
        (allAttendees || []).filter((a: any) => a.order_id === row.id).map(mapAttendee)
      )
    );
  }

  // -------------------------------------------------------------------------
  // Tickets
  // -------------------------------------------------------------------------

  async getTicketsByOrderId(orderId: string): Promise<Ticket[]> {
    const [{ data: order }, event] = await Promise.all([
      supabase.from('orders').select('order_number').eq('id', orderId).maybeSingle(),
      this.getEventDetails()
    ]);
    const { data, error } = await supabase.from('tickets').select('*').eq('order_id', orderId);
    if (error || !data) return [];
    return data.map((row) => mapTicket(row, order?.order_number || '', event));
  }

  async getTicketByIdOrToken(tokenOrCode: string): Promise<Ticket | undefined> {
    const clean = tokenOrCode.trim();
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .or(`qr_token.eq.${clean},id.eq.${clean}`)
      .maybeSingle();

    let row = data;
    if (!row) {
      // Fall back to case-insensitive ticket code match
      const { data: byCode } = await supabase
        .from('tickets')
        .select('*')
        .ilike('ticket_code', clean)
        .maybeSingle();
      row = byCode;
    }
    if (!row) return undefined;

    const [{ data: order }, event] = await Promise.all([
      supabase.from('orders').select('order_number').eq('id', row.order_id).maybeSingle(),
      this.getEventDetails()
    ]);
    return mapTicket(row, order?.order_number || '', event);
  }

  async getAllTickets(): Promise<Ticket[]> {
    const [{ data }, event] = await Promise.all([
      supabase.from('tickets').select('*, orders(order_number)').order('created_at', { ascending: false }),
      this.getEventDetails()
    ]);
    if (!data) return [];
    return data.map((row: any) => mapTicket(row, row.orders?.order_number || '', event));
  }

  async updateAttendee(
    ticketId: string,
    updates: { attendeeName?: string; attendeeTitle?: string },
    actor = 'Super Admin'
  ): Promise<Ticket | null> {
    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.attendeeName) patch.attendee_name = updates.attendeeName;
    if (updates.attendeeTitle) patch.attendee_title = updates.attendeeTitle;

    const { data, error } = await supabase.from('tickets').update(patch).eq('id', ticketId).select().single();
    if (error || !data) return null;

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'ATTENDEE_DETAILS_UPDATED',
      targetType: 'ticket',
      targetId: ticketId,
      details: updates
    });

    const [{ data: order }, event] = await Promise.all([
      supabase.from('orders').select('order_number').eq('id', data.order_id).maybeSingle(),
      this.getEventDetails()
    ]);
    return mapTicket(data, order?.order_number || '', event);
  }

  // -------------------------------------------------------------------------
  // Check-In (atomic via RPC — prevents double check-in race conditions)
  // -------------------------------------------------------------------------

  async checkInTicket(
    identifier: string,
    staffUser: { id: string; name: string },
    mode: 'online' | 'offline_sync' = 'online',
    deviceInfo = 'Scanner Device'
  ): Promise<{ status: 'success' | 'already_used' | 'invalid'; message: string; ticket?: Ticket; scannedAt?: string }> {
    const { data, error } = await supabase.rpc('check_in_ticket', {
      p_identifier: identifier.trim(),
      p_staff_id: staffUser.id,
      p_staff_name: staffUser.name,
      p_mode: mode,
      p_device_info: deviceInfo
    });

    if (error || !data) {
      return { status: 'invalid', message: 'Unable to process check-in. Please try again.' };
    }

    if (data.status === 'success') {
      this.logAudit({
        actor: staffUser.name,
        role: 'checkin_staff',
        action: 'TICKET_CHECKED_IN',
        targetType: 'ticket',
        targetId: data.ticket?.id,
        details: { ticketCode: data.ticket?.ticket_code, mode }
      });
    }

    let ticket: Ticket | undefined;
    if (data.ticket) {
      const [{ data: order }, event] = await Promise.all([
        supabase.from('orders').select('order_number').eq('id', data.ticket.order_id).maybeSingle(),
        this.getEventDetails()
      ]);
      ticket = mapTicket(data.ticket, order?.order_number || '', event);
    }

    return { status: data.status, message: data.message, ticket, scannedAt: data.scannedAt };
  }

  async getOfflineManifest(): Promise<{ syncTimestamp: string; tickets: any[] }> {
    const { data } = await supabase
      .from('tickets')
      .select('id, ticket_code, qr_token, attendee_name, attendee_title, ticket_type_name, status, checked_in_at');
    return {
      syncTimestamp: new Date().toISOString(),
      tickets: (data || []).map((t) => ({
        id: t.id,
        ticketCode: t.ticket_code,
        qrToken: t.qr_token,
        attendeeName: t.attendee_name,
        attendeeTitle: t.attendee_title,
        ticketTypeName: t.ticket_type_name,
        status: t.status,
        checkedInAt: t.checked_in_at
      }))
    };
  }

  async processBatchCheckIns(
    items: { qrTokenOrCode: string; scannedAt: string; staffId: string; staffName: string }[]
  ): Promise<{ synced: number; conflicts: number; results: any[] }> {
    let synced = 0;
    let conflicts = 0;
    const results: any[] = [];

    for (const item of items) {
      const result = await this.checkInTicket(item.qrTokenOrCode, { id: item.staffId, name: item.staffName }, 'offline_sync');
      if (result.status === 'success') {
        synced++;
        results.push({ id: item.qrTokenOrCode, status: 'success' });
      } else {
        conflicts++;
        results.push({ id: item.qrTokenOrCode, status: result.status, checkedInAt: result.ticket?.checkedInAt });
      }
    }

    return { synced, conflicts, results };
  }

  // -------------------------------------------------------------------------
  // Admin Stats / Audit
  // -------------------------------------------------------------------------

  async getAdminStats(): Promise<AdminStats> {
    const [ticketTypes, orders, tickets, { data: recentCheckIns }] = await Promise.all([
      this.getTicketTypes(),
      this.getAllOrders(),
      this.getAllTickets(),
      supabase.from('check_ins').select('*').order('scanned_at', { ascending: false }).limit(15)
    ]);

    const paidOrders = orders.filter((o) => o.status === 'paid');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalTicketsSold = ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
    const totalTicketsRemaining = ticketTypes.reduce((sum, tt) => sum + tt.availableInventory, 0);
    const checkedInCount = tickets.filter((t) => t.status === 'checked_in').length;
    const checkInPercentage = tickets.length > 0 ? Math.round((checkedInCount / tickets.length) * 100) : 0;

    const revenueByTicketType = ticketTypes.map((tt) => ({
      ticketTypeName: tt.name,
      soldCount: tt.soldCount,
      revenue: tt.soldCount * tt.price,
      inventory: tt.originalInventory,
      remaining: tt.availableInventory
    }));

    const ordersByStatus: Record<any, number> = {
      pending: orders.filter((o) => o.status === 'pending').length,
      paid: paidOrders.length,
      failed: orders.filter((o) => o.status === 'failed').length,
      expired: orders.filter((o) => o.status === 'expired').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length
    };

    return {
      totalRevenue,
      totalTicketsSold,
      totalTicketsRemaining,
      totalOrders: orders.length,
      totalAttendees: tickets.length,
      totalCheckedIn: checkedInCount,
      checkInPercentage,
      revenueByTicketType,
      recentOrders: orders.slice(0, 10),
      recentCheckIns: (recentCheckIns || []).map(mapCheckIn),
      ordersByStatus
    };
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500);
    return (data || []).map(mapAuditLog);
  }

  logAudit(entry: Omit<AuditLog, 'id' | 'createdAt'>): void {
    // Fire-and-forget — never block the request path on an audit log write.
    supabase
      .from('audit_logs')
      .insert({
        actor: entry.actor,
        role: entry.role,
        action: entry.action,
        target_type: entry.targetType,
        target_id: entry.targetId || null,
        details: entry.details || null,
        ip_address: entry.ipAddress || null
      })
      .then(({ error }) => {
        if (error) console.error('Failed to write audit log:', error.message);
      });
  }

  // -------------------------------------------------------------------------
  // Sessions (real, revocable login tokens)
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // Sessions (real, revocable login tokens) — persisted in admin_sessions.
  //
  // This used to be a plain in-memory Map. That's broken on Vercel: each
  // serverless function invocation can land on a different, freshly
  // cold-started instance with its own empty Map, so a session created by
  // login could be invisible to the very next request — admins would get
  // logged out randomly, sometimes immediately after logging in. The
  // admin_sessions table exists specifically so sessions survive across
  // instances; this now actually uses it.
  // -------------------------------------------------------------------------

  async createSession(role: 'admin' | 'staff', displayName: string, hoursValid = 12): Promise<string> {
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + hoursValid * 60 * 60 * 1000).toISOString();
    const { error } = await supabase.from('admin_sessions').insert({
      token_hash: hashToken(token),
      role,
      display_name: displayName,
      expires_at: expiresAt
    });
    if (error) {
      throw new Error(`Failed to create session: ${error.message}`);
    }
    return token;
  }

  async resolveSession(token: string): Promise<{ role: 'admin' | 'staff'; displayName: string } | null> {
    const tokenHash = hashToken(token);
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('role, display_name, expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (error || !data) return null;

    if (new Date(data.expires_at).getTime() < Date.now()) {
      supabase.from('admin_sessions').delete().eq('token_hash', tokenHash).then(() => {});
      return null;
    }

    return { role: data.role, displayName: data.display_name };
  }

  async revokeSession(token: string): Promise<void> {
    await supabase.from('admin_sessions').delete().eq('token_hash', hashToken(token));
  }

  // -------------------------------------------------------------------------
  // Payment Settings (encrypted Flutterwave keys, managed via admin dashboard)
  // -------------------------------------------------------------------------

  /** Public-safe view for the admin dashboard — never includes decrypted secrets. */
  async getPaymentSettingsStatus(): Promise<{
    isConfigured: boolean;
    publicKeyPreview: string | null;
    updatedAt: string | null;
    updatedBy: string | null;
  }> {
    const { data } = await supabase.from('payment_settings').select('*').eq('id', true).maybeSingle();
    if (!data) return { isConfigured: false, publicKeyPreview: null, updatedAt: null, updatedBy: null };
    return {
      isConfigured: !!data.is_configured,
      publicKeyPreview: data.flutterwave_public_key ? maskSecret(data.flutterwave_public_key, 6) : null,
      updatedAt: data.updated_at,
      updatedBy: data.updated_by
    };
  }

  /** SERVER-ONLY — decrypted keys for actually calling Flutterwave. Never expose via any API response. */
  async getDecryptedPaymentSettings(): Promise<{ publicKey: string; secretKey: string; secretHash: string } | null> {
    const { data } = await supabase.from('payment_settings').select('*').eq('id', true).maybeSingle();
    if (!data || !data.is_configured || !data.flutterwave_secret_key_encrypted) return null;
    try {
      return {
        publicKey: data.flutterwave_public_key || '',
        secretKey: decryptSecret(data.flutterwave_secret_key_encrypted),
        secretHash: data.flutterwave_secret_hash_encrypted ? decryptSecret(data.flutterwave_secret_hash_encrypted) : ''
      };
    } catch (err) {
      console.error('Failed to decrypt payment settings — check SETTINGS_ENCRYPTION_KEY:', err);
      return null;
    }
  }

  async savePaymentSettings(
    input: { publicKey: string; secretKey: string; secretHash?: string },
    actor: string
  ): Promise<void> {
    if (!input.publicKey?.startsWith('FLWPUBK')) {
      throw new Error('That does not look like a valid Flutterwave public key (should start with FLWPUBK).');
    }
    if (!input.secretKey?.startsWith('FLWSECK')) {
      throw new Error('That does not look like a valid Flutterwave secret key (should start with FLWSECK).');
    }

    const { error } = await supabase
      .from('payment_settings')
      .update({
        flutterwave_public_key: input.publicKey.trim(),
        flutterwave_secret_key_encrypted: encryptSecret(input.secretKey.trim()),
        flutterwave_secret_hash_encrypted: input.secretHash ? encryptSecret(input.secretHash.trim()) : null,
        is_configured: true,
        updated_by: actor,
        updated_at: new Date().toISOString()
      })
      .eq('id', true);

    if (error) throw new Error('Failed to save payment settings: ' + error.message);

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'PAYMENT_SETTINGS_UPDATED',
      targetType: 'payment_settings',
      details: { publicKeyPreview: maskSecret(input.publicKey, 6) }
    });
  }

  async clearPaymentSettings(actor: string): Promise<void> {
    await supabase
      .from('payment_settings')
      .update({
        flutterwave_public_key: null,
        flutterwave_secret_key_encrypted: null,
        flutterwave_secret_hash_encrypted: null,
        is_configured: false,
        updated_by: actor,
        updated_at: new Date().toISOString()
      })
      .eq('id', true);

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'PAYMENT_SETTINGS_CLEARED',
      targetType: 'payment_settings'
    });
  }
}

export const db = new DatabaseStore();

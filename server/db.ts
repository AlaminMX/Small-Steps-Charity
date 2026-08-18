import crypto from 'crypto';
import {
  AdminStats,
  AdminUser,
  AttendeeInput,
  AuditLog,
  CheckInRecord,
  EventDetails,
  Order,
  OrderItem,
  Ticket,
  TicketStatus,
  TicketType
} from '../src/types';

// In-memory persistent database engine initialized with Small Steps The Burgundy Affair data
class DatabaseStore {
  private eventDetails: EventDetails = {
    id: '00000000-0000-0000-0000-000000000001',
    title: 'Small Steps: The Burgundy Affair',
    theme: 'Beyond the Red Carpet',
    eventDate: '2026-11-28',
    eventTime: '4:00 PM',
    dressCode: 'Black Tie',
    venueNotes: 'Venue details will be sent to your email after purchase.',
    description:
      'An elegant evening dedicated to compassion, generosity, and meaningful impact. Hosted by Small Steps Charity Initiative to support sanitary and personal hygiene supplies for secondary school students.',
    currency: 'NGN',
    currencySymbol: '₦',
    noRefundNotice: 'All ticket sales are final. Strictly no refunds under any circumstances.',
    timezone: 'Africa/Lagos',
    isActive: true,
    updatedAt: new Date().toISOString()
  };

  private ticketTypes: TicketType[] = [
    {
      id: '00000000-0000-0000-0000-000000000011',
      eventId: '00000000-0000-0000-0000-000000000001',
      name: 'Early Bird',
      price: 25000,
      originalInventory: 50,
      availableInventory: 50,
      soldCount: 0,
      reservedCount: 0,
      isEnabled: true,
      description: 'Special early registration tier for patrons and supporters. Limited availability.',
      perks: [
        'Gala Admission',
        'Red Carpet Entry',
        'Gourmet Dinner',
        'Commemorative Event Badge',
        'Direct Charity Impact Contribution'
      ],
      sortOrder: 1
    },
    {
      id: '00000000-0000-0000-0000-000000000012',
      eventId: '00000000-0000-0000-0000-000000000001',
      name: 'Regular',
      price: 30000,
      originalInventory: 300,
      availableInventory: 300,
      soldCount: 0,
      reservedCount: 0,
      isEnabled: true,
      description: 'Standard gala admission with complete dinner and charity presentation access.',
      perks: [
        'Full Gala Evening Admission',
        'Red Carpet Experience',
        'Multi-Course Gala Dinner',
        'Charity Impact Presentation',
        'Network with Philanthropists'
      ],
      sortOrder: 2
    },
    {
      id: '00000000-0000-0000-0000-000000000013',
      eventId: '00000000-0000-0000-0000-000000000001',
      name: 'VIP',
      price: 50000,
      originalInventory: 50,
      availableInventory: 50,
      soldCount: 0,
      reservedCount: 0,
      isEnabled: true,
      description: 'Exclusive VIP seating, priority entrance, champagne reception, and special recognition.',
      perks: [
        'Priority VIP Red Carpet & Seating',
        'Exclusive Champagne Reception',
        'Gourmet 4-Course Dinner Service',
        'VIP Lounge Access',
        'Official Small Steps Benefactor Recognition',
        'Deluxe Charity Gift Box'
      ],
      sortOrder: 3
    }
  ];

  private orders: Map<string, Order> = new Map();
  private tickets: Map<string, Ticket> = new Map();
  private checkIns: CheckInRecord[] = [];
  private auditLogs: AuditLog[] = [];
  private payments: Map<string, any> = new Map();

  constructor() {
    this.startExpirationWorker();
    this.seedInitialSampleData();
  }

  // Periodic worker to release unpaid reservations older than 15 minutes
  private startExpirationWorker() {
    setInterval(() => {
      const now = new Date().getTime();
      this.orders.forEach((order) => {
        if (order.status === 'pending') {
          const expiresAt = new Date(order.expiresAt).getTime();
          if (now > expiresAt) {
            this.expireOrder(order.id);
          }
        }
      });
    }, 15000); // Check every 15 seconds
  }

  private seedInitialSampleData() {
    // Add initial audit log
    this.auditLogs.push({
      id: crypto.randomUUID(),
      actor: 'System Initialization',
      role: 'system',
      action: 'SYSTEM_BOOTSTRAP',
      targetType: 'event',
      targetId: this.eventDetails.id,
      details: { event: this.eventDetails.title, date: this.eventDetails.eventDate },
      createdAt: new Date().toISOString()
    });
  }

  // Event Details
  public getEventDetails(): EventDetails {
    return { ...this.eventDetails };
  }

  public updateEventDetails(updates: Partial<EventDetails>, actor = 'Super Admin'): EventDetails {
    this.eventDetails = {
      ...this.eventDetails,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'EVENT_SETTINGS_UPDATED',
      targetType: 'event',
      targetId: this.eventDetails.id,
      details: updates
    });

    return { ...this.eventDetails };
  }

  // Ticket Types
  public getTicketTypes(): TicketType[] {
    return this.ticketTypes.map((tt) => ({ ...tt }));
  }

  public getTicketTypeById(id: string): TicketType | undefined {
    return this.ticketTypes.find((tt) => tt.id === id);
  }

  public updateTicketType(
    id: string,
    updates: { isEnabled?: boolean; originalInventory?: number },
    actor = 'Super Admin'
  ): TicketType | null {
    const tt = this.ticketTypes.find((t) => t.id === id);
    if (!tt) return null;

    if (updates.isEnabled !== undefined) {
      tt.isEnabled = updates.isEnabled;
    }

    if (updates.originalInventory !== undefined) {
      const diff = updates.originalInventory - tt.originalInventory;
      tt.originalInventory = updates.originalInventory;
      tt.availableInventory = Math.max(0, tt.availableInventory + diff);
    }

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'TICKET_TYPE_UPDATED',
      targetType: 'ticket_type',
      targetId: id,
      details: { name: tt.name, ...updates }
    });

    return { ...tt };
  }

  // Create Pending Order & Reserve Inventory (15 min lock)
  public createPendingOrder(data: {
    buyerName: string;
    buyerEmail: string;
    buyerPhone: string;
    items: { ticketTypeId: string; quantity: number }[];
    attendees: AttendeeInput[];
  }): { success: boolean; order?: Order; error?: string } {
    // 1. Validate items and inventory atomically
    let totalAmount = 0;
    const orderItems: OrderItem[] = [];

    // Verify quantity bounds and availability
    for (const item of data.items) {
      if (item.quantity <= 0) continue;
      const tt = this.ticketTypes.find((t) => t.id === item.ticketTypeId);
      if (!tt || !tt.isEnabled) {
        return { success: false, error: `Ticket category is not available.` };
      }
      if (tt.availableInventory < item.quantity) {
        return {
          success: false,
          error: `Insufficient inventory for ${tt.name}. Only ${tt.availableInventory} ticket(s) remaining.`
        };
      }
      const subtotal = tt.price * item.quantity;
      totalAmount += subtotal;

      orderItems.push({
        id: crypto.randomUUID(),
        orderId: '',
        ticketTypeId: tt.id,
        ticketTypeName: tt.name,
        unitPrice: tt.price,
        quantity: item.quantity,
        subtotal
      });
    }

    if (orderItems.length === 0) {
      return { success: false, error: 'No tickets selected.' };
    }

    // Check attendee count matches ticket quantity
    const totalRequestedTickets = data.items.reduce((acc, i) => acc + i.quantity, 0);
    if (data.attendees.length !== totalRequestedTickets) {
      return {
        success: false,
        error: `Please provide details for all ${totalRequestedTickets} attendees.`
      };
    }

    // 2. Reserve inventory
    for (const item of data.items) {
      const tt = this.ticketTypes.find((t) => t.id === item.ticketTypeId)!;
      tt.availableInventory -= item.quantity;
      tt.reservedCount += item.quantity;
    }

    // 3. Create Order
    const orderId = crypto.randomUUID();
    const orderNumber = `SSG-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const paymentReference = `FLW-SS-${orderId.slice(0, 8)}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins

    orderItems.forEach((oi) => (oi.orderId = orderId));

    const order: Order = {
      id: orderId,
      orderNumber,
      buyerName: data.buyerName.trim(),
      buyerEmail: data.buyerEmail.trim().toLowerCase(),
      buyerPhone: data.buyerPhone.trim(),
      totalAmount,
      currency: 'NGN',
      status: 'pending',
      paymentReference,
      expiresAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: orderItems,
      attendees: data.attendees.map((att) => ({
        ...att,
        id: crypto.randomUUID()
      }))
    };

    this.orders.set(orderId, order);

    return { success: true, order };
  }

  // Order Expiration Handler
  public expireOrder(orderId: string): boolean {
    const order = this.orders.get(orderId);
    if (!order || order.status !== 'pending') return false;

    // Release reserved inventory
    for (const item of order.items) {
      const tt = this.ticketTypes.find((t) => t.id === item.ticketTypeId);
      if (tt) {
        tt.availableInventory += item.quantity;
        tt.reservedCount = Math.max(0, tt.reservedCount - item.quantity);
      }
    }

    order.status = 'expired';
    order.updatedAt = new Date().toISOString();

    this.logAudit({
      actor: 'Auto-Expiration Worker',
      role: 'system',
      action: 'ORDER_EXPIRED',
      targetType: 'order',
      targetId: orderId,
      details: { orderNumber: order.orderNumber, reason: '15-minute payment window elapsed' }
    });

    return true;
  }

  // Mark Order as Paid and Issue Unique Non-Sequential Tickets
  public markOrderAsPaid(
    orderId: string,
    flutterwaveTxId: string,
    rawPaymentData?: any
  ): { success: boolean; order?: Order; tickets?: Ticket[]; error?: string } {
    const order = this.orders.get(orderId);
    if (!order) {
      return { success: false, error: 'Order not found.' };
    }

    if (order.status === 'paid') {
      // Idempotency: Return existing tickets
      const existingTickets = Array.from(this.tickets.values()).filter(
        (t) => t.orderId === orderId
      );
      return { success: true, order, tickets: existingTickets };
    }

    if (order.status === 'expired' || order.status === 'cancelled') {
      return { success: false, error: 'Order has expired and cannot be marked as paid.' };
    }

    // Transition inventory from reserved to sold
    for (const item of order.items) {
      const tt = this.ticketTypes.find((t) => t.id === item.ticketTypeId);
      if (tt) {
        tt.reservedCount = Math.max(0, tt.reservedCount - item.quantity);
        tt.soldCount += item.quantity;
      }
    }

    order.status = 'paid';
    order.flutterwaveTxId = flutterwaveTxId;
    order.updatedAt = new Date().toISOString();

    // Record Payment
    this.payments.set(orderId, {
      id: crypto.randomUUID(),
      orderId,
      provider: 'flutterwave',
      transactionRef: order.paymentReference,
      flwRef: flutterwaveTxId,
      amount: order.totalAmount,
      currency: 'NGN',
      status: 'successful',
      rawResponse: rawPaymentData,
      verifiedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    });

    // Generate individual tickets for each attendee
    const generatedTickets: Ticket[] = [];

    for (let i = 0; i < order.attendees.length; i++) {
      const attendee = order.attendees[i];
      const tt = this.ticketTypes.find((t) => t.id === attendee.ticketTypeId);
      const prefix = tt?.name === 'VIP' ? 'VIP' : tt?.name === 'Early Bird' ? 'EB' : 'REG';
      const randomSeq = crypto.randomInt(10000, 99999);
      const randomAlpha = crypto.randomBytes(2).toString('hex').toUpperCase();
      const ticketCode = `SSCA-2026-${prefix}-${randomSeq}${randomAlpha}`;
      const qrToken = crypto.randomBytes(24).toString('hex');

      const ticket: Ticket = {
        id: crypto.randomUUID(),
        ticketCode,
        qrToken,
        orderId: order.id,
        orderNumber: order.orderNumber,
        attendeeId: attendee.id || crypto.randomUUID(),
        attendeeName: attendee.fullName,
        attendeeTitle: attendee.title || 'Mr',
        attendeeGender: attendee.gender || 'male',
        ticketTypeId: attendee.ticketTypeId,
        ticketTypeName: attendee.ticketTypeName,
        price: attendee.ticketPrice || tt?.price || 0,
        status: 'issued',
        createdAt: new Date().toISOString(),
        eventDetails: {
          title: this.eventDetails.title,
          theme: this.eventDetails.theme,
          eventDate: this.eventDetails.eventDate,
          eventTime: this.eventDetails.eventTime,
          dressCode: this.eventDetails.dressCode,
          venueNotes: this.eventDetails.venueNotes
        }
      };

      this.tickets.set(ticket.id, ticket);
      generatedTickets.push(ticket);
    }

    this.logAudit({
      actor: order.buyerEmail,
      role: 'customer',
      action: 'PAYMENT_VERIFIED_TICKETS_ISSUED',
      targetType: 'order',
      targetId: order.id,
      details: {
        orderNumber: order.orderNumber,
        amount: order.totalAmount,
        ticketCount: generatedTickets.length,
        txId: flutterwaveTxId
      }
    });

    return { success: true, order, tickets: generatedTickets };
  }

  // Get Order By ID or Reference
  public getOrder(orderIdOrRef: string): Order | undefined {
    if (this.orders.has(orderIdOrRef)) {
      return this.orders.get(orderIdOrRef);
    }
    return Array.from(this.orders.values()).find(
      (o) => o.orderNumber === orderIdOrRef || o.paymentReference === orderIdOrRef
    );
  }

  // Get All Orders for Admin
  public getAllOrders(): Order[] {
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // Get Orders By Buyer Email
  public getOrdersByEmail(email: string): Order[] {
    const cleanEmail = email.trim().toLowerCase();
    return Array.from(this.orders.values()).filter(
      (o) => o.buyerEmail.toLowerCase() === cleanEmail && o.status === 'paid'
    );
  }

  // Get Tickets By Order ID
  public getTicketsByOrderId(orderId: string): Ticket[] {
    return Array.from(this.tickets.values()).filter((t) => t.orderId === orderId);
  }

  // Get Ticket by ID or Token or Code
  public getTicketByIdOrToken(tokenOrCode: string): Ticket | undefined {
    return (
      this.tickets.get(tokenOrCode) ||
      Array.from(this.tickets.values()).find(
        (t) =>
          t.qrToken === tokenOrCode ||
          t.ticketCode.toUpperCase() === tokenOrCode.trim().toUpperCase()
      )
    );
  }

  // Get All Tickets for Admin
  public getAllTickets(): Ticket[] {
    return Array.from(this.tickets.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  // Atomic Check-In Verification (Safe against race conditions)
  public checkInTicket(
    identifier: string, // qrToken or ticketCode
    staffUser: { id: string; name: string },
    mode: 'online' | 'offline_sync' = 'online',
    deviceInfo = 'Scanner Device'
  ): {
    status: 'success' | 'already_used' | 'invalid';
    message: string;
    ticket?: Ticket;
    scannedAt?: string;
  } {
    const cleanId = identifier.trim();
    const ticket = this.getTicketByIdOrToken(cleanId);

    if (!ticket) {
      return {
        status: 'invalid',
        message: 'Invalid Ticket. No record found for this QR code or Ticket ID.'
      };
    }

    if (ticket.status === 'checked_in') {
      return {
        status: 'already_used',
        message: `Ticket already used. Checked in at ${new Date(
          ticket.checkedInAt || ''
        ).toLocaleTimeString()} by ${ticket.checkedInBy || 'Staff'}.`,
        ticket
      };
    }

    if (ticket.status === 'invalidated') {
      return {
        status: 'invalid',
        message: 'This ticket has been revoked or invalidated by administration.',
        ticket
      };
    }

    // Atomic update
    const scannedAt = new Date().toISOString();
    ticket.status = 'checked_in';
    ticket.checkedInAt = scannedAt;
    ticket.checkedInBy = staffUser.name;

    const checkInRecord: CheckInRecord = {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      attendeeName: ticket.attendeeName,
      ticketTypeName: ticket.ticketTypeName,
      staffId: staffUser.id,
      staffName: staffUser.name,
      mode,
      scannedAt,
      deviceInfo
    };

    this.checkIns.push(checkInRecord);

    this.logAudit({
      actor: staffUser.name,
      role: 'checkin_staff',
      action: 'TICKET_CHECKED_IN',
      targetType: 'ticket',
      targetId: ticket.id,
      details: {
        ticketCode: ticket.ticketCode,
        attendeeName: ticket.attendeeName,
        mode,
        scannedAt
      }
    });

    return {
      status: 'success',
      message: `Welcome, ${ticket.attendeeTitle} ${ticket.attendeeName}! Check-in verified.`,
      ticket,
      scannedAt
    };
  }

  // Check-In Manifest for Offline Sync
  public getOfflineManifest(): {
    syncTimestamp: string;
    tickets: {
      id: string;
      ticketCode: string;
      qrToken: string;
      attendeeName: string;
      attendeeTitle: string;
      ticketTypeName: string;
      status: TicketStatus;
      checkedInAt?: string;
    }[];
  } {
    return {
      syncTimestamp: new Date().toISOString(),
      tickets: Array.from(this.tickets.values()).map((t) => ({
        id: t.id,
        ticketCode: t.ticketCode,
        qrToken: t.qrToken,
        attendeeName: t.attendeeName,
        attendeeTitle: t.attendeeTitle,
        ticketTypeName: t.ticketTypeName,
        status: t.status,
        checkedInAt: t.checkedInAt
      }))
    };
  }

  // Process Batch Offline Check-Ins
  public processBatchCheckIns(
    items: {
      qrTokenOrCode: string;
      scannedAt: string;
      staffId: string;
      staffName: string;
    }[]
  ): { synced: number; conflicts: number; results: any[] } {
    let synced = 0;
    let conflicts = 0;
    const results: any[] = [];

    for (const item of items) {
      const ticket = this.getTicketByIdOrToken(item.qrTokenOrCode);
      if (!ticket) {
        conflicts++;
        results.push({ id: item.qrTokenOrCode, status: 'invalid' });
        continue;
      }

      if (ticket.status === 'checked_in') {
        conflicts++;
        results.push({
          id: item.qrTokenOrCode,
          status: 'already_used',
          checkedInAt: ticket.checkedInAt
        });
        continue;
      }

      // Safe update
      ticket.status = 'checked_in';
      ticket.checkedInAt = item.scannedAt || new Date().toISOString();
      ticket.checkedInBy = item.staffName;

      this.checkIns.push({
        id: crypto.randomUUID(),
        ticketId: ticket.id,
        ticketCode: ticket.ticketCode,
        attendeeName: ticket.attendeeName,
        ticketTypeName: ticket.ticketTypeName,
        staffId: item.staffId,
        staffName: item.staffName,
        mode: 'offline_sync',
        scannedAt: ticket.checkedInAt
      });

      synced++;
      results.push({ id: item.qrTokenOrCode, status: 'success' });
    }

    return { synced, conflicts, results };
  }

  // Get Admin Overview Stats
  public getAdminStats(): AdminStats {
    const ordersList = Array.from(this.orders.values());
    const ticketsList = Array.from(this.tickets.values());

    const paidOrders = ordersList.filter((o) => o.status === 'paid');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    const totalTicketsSold = this.ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
    const totalTicketsRemaining = this.ticketTypes.reduce(
      (sum, tt) => sum + tt.availableInventory,
      0
    );

    const checkedInCount = ticketsList.filter((t) => t.status === 'checked_in').length;
    const checkInPercentage =
      ticketsList.length > 0 ? Math.round((checkedInCount / ticketsList.length) * 100) : 0;

    const revenueByTicketType = this.ticketTypes.map((tt) => ({
      ticketTypeName: tt.name,
      soldCount: tt.soldCount,
      revenue: tt.soldCount * tt.price,
      inventory: tt.originalInventory,
      remaining: tt.availableInventory
    }));

    const ordersByStatus: Record<any, number> = {
      pending: ordersList.filter((o) => o.status === 'pending').length,
      paid: paidOrders.length,
      failed: ordersList.filter((o) => o.status === 'failed').length,
      expired: ordersList.filter((o) => o.status === 'expired').length,
      cancelled: ordersList.filter((o) => o.status === 'cancelled').length
    };

    return {
      totalRevenue,
      totalTicketsSold,
      totalTicketsRemaining,
      totalOrders: ordersList.length,
      totalAttendees: ticketsList.length,
      totalCheckedIn: checkedInCount,
      checkInPercentage,
      revenueByTicketType,
      recentOrders: ordersList.slice(0, 10),
      recentCheckIns: this.checkIns.slice(-15).reverse(),
      ordersByStatus
    };
  }

  // Get Audit Logs
  public getAuditLogs(): AuditLog[] {
    return [...this.auditLogs].reverse();
  }

  public logAudit(entry: Omit<AuditLog, 'id' | 'createdAt'>) {
    this.auditLogs.push({
      ...entry,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    });
  }

  // Update Attendee
  public updateAttendee(
    ticketId: string,
    updates: { attendeeName?: string; attendeeTitle?: string },
    actor = 'Super Admin'
  ): Ticket | null {
    const ticket = this.tickets.get(ticketId);
    if (!ticket) return null;

    if (updates.attendeeName) ticket.attendeeName = updates.attendeeName;
    if (updates.attendeeTitle) ticket.attendeeTitle = updates.attendeeTitle;

    this.logAudit({
      actor,
      role: 'super_admin',
      action: 'ATTENDEE_DETAILS_UPDATED',
      targetType: 'ticket',
      targetId: ticket.id,
      details: updates
    });

    return { ...ticket };
  }
}

export const db = new DatabaseStore();

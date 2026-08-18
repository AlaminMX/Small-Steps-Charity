export type TicketStatus = 'issued' | 'valid' | 'checked_in' | 'invalidated';
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled';
export type PaymentStatus = 'pending' | 'successful' | 'failed';
export type UserRole = 'super_admin' | 'checkin_staff' | 'customer';

export interface EventDetails {
  id: string;
  title: string;
  theme: string;
  eventDate: string; // ISO date string e.g. "2026-11-28"
  eventTime: string; // e.g. "4:00 PM"
  dressCode: string; // "Black Tie"
  venueNotes: string; // "Venue details will be sent to your email after purchase."
  description: string;
  currency: string; // "NGN"
  currencySymbol: string; // "₦"
  noRefundNotice: string;
  timezone: string; // "Africa/Lagos"
  isActive: boolean;
  updatedAt: string;
}

export interface TicketType {
  id: string;
  eventId: string;
  name: string; // "Early Bird" | "Regular" | "VIP"
  price: number; // 25000 | 30000 | 50000
  originalInventory: number;
  availableInventory: number;
  soldCount: number;
  reservedCount: number;
  isEnabled: boolean;
  description: string;
  perks: string[];
  sortOrder: number;
}

export interface AttendeeInput {
  id?: string;
  title: 'Mr' | 'Mrs' | 'Miss' | 'Dr' | 'Chief' | 'Hon';
  fullName: string;
  gender: 'male' | 'female' | 'other';
  ticketTypeId: string;
  ticketTypeName: string;
  ticketPrice: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  ticketTypeId: string;
  ticketTypeName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  paymentReference: string;
  flutterwaveTxId?: string;
  expiresAt: string; // ISO string 15 mins from creation
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  attendees: AttendeeInput[];
}

export interface Ticket {
  id: string;
  ticketCode: string; // e.g. "SSCA-2026-EB-84920"
  qrToken: string;
  orderId: string;
  orderNumber: string;
  attendeeId: string;
  attendeeName: string;
  attendeeTitle: string;
  attendeeGender: string;
  ticketTypeId: string;
  ticketTypeName: string;
  price: number;
  status: TicketStatus;
  checkedInAt?: string;
  checkedInBy?: string;
  createdAt: string;
  eventDetails: {
    title: string;
    theme: string;
    eventDate: string;
    eventTime: string;
    dressCode: string;
    venueNotes: string;
  };
}

export interface CheckInRecord {
  id: string;
  ticketId: string;
  ticketCode: string;
  attendeeName: string;
  ticketTypeName: string;
  staffId: string;
  staffName: string;
  mode: 'online' | 'offline_sync';
  scannedAt: string;
  deviceInfo?: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'checkin_staff';
  token?: string;
}

export interface AdminStats {
  totalRevenue: number;
  totalTicketsSold: number;
  totalTicketsRemaining: number;
  totalOrders: number;
  totalAttendees: number;
  totalCheckedIn: number;
  checkInPercentage: number;
  revenueByTicketType: {
    ticketTypeName: string;
    soldCount: number;
    revenue: number;
    inventory: number;
    remaining: number;
  }[];
  recentOrders: Order[];
  recentCheckIns: CheckInRecord[];
  ordersByStatus: Record<OrderStatus, number>;
}

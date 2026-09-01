import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Ticket,
  Users,
  QrCode,
  Sliders,
  BarChart3,
  Calendar,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  Search,
  RefreshCw,
  Edit2,
  Check,
  X,
  Send,
  LogOut,
  Sparkles,
  DollarSign,
  ChevronDown,
  Menu
} from 'lucide-react';
import { AdminStats, AuditLog, EventDetails, Order, TicketType } from '../../types';
import { api } from '../../lib/api';
import { AnalyticsView } from './AnalyticsView';
import { PaymentSettingsPanel } from './PaymentSettingsPanel';
import { generateAdminReportPDF } from '../../lib/pdfGenerator';

interface AdminDashboardProps {
  onLogout: () => void;
  event: EventDetails;
  onEventUpdated: (event: EventDetails) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onLogout,
  event,
  onEventUpdated
}) => {
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'orders'
    | 'tickets'
    | 'attendees'
    | 'checkin'
    | 'ticket_types'
    | 'analytics'
    | 'event_settings'
    | 'payment_settings'
    | 'audit_logs'
    | 'exports'
  >('overview');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Edit Attendee Modal
  const [editingAttendee, setEditingAttendee] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('Mr');

  // Edit Event Settings Form State
  const [eventForm, setEventForm] = useState<Partial<EventDetails>>({ ...event });
  const [eventSaveStatus, setEventSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Load all initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [s, o, t, a, tt, l] = await Promise.all([
        api.getAdminStats(),
        api.getAdminOrders(),
        api.getAdminTickets(),
        api.getAdminAttendees(),
        api.getAdminTicketTypes(),
        api.getAuditLogs()
      ]);
      setStats(s);
      setOrders(o);
      setTickets(t);
      setAttendees(a);
      setTicketTypes(tt);
      setAuditLogs(l);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setEventForm({ ...event });
  }, [event]);

  // Handle Event Settings Save
  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventSaveStatus('saving');
    try {
      const updated = await api.updateEvent(eventForm);
      onEventUpdated(updated);
      setEventSaveStatus('saved');
      setTimeout(() => setEventSaveStatus('idle'), 3000);
      loadData();
    } catch (err) {
      alert('Failed to save event settings');
      setEventSaveStatus('idle');
    }
  };

  // Handle Ticket Type Update
  const handleUpdateTicketType = async (id: string, updates: any) => {
    try {
      await api.updateTicketType(id, updates);
      loadData();
    } catch (err: any) {
      alert('Failed to update ticket type: ' + err.message);
    }
  };

  // Handle Resend Email
  const handleResend = async (orderId: string) => {
    try {
      await api.resendTicketEmail(orderId);
      alert('Passes email dispatched successfully.');
    } catch {
      alert('Failed to dispatch email.');
    }
  };

  // Handle Attendee Edit Save
  const handleSaveAttendee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttendee) return;
    try {
      await api.updateAttendee(editingAttendee.ticketId, {
        attendeeName: editName,
        attendeeTitle: editTitle
      });
      setEditingAttendee(null);
      loadData();
    } catch (err) {
      alert('Failed to update attendee');
    }
  };

  const [menuDropdownOpen, setMenuDropdownOpen] = useState(false);
  const menuDropdownRef = useRef<HTMLDivElement>(null);

  // Close admin menu dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuDropdownRef.current && !menuDropdownRef.current.contains(event.target as Node)) {
        setMenuDropdownOpen(false);
      }
    };
    if (menuDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuDropdownOpen]);

  // Filtered Orders
  const filteredOrders = orders.filter((o) => {
    const matchesQuery =
      o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.buyerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.buyerEmail.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    return matchesQuery && matchesStatus;
  });

  const adminNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'tickets', label: `Tickets (${tickets.length})`, icon: Ticket },
    { id: 'attendees', label: `Attendees (${attendees.length})`, icon: Users },
    { id: 'checkin', label: 'Check-In View', icon: QrCode },
    { id: 'ticket_types', label: 'Ticket Categories', icon: Sliders },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'event_settings', label: 'Event Settings', icon: Calendar },
    { id: 'payment_settings', label: 'Payment Integration', icon: DollarSign },
    { id: 'audit_logs', label: 'Audit Logs', icon: ShieldCheck },
    { id: 'exports', label: 'Exports (CSV/PDF)', icon: FileSpreadsheet },
  ];

  const currentNav = adminNavItems.find((item) => item.id === activeTab) || adminNavItems[0];
  const CurrentIcon = currentNav.icon;

  return (
    <div className="min-h-screen bg-[#18090E] text-[#EDE5DB] flex flex-col selection:bg-[#C8A251] selection:text-[#16070B]">
      {/* Top Navigation Bar with Dropdown Menu */}
      <header className="sticky top-0 z-40 bg-[#1C0B12]/95 backdrop-blur-md shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Admin Console Branding */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[2px] bg-[#2C101C] flex items-center justify-center text-[#C8A251] shadow-inner">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] sm:text-xs tracking-[0.25em] uppercase text-[#C8A251] font-medium font-serif">
                  Super Admin Console
                </span>
                <h1 className="text-base sm:text-lg font-serif font-medium text-[#EDE5DB] tracking-wide">
                  Small Steps Gala
                </h1>
              </div>
            </div>

            {/* Right: Dropdown Menu Icon Alone */}
            <div className="flex items-center gap-3" ref={menuDropdownRef}>
              <div className="relative">
                <button
                  onClick={() => setMenuDropdownOpen(!menuDropdownOpen)}
                  className={`p-2.5 rounded-[2px] transition-all cursor-pointer flex items-center justify-center ${
                    menuDropdownOpen
                      ? 'bg-[#C8A251] text-[#16070B]'
                      : 'text-[#C8A251] hover:text-[#EDE5DB] hover:bg-[#2C101C]'
                  }`}
                  id="admin-top-nav-dropdown-btn"
                  aria-label="Admin Navigation Menu"
                  aria-expanded={menuDropdownOpen}
                >
                  {menuDropdownOpen ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Menu className="w-6 h-6" />
                  )}
                </button>

                {/* Dropdown Menu Overlay */}
                {menuDropdownOpen && (
                  <div
                    className="absolute right-0 mt-3 w-72 sm:w-80 bg-[#200C14] border border-[#C8A251]/40 rounded-[2px] shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                    role="menu"
                  >
                    {/* Header */}
                    <div className="px-5 py-3 bg-[#16080E] border-b border-[#3B1522] flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.25em] text-[#C8A251] font-serif font-semibold">
                        Admin Navigation
                      </span>
                      <span className="text-[10px] text-[#A89C8F] font-serif uppercase">
                        {adminNavItems.length} Modules
                      </span>
                    </div>

                    <div className="p-2 space-y-1 max-h-[70vh] overflow-y-auto font-serif">
                      {adminNavItems.map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id as any);
                              setMenuDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                              isActive
                                ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                                : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                            }`}
                            role="menuitem"
                          >
                            <div className="flex items-center gap-3">
                              <ItemIcon className={`w-4 h-4 ${isActive ? 'text-[#16070B]' : 'text-[#C8A251]'}`} />
                              <span>{item.label}</span>
                            </div>
                            {isActive && <Check className="w-4 h-4 text-[#16070B]" />}
                          </button>
                        );
                      })}

                      {/* Divider */}
                      <div className="my-2 border-t border-[#3B1522]"></div>

                      {/* Sign Out */}
                      <button
                        onClick={() => {
                          setMenuDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] text-red-300 hover:bg-red-950/60 hover:text-red-200 transition-all cursor-pointer font-medium"
                        role="menuitem"
                      >
                        <div className="flex items-center gap-3">
                          <LogOut className="w-4 h-4 text-red-400" />
                          <span>Sign Out</span>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-8 md:p-10 overflow-y-auto max-w-7xl mx-auto w-full">
        {loading ? (
          <div className="min-h-[50vh] flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-[#D4AF37] animate-spin" />
          </div>
        ) : (
          <>
            {/* VIEW 1: OVERVIEW */}
            {activeTab === 'overview' && stats && (
              <div className="space-y-8 animate-in fade-in-50 duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#FAF6F0]">
                      Small Steps Gala Overview
                    </h2>
                    <p className="text-xs text-[#A89F91]">
                      Live performance metrics for {event.title}
                    </p>
                  </div>
                  <button
                    onClick={loadData}
                    className="flex items-center gap-2 px-3 py-2 bg-[#1A040A] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold rounded-sm hover:bg-[#2A0812] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Telemetry</span>
                  </button>
                </div>

                {/* Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#1A040A] border border-[#D4AF37]/30 p-5 rounded-sm">
                    <span className="text-[10px] uppercase tracking-widest text-[#A89F91] block mb-1">
                      Total Revenue (NGN)
                    </span>
                    <div className="text-2xl sm:text-3xl font-serif font-bold text-[#FAF6F0]">
                      ₦{stats.totalRevenue.toLocaleString()}
                    </div>
                  </div>

                  <div className="bg-[#1A040A] border border-[#D4AF37]/30 p-5 rounded-sm">
                    <span className="text-[10px] uppercase tracking-widest text-[#A89F91] block mb-1">
                      Tickets Sold / Remaining
                    </span>
                    <div className="text-2xl sm:text-3xl font-serif font-bold text-[#FAF6F0]">
                      {stats.totalTicketsSold}{' '}
                      <span className="text-xs text-[#A89F91] font-normal">/ {stats.totalTicketsRemaining} left</span>
                    </div>
                  </div>

                  <div className="bg-[#1A040A] border border-[#D4AF37]/30 p-5 rounded-sm">
                    <span className="text-[10px] uppercase tracking-widest text-[#A89F91] block mb-1">
                      Total Orders
                    </span>
                    <div className="text-2xl sm:text-3xl font-serif font-bold text-[#FAF6F0]">
                      {stats.totalOrders}
                    </div>
                  </div>

                  <div className="bg-[#1A040A] border border-[#D4AF37]/30 p-5 rounded-sm">
                    <span className="text-[10px] uppercase tracking-widest text-[#A89F91] block mb-1">
                      Check-In Status
                    </span>
                    <div className="text-2xl sm:text-3xl font-serif font-bold text-[#FAF6F0]">
                      {stats.totalCheckedIn}{' '}
                      <span className="text-xs text-emerald-400 font-normal">({stats.checkInPercentage}%)</span>
                    </div>
                  </div>
                </div>

                {/* Category Mix */}
                <div className="bg-[#1A040A] border border-[#D4AF37]/25 p-6 rounded-sm">
                  <h3 className="text-base font-serif font-bold text-[#FAF6F0] mb-4">
                    Ticket Sales Mix
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {stats.revenueByTicketType.map((tt) => (
                      <div key={tt.ticketTypeName} className="p-4 bg-[#12090B] border border-[#D4AF37]/20 rounded-sm">
                        <div className="flex justify-between text-xs text-[#A89F91] mb-1">
                          <span className="font-bold text-[#FAF6F0]">{tt.ticketTypeName}</span>
                          <span>{tt.soldCount} of {tt.inventory}</span>
                        </div>
                        <div className="text-lg font-serif font-bold text-[#D4AF37]">
                          ₦{tt.revenue.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders Preview */}
                <div className="bg-[#1A040A] border border-[#D4AF37]/25 p-6 rounded-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-serif font-bold text-[#FAF6F0]">
                      Recent Checkouts
                    </h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs text-[#D4AF37] hover:underline"
                    >
                      View All Orders →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF37]/20 text-[#A89F91] uppercase tracking-wider">
                        <tr>
                          <th className="py-2.5">Order ID</th>
                          <th className="py-2.5">Buyer</th>
                          <th className="py-2.5">Amount</th>
                          <th className="py-2.5">Tickets</th>
                          <th className="py-2.5">Status</th>
                          <th className="py-2.5">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/10">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id} className="hover:bg-[#20050D]">
                            <td className="py-3 font-mono text-[#D4AF37]">{o.orderNumber}</td>
                            <td className="py-3">{o.buyerName}</td>
                            <td className="py-3 font-bold">₦{o.totalAmount.toLocaleString()}</td>
                            <td className="py-3">{o.items.map((i) => `${i.quantity}x ${i.ticketTypeName}`).join(', ')}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded-xs text-[10px] uppercase font-bold ${
                                o.status === 'paid' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                              }`}>
                                {o.status}
                              </span>
                            </td>
                            <td className="py-3 text-[#A89F91]">{new Date(o.createdAt).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 2: ORDERS MANAGEMENT */}
            {activeTab === 'orders' && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                      Orders & Transactions
                    </h2>
                    <p className="text-xs text-[#A89F91]">
                      Real Flutterwave checkout transactions and status logs.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="bg-[#12090B] border border-[#D4AF37]/40 px-3 py-2 rounded-sm text-xs text-[#FAF6F0] focus:outline-none"
                    >
                      <option value="all">All Statuses</option>
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                      <option value="expired">Expired</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                </div>

                <div className="bg-[#1A040A] border border-[#D4AF37]/25 rounded-sm p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF37]/20 text-[#A89F91] uppercase tracking-wider">
                        <tr>
                          <th className="py-3">Order Number</th>
                          <th className="py-3">Buyer Contact</th>
                          <th className="py-3">Items</th>
                          <th className="py-3">Amount</th>
                          <th className="py-3">Status</th>
                          <th className="py-3">Payment Reference</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/10">
                        {filteredOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-[#20050D]">
                            <td className="py-3 font-mono font-bold text-[#D4AF37]">{o.orderNumber}</td>
                            <td className="py-3">
                              <div className="font-medium text-[#FAF6F0]">{o.buyerName}</div>
                              <div className="text-[#A89F91] text-[11px]">{o.buyerEmail} • {o.buyerPhone}</div>
                            </td>
                            <td className="py-3">
                              {o.items.map((i) => `${i.quantity}x ${i.ticketTypeName}`).join(', ')}
                            </td>
                            <td className="py-3 font-bold text-[#FAF6F0]">₦{o.totalAmount.toLocaleString()}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded-xs text-[10px] uppercase font-bold ${
                                o.status === 'paid' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                              }`}>
                                {o.status}
                              </span>
                            </td>
                            <td className="py-3 font-mono text-[10px] text-[#A89F91]">{o.paymentReference}</td>
                            <td className="py-3 text-right">
                              {o.status === 'paid' && (
                                <button
                                  onClick={() => handleResend(o.id)}
                                  className="px-2.5 py-1 bg-[#2A0812] border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#12090B] rounded-xs text-[10px] font-bold uppercase transition-colors"
                                >
                                  Resend Pass
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 3: TICKETS */}
            {activeTab === 'tickets' && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                      Issued Gala Tickets ({tickets.length})
                    </h2>
                    <p className="text-xs text-[#A89F91]">
                      Individual non-sequential QR admission passes.
                    </p>
                  </div>
                </div>

                <div className="bg-[#1A040A] border border-[#D4AF37]/25 rounded-sm p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF37]/20 text-[#A89F91] uppercase tracking-wider">
                        <tr>
                          <th className="py-3">Ticket Code</th>
                          <th className="py-3">Guest Name</th>
                          <th className="py-3">Category</th>
                          <th className="py-3">Order Number</th>
                          <th className="py-3">Status</th>
                          <th className="py-3">Checked In At</th>
                          <th className="py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/10">
                        {tickets.map((t) => (
                          <tr key={t.id} className="hover:bg-[#20050D]">
                            <td className="py-3 font-mono font-bold text-[#E5C158]">{t.ticketCode}</td>
                            <td className="py-3 font-medium text-[#FAF6F0]">{t.attendeeTitle} {t.attendeeName}</td>
                            <td className="py-3 font-bold text-[#D4AF37]">{t.ticketTypeName}</td>
                            <td className="py-3 font-mono text-[#A89F91]">{t.orderNumber}</td>
                            <td className="py-3">
                              <span className={`px-2 py-0.5 rounded-xs text-[10px] uppercase font-bold ${
                                t.status === 'checked_in' ? 'bg-red-950 text-red-300 border border-red-500/40' : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              }`}>
                                {t.status === 'checked_in' ? 'Checked In' : 'Valid'}
                              </span>
                            </td>
                            <td className="py-3 text-[#A89F91]">
                              {t.checkedInAt ? new Date(t.checkedInAt).toLocaleTimeString() : '—'}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                onClick={() => handleResend(t.orderId)}
                                className="text-[#D4AF37] hover:underline text-xs"
                              >
                                Resend
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 4: ATTENDEES */}
            {activeTab === 'attendees' && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                      Attendee Registry ({attendees.length})
                    </h2>
                    <p className="text-xs text-[#A89F91]">
                      Guest manifest with title formatting for event badges.
                    </p>
                  </div>
                </div>

                <div className="bg-[#1A040A] border border-[#D4AF37]/25 rounded-sm p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF37]/20 text-[#A89F91] uppercase tracking-wider">
                        <tr>
                          <th className="py-3">Title</th>
                          <th className="py-3">Full Name</th>
                          <th className="py-3">Gender</th>
                          <th className="py-3">Pass Tier</th>
                          <th className="py-3">Ticket Code</th>
                          <th className="py-3 text-right">Edit Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/10">
                        {attendees.map((att) => (
                          <tr key={att.ticketId} className="hover:bg-[#20050D]">
                            <td className="py-3 font-semibold text-[#D4AF37]">{att.attendeeTitle}</td>
                            <td className="py-3 font-serif font-bold text-[#FAF6F0]">{att.attendeeName}</td>
                            <td className="py-3 capitalize text-[#A89F91]">{att.attendeeGender}</td>
                            <td className="py-3 font-medium">{att.ticketTypeName}</td>
                            <td className="py-3 font-mono text-[#E5C158]">{att.ticketCode}</td>
                            <td className="py-3 text-right">
                              <button
                                onClick={() => {
                                  setEditingAttendee(att);
                                  setEditName(att.attendeeName);
                                  setEditTitle(att.attendeeTitle);
                                }}
                                className="p-1.5 bg-[#2A0812] border border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#12090B] rounded-xs transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 5: CHECK-IN ADMIN VIEW */}
            {activeTab === 'checkin' && stats && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                      Live Attendance & Door Verification
                    </h2>
                    <p className="text-xs text-[#A89F91]">
                      Real-time gate check-ins and scan progression.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#1A040A] border border-[#D4AF37]/30 p-5 rounded-sm text-center">
                    <span className="text-[10px] uppercase text-[#A89F91] block mb-1">Total Expected</span>
                    <span className="text-3xl font-serif font-bold text-[#FAF6F0]">{stats.totalAttendees}</span>
                  </div>
                  <div className="bg-[#1A040A] border border-emerald-500/40 p-5 rounded-sm text-center">
                    <span className="text-[10px] uppercase text-emerald-400 block mb-1">Checked In</span>
                    <span className="text-3xl font-serif font-bold text-emerald-400">{stats.totalCheckedIn}</span>
                  </div>
                  <div className="bg-[#1A040A] border border-amber-500/40 p-5 rounded-sm text-center">
                    <span className="text-[10px] uppercase text-amber-400 block mb-1">Awaiting Arrival</span>
                    <span className="text-3xl font-serif font-bold text-[#FAF6F0]">
                      {stats.totalAttendees - stats.totalCheckedIn}
                    </span>
                  </div>
                </div>

                <div className="bg-[#1A040A] border border-[#D4AF37]/25 p-6 rounded-sm">
                  <h3 className="text-base font-serif font-bold text-[#FAF6F0] mb-4">
                    Recent Scan Logs
                  </h3>
                  <div className="space-y-3">
                    {stats.recentCheckIns.length === 0 ? (
                      <p className="text-xs text-[#A89F91]">No check-in events recorded yet.</p>
                    ) : (
                      stats.recentCheckIns.map((ci) => (
                        <div key={ci.id} className="p-3 bg-[#12090B] border border-[#D4AF37]/20 rounded-sm flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-[#FAF6F0]">{ci.attendeeName}</span>
                            <span className="text-[#A89F91] ml-2">({ci.ticketTypeName} • {ci.ticketCode})</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[#D4AF37]">{new Date(ci.scannedAt).toLocaleTimeString()}</span>
                            <span className="text-[10px] text-[#A89F91] block">By {ci.staffName}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 6: TICKET CATEGORIES (ENABLE/DISABLE & QUANTITIES) */}
            {activeTab === 'ticket_types' && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                    Ticket Tier Inventory & Availability
                  </h2>
                  <p className="text-xs text-[#A89F91]">
                    Adjust capacity and toggle sale availability for Early Bird, Regular, and VIP tiers.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {ticketTypes.map((tt) => (
                    <div key={tt.id} className="bg-[#1A040A] border border-[#D4AF37]/35 p-6 rounded-sm space-y-4">
                      <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
                        <h3 className="text-xl font-serif font-bold text-[#FAF6F0]">{tt.name}</h3>
                        <span className="font-serif font-bold text-[#D4AF37]">₦{tt.price.toLocaleString()}</span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#A89F91]">Sold:</span>
                          <span className="font-bold text-[#FAF6F0]">{tt.soldCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A89F91]">Available:</span>
                          <span className="font-bold text-emerald-400">{tt.availableInventory}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A89F91]">Total Cap:</span>
                          <span className="font-bold text-[#FAF6F0]">{tt.originalInventory}</span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#D4AF37]/20 space-y-3">
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider text-[#A89F91] mb-1">
                            Adjust Total Inventory
                          </label>
                          <input
                            type="number"
                            defaultValue={tt.originalInventory}
                            onBlur={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (val >= tt.soldCount) {
                                handleUpdateTicketType(tt.id, { originalInventory: val });
                              }
                            }}
                            className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3 py-2 text-xs text-[#FAF6F0] rounded-sm"
                          />
                        </div>

                        <button
                          onClick={() => handleUpdateTicketType(tt.id, { isEnabled: !tt.isEnabled })}
                          className={`w-full py-2 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors ${
                            tt.isEnabled
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50 hover:bg-red-950 hover:text-red-300'
                              : 'bg-red-950 text-red-300 border border-red-500/50 hover:bg-emerald-950 hover:text-emerald-300'
                          }`}
                        >
                          {tt.isEnabled ? 'Tier Enabled (Click to Disable)' : 'Tier Disabled (Click to Enable)'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 7: ANALYTICS */}
            {activeTab === 'analytics' && stats && (
              <AnalyticsView stats={stats} orders={orders} />
            )}

            {/* VIEW 8: EVENT SETTINGS */}
            {activeTab === 'event_settings' && (
              <div className="space-y-6 max-w-3xl animate-in fade-in-50 duration-300">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                    Event Configuration & Public Details
                  </h2>
                  <p className="text-xs text-[#A89F91]">
                    Changes automatically update public countdowns, tickets, and emails.
                  </p>
                </div>

                <form onSubmit={handleSaveEvent} className="bg-[#1A040A] border border-[#D4AF37]/35 p-6 sm:p-8 rounded-sm space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Event Title
                      </label>
                      <input
                        type="text"
                        value={eventForm.title || ''}
                        onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Event Theme
                      </label>
                      <input
                        type="text"
                        value={eventForm.theme || ''}
                        onChange={(e) => setEventForm({ ...eventForm, theme: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Event Date (YYYY-MM-DD)
                      </label>
                      <input
                        type="date"
                        value={eventForm.eventDate || ''}
                        onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Event Time
                      </label>
                      <input
                        type="text"
                        value={eventForm.eventTime || ''}
                        onChange={(e) => setEventForm({ ...eventForm, eventTime: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Dress Code
                      </label>
                      <input
                        type="text"
                        value={eventForm.dressCode || ''}
                        onChange={(e) => setEventForm({ ...eventForm, dressCode: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                        Timezone
                      </label>
                      <input
                        type="text"
                        value={eventForm.timezone || ''}
                        onChange={(e) => setEventForm({ ...eventForm, timezone: e.target.value })}
                        className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                      Venue Confidential Note
                    </label>
                    <input
                      type="text"
                      value={eventForm.venueNotes || ''}
                      onChange={(e) => setEventForm({ ...eventForm, venueNotes: e.target.value })}
                      className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#D4AF37] mb-1">
                      No-Refund Policy Notice
                    </label>
                    <input
                      type="text"
                      value={eventForm.noRefundNotice || ''}
                      onChange={(e) => setEventForm({ ...eventForm, noRefundNotice: e.target.value })}
                      className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3.5 py-2.5 text-xs text-[#FAF6F0] rounded-sm"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#D4AF37]/20 flex items-center justify-between">
                    {eventSaveStatus === 'saved' && (
                      <span className="text-emerald-400 text-xs font-semibold">
                        Settings saved and propagated across application.
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={eventSaveStatus === 'saving'}
                      className="ml-auto px-6 py-3 bg-[#D4AF37] hover:bg-[#E5C158] text-[#12090B] font-bold text-xs uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                    >
                      {eventSaveStatus === 'saving' ? 'Saving Changes...' : 'Save Event Settings'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'payment_settings' && <PaymentSettingsPanel />}

            {/* VIEW 9: AUDIT LOGS */}
            {activeTab === 'audit_logs' && (
              <div className="space-y-6 animate-in fade-in-50 duration-300">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                    System & Security Audit Logs
                  </h2>
                  <p className="text-xs text-[#A89F91]">
                    Immutable trace of administrative actions, check-ins, and financial state transitions.
                  </p>
                </div>

                <div className="bg-[#1A040A] border border-[#D4AF37]/25 rounded-sm p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#D4AF37]/20 text-[#A89F91] uppercase tracking-wider">
                        <tr>
                          <th className="py-3">Timestamp</th>
                          <th className="py-3">Actor</th>
                          <th className="py-3">Role</th>
                          <th className="py-3">Action</th>
                          <th className="py-3">Target</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D4AF37]/10">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#20050D]">
                            <td className="py-2.5 font-mono text-[#A89F91]">{new Date(log.createdAt).toLocaleString()}</td>
                            <td className="py-2.5 font-medium text-[#FAF6F0]">{log.actor}</td>
                            <td className="py-2.5 font-mono text-[10px] text-[#D4AF37] uppercase">{log.role}</td>
                            <td className="py-2.5 font-bold">{log.action}</td>
                            <td className="py-2.5 text-[#A89F91]">{log.targetType} {log.targetId ? `(${log.targetId.slice(0, 8)}...)` : ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 10: EXPORTS */}
            {activeTab === 'exports' && stats && (
              <div className="space-y-6 max-w-3xl animate-in fade-in-50 duration-300">
                <div>
                  <h2 className="text-2xl font-serif font-bold text-[#FAF6F0]">
                    Administrative Reports & Data Exports
                  </h2>
                  <p className="text-xs text-[#A89F91]">
                    Download real database datasets in CSV format or generate executive PDF summaries.
                  </p>
                </div>

                {/* PDF Summary Card */}
                <div className="bg-[#1A040A] border-2 border-[#D4AF37] p-6 rounded-sm flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#FAF6F0] flex items-center gap-2">
                      <FileText className="w-5 h-5 text-[#D4AF37]" />
                      <span>Executive Gala Summary Report (PDF)</span>
                    </h3>
                    <p className="text-xs text-[#D6CCC0] font-light mt-1">
                      Includes revenue overview, category utilization tables, and live attendance metrics.
                    </p>
                  </div>
                  <button
                    onClick={() => generateAdminReportPDF(stats, event)}
                    className="shrink-0 px-6 py-3 bg-[#D4AF37] text-[#12090B] font-bold text-xs uppercase tracking-widest rounded-sm hover:bg-[#E5C158] transition-colors cursor-pointer"
                  >
                    Generate PDF Report
                  </button>
                </div>

                {/* CSV Exports Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <a
                    href="/api/admin/export/orders"
                    download
                    className="p-5 bg-[#1A040A] border border-[#D4AF37]/30 hover:border-[#D4AF37] rounded-sm flex items-center justify-between transition-colors block"
                  >
                    <div>
                      <span className="font-serif font-bold text-sm text-[#FAF6F0] block">Orders Dataset</span>
                      <span className="text-[10px] text-[#A89F91]">CSV format • Buyer info & totals</span>
                    </div>
                    <FileSpreadsheet className="w-5 h-5 text-[#D4AF37]" />
                  </a>

                  <a
                    href="/api/admin/export/tickets"
                    download
                    className="p-5 bg-[#1A040A] border border-[#D4AF37]/30 hover:border-[#D4AF37] rounded-sm flex items-center justify-between transition-colors block"
                  >
                    <div>
                      <span className="font-serif font-bold text-sm text-[#FAF6F0] block">Tickets Manifest</span>
                      <span className="text-[10px] text-[#A89F91]">CSV format • Ticket codes & QR tokens</span>
                    </div>
                    <FileSpreadsheet className="w-5 h-5 text-[#D4AF37]" />
                  </a>

                  <a
                    href="/api/admin/export/attendees"
                    download
                    className="p-5 bg-[#1A040A] border border-[#D4AF37]/30 hover:border-[#D4AF37] rounded-sm flex items-center justify-between transition-colors block"
                  >
                    <div>
                      <span className="font-serif font-bold text-sm text-[#FAF6F0] block">Attendee Registry</span>
                      <span className="text-[10px] text-[#A89F91]">CSV format • Guest titles & tiers</span>
                    </div>
                    <FileSpreadsheet className="w-5 h-5 text-[#D4AF37]" />
                  </a>

                  <a
                    href="/api/admin/export/checkins"
                    download
                    className="p-5 bg-[#1A040A] border border-[#D4AF37]/30 hover:border-[#D4AF37] rounded-sm flex items-center justify-between transition-colors block"
                  >
                    <div>
                      <span className="font-serif font-bold text-sm text-[#FAF6F0] block">Check-In Logs</span>
                      <span className="text-[10px] text-[#A89F91]">CSV format • Scan timestamps & staff</span>
                    </div>
                    <FileSpreadsheet className="w-5 h-5 text-[#D4AF37]" />
                  </a>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Edit Attendee Modal */}
      {editingAttendee && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1A040A] border-2 border-[#D4AF37] p-6 rounded-sm max-w-md w-full space-y-4">
            <h3 className="text-lg font-serif font-bold text-[#FAF6F0]">
              Edit Attendee Information
            </h3>
            <form onSubmit={handleSaveAttendee} className="space-y-3">
              <div>
                <label className="block text-xs uppercase text-[#A89F91] mb-1">Title</label>
                <select
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3 py-2 text-xs text-[#FAF6F0] rounded-sm"
                >
                  <option value="Mr">Mr</option>
                  <option value="Mrs">Mrs</option>
                  <option value="Miss">Miss</option>
                  <option value="Dr">Dr</option>
                  <option value="Chief">Chief</option>
                  <option value="Hon">Hon</option>
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase text-[#A89F91] mb-1">Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#12090B] border border-[#D4AF37]/40 px-3 py-2 text-xs text-[#FAF6F0] rounded-sm"
                  required
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAttendee(null)}
                  className="px-4 py-2 bg-[#2A0812] text-xs uppercase rounded-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#D4AF37] text-[#12090B] font-bold text-xs uppercase rounded-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

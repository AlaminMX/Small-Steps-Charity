import React, { useState, useEffect } from 'react';
import { Search, AlertCircle, RefreshCw } from 'lucide-react';
import { EventDetails, Order, Ticket } from '../types';
import { api } from '../lib/api';
import { TicketPassCard } from './TicketPassCard';
import { EventCountdown } from './EventCountdown';

interface CustomerDashboardProps {
  event: EventDetails;
  initialQuery?: string;
  onNavigateHome: () => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  event,
  initialQuery = '',
  onNavigateHome
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      setErrorMessage('Please enter your email address or Order Number.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setSearched(true);

    try {
      const result = await api.lookupTickets(searchQuery.trim());
      setOrders(result.orders || []);
      setTickets(result.tickets || []);
      if (result.tickets.length === 0) {
        setErrorMessage('No verified ticket passes found matching that email or order ID.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to retrieve tickets. Please check your query.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleSearch();
    }
  }, [initialQuery]);

  return (
    <div className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto font-serif">
      {/* Dashboard Top Header */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.3em] text-[#C8A251] font-medium block mb-2">
          Guest & Patron Portal
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-normal text-[#EDE5DB] mb-4">
          My Gala Admission Passes
        </h1>
        <p className="text-base text-[#B8ACA0] font-light italic">
          Look up your reserved passes, download luxury PDF vouchers, save ticket images, or present your QR code for rapid check-in at the door.
        </p>
      </div>

      {/* Countdown Card */}
      <div className="bg-[#200C14] border border-[#3B1522] rounded-[2px] p-6 sm:p-8 mb-12 text-center max-w-3xl mx-auto shadow-md">
        <span className="text-xs uppercase tracking-[0.25em] text-[#C8A251] font-medium block mb-4">
          Event Commences In
        </span>
        <EventCountdown targetDate={event.eventDate} targetTime={event.eventTime} />
      </div>

      {/* Lookup Form */}
      <div className="max-w-2xl mx-auto mb-14">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#C8A251] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none stroke-[1.5]" />
            <input
              type="text"
              placeholder="Enter your email (e.g. patron@example.com) or Order ID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] pl-11 pr-4 py-3.5 text-sm text-[#EDE5DB] placeholder-[#73655D] focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3.5 bg-[#C8A251] hover:bg-[#D8B468] text-[#16070B] font-serif font-semibold text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <span>Find Passes</span>}
          </button>
        </form>

        {errorMessage && (
          <div className="mt-4 p-4 bg-red-950/60 border border-red-800/50 rounded-[2px] text-red-200 text-xs flex items-center gap-3 font-sans">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 stroke-[1.5]" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Tickets Display */}
      {searched && tickets.length > 0 && (
        <div className="space-y-10 animate-in fade-in duration-300">
          <div className="flex items-center justify-between border-b border-[#3B1522] pb-3">
            <h2 className="text-xl font-serif text-[#EDE5DB]">
              Verified Tickets ({tickets.length})
            </h2>
            <span className="text-xs text-[#C8A251]">
              {orders.length} {orders.length === 1 ? 'Order' : 'Orders'} Found
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tickets.map((ticket) => (
              <TicketPassCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
        </div>
      )}

      {/* Empty State if not searched yet */}
      {!searched && (
        <div className="text-center py-12 border border-[#3B1522] rounded-[2px] p-8 max-w-xl mx-auto bg-[#200C14]/40">
          <span className="text-2xl text-[#C8A251] block mb-2">◆</span>
          <h3 className="text-base font-serif text-[#EDE5DB] mb-1 font-medium">
            Looking for your admission passes?
          </h3>
          <p className="text-xs font-light text-[#A89C8F] italic">
            Enter the email address you used during ticket checkout above to retrieve your official QR passes.
          </p>
        </div>
      )}
    </div>
  );
};

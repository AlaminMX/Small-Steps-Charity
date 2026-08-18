import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, AlertTriangle, Mail } from 'lucide-react';
import { Order, Ticket } from '../types';
import { api } from '../lib/api';
import { TicketPassCard } from './TicketPassCard';

interface PaymentVerificationViewProps {
  orderId: string;
  onNavigateHome: () => void;
  onNavigateMyTickets: () => void;
}

export const PaymentVerificationView: React.FC<PaymentVerificationViewProps> = ({
  orderId,
  onNavigateHome,
  onNavigateMyTickets
}) => {
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function verifyAndLoad() {
      try {
        setLoading(true);
        // Call server-side verification
        const result = await api.verifyPayment(orderId);
        if (!isMounted) return;

        if (result.order && result.order.status === 'paid') {
          setOrder(result.order);
          setTickets(result.tickets || []);

          // Trigger festive celebratory confetti
          try {
            confetti({
              particleCount: 60,
              spread: 60,
              origin: { y: 0.6 },
              colors: ['#C8A251', '#EDE5DB', '#D8A748', '#3B1522']
            });
          } catch {}
        } else {
          setError(result.message || 'Payment could not be verified.');
        }
      } catch (err: any) {
        if (!isMounted) return;
        setError(err.message || 'Error communicating with payment verification.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    verifyAndLoad();

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center font-serif">
        <div className="w-12 h-12 border-2 border-[#3B1522] border-t-[#C8A251] rounded-full animate-spin mb-6" />
        <h2 className="text-2xl font-serif font-normal text-[#EDE5DB] mb-2">
          Verifying Payment with Flutterwave...
        </h2>
        <p className="text-xs text-[#A89C8F] max-w-md font-light italic">
          Please wait while our server validates your transaction and generates your official Gala QR passes.
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[70vh] max-w-xl mx-auto px-4 py-16 text-center font-serif">
        <div className="w-14 h-14 bg-[#2B0E14] border border-amber-600/50 rounded-full flex items-center justify-center text-amber-400 mx-auto mb-6">
          <AlertTriangle className="w-7 h-7 stroke-[1.5]" />
        </div>
        <h2 className="text-2xl font-serif font-normal text-[#EDE5DB] mb-3">
          Verification Pending or Unconfirmed
        </h2>
        <p className="text-xs text-[#C7BCAD] mb-8 bg-[#200C14] p-4 rounded-[2px] border border-[#3B1522] leading-relaxed">
          {error || 'Unable to confirm payment status at this time.'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto px-7 py-3 bg-[#D8A748] hover:bg-[#E5B658] text-[#14060A] font-serif font-semibold text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer shadow-sm"
          >
            Retry Verification
          </button>
          <button
            onClick={onNavigateHome}
            className="w-full sm:w-auto px-7 py-3 bg-[#200C14] hover:bg-[#2C101C] border border-[#3B1522] text-[#EDE5DB] text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer"
          >
            Return to Event
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto font-serif">
      {/* Top Success Banner */}
      <div className="text-center max-w-2xl mx-auto mb-14">
        <div className="w-14 h-14 bg-emerald-950/70 border border-emerald-500/60 rounded-full flex items-center justify-center text-emerald-400 mx-auto mb-5 shadow-md">
          <CheckCircle2 className="w-8 h-8 stroke-[1.5]" />
        </div>
        <span className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-[#C8A251] font-medium block mb-2">
          Transaction Verified
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-normal text-[#EDE5DB] mb-3">
          Payment Confirmed
        </h1>
        <p className="text-base text-[#B8ACA0] font-light italic">
          Your admission passes for <span className="text-[#EDE5DB] not-italic">Small Steps: The Burgundy Affair</span> have been officially generated.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 text-xs text-[#A89C8F] bg-[#200C14] px-4 py-2 rounded-[2px] border border-[#3B1522]">
          <Mail className="w-3.5 h-3.5 text-[#C8A251] stroke-[1.5]" />
          <span>Passes and venue details dispatched to <strong className="text-[#EDE5DB] font-normal">{order.buyerEmail}</strong></span>
        </div>
      </div>

      {/* Issued Tickets List */}
      <div className="mb-14">
        <div className="flex items-center justify-between border-b border-[#3B1522] pb-3 mb-8">
          <h2 className="text-xl font-serif text-[#EDE5DB]">
            Issued Digital Passes ({tickets.length})
          </h2>
          <span className="text-xs text-[#C8A251] font-mono">Order #{order.orderNumber}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {tickets.map((t) => (
            <TicketPassCard key={t.id} ticket={t} />
          ))}
        </div>
      </div>

      {/* Next Step Actions */}
      <div className="bg-[#200C14] border border-[#3B1522] p-6 sm:p-8 rounded-[2px] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
        <div>
          <h3 className="text-base sm:text-lg font-serif text-[#EDE5DB] mb-1 font-medium">
            Access Your Passes Anytime
          </h3>
          <p className="text-xs text-[#A89C8F] font-light italic">
            You can search or re-download passes and PDF vouchers at any time from the Guest Portal using your email.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
          <button
            onClick={onNavigateMyTickets}
            className="flex-1 sm:flex-initial px-6 py-3.5 bg-[#D8A748] hover:bg-[#E5B658] text-[#14060A] font-serif font-semibold text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer shadow-sm"
          >
            My Passes
          </button>
          <button
            onClick={onNavigateHome}
            className="flex-1 sm:flex-initial px-6 py-3.5 bg-[#18090E] hover:bg-[#2C101C] border border-[#3B1522] text-[#EDE5DB] text-xs uppercase tracking-widest rounded-[2px] transition-all cursor-pointer"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

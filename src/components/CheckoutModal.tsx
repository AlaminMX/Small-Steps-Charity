import React, { useState, useEffect } from 'react';
import { X, Clock, ShieldCheck, User, Mail, Phone, Lock, CreditCard, AlertCircle } from 'lucide-react';
import { AttendeeInput, Order, TicketType } from '../types';
import { api } from '../lib/api';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: { ticketTypeId: string; quantity: number }[];
  ticketTypes: TicketType[];
  onOrderCreated: (order: Order, paymentLink: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  selectedItems,
  ticketTypes,
  onOrderCreated
}) => {
  // Buyer Information
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');

  // Attendees List generated based on selected items
  const [attendees, setAttendees] = useState<AttendeeInput[]>([]);
  const [agreeNoRefund, setAgreeNoRefund] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Initialize or re-sync attendees array whenever selectedItems change
  useEffect(() => {
    const list: AttendeeInput[] = [];
    selectedItems.forEach((item) => {
      const tt = ticketTypes.find((t) => t.id === item.ticketTypeId);
      if (tt) {
        for (let i = 0; i < item.quantity; i++) {
          list.push({
            title: 'Mr',
            fullName: '',
            gender: 'male',
            ticketTypeId: tt.id,
            ticketTypeName: tt.name,
            ticketPrice: tt.price
          });
        }
      }
    });

    // If buyer name already filled, default first attendee name
    if (list.length > 0 && buyerName && !list[0].fullName) {
      list[0].fullName = buyerName;
    }

    setAttendees(list);
  }, [selectedItems, ticketTypes]);

  // Update buyer info
  const handleBuyerNameChange = (val: string) => {
    setBuyerName(val);
    if (attendees.length > 0 && (!attendees[0].fullName || attendees[0].fullName === buyerName)) {
      const updated = [...attendees];
      updated[0].fullName = val;
      setAttendees(updated);
    }
  };

  const handleAttendeeChange = (
    index: number,
    field: keyof AttendeeInput,
    value: any
  ) => {
    const updated = [...attendees];
    updated[index] = { ...updated[index], [field]: value };
    setAttendees(updated);
  };

  const totalAmount = selectedItems.reduce((sum, item) => {
    const tt = ticketTypes.find((t) => t.id === item.ticketTypeId);
    return sum + (tt ? tt.price * item.quantity : 0);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    // Validation
    if (!buyerName.trim()) {
      setErrorMessage('Please enter the primary buyer full name.');
      return;
    }
    if (!buyerEmail.trim() || !buyerEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!buyerPhone.trim()) {
      setErrorMessage('Please enter your contact telephone number.');
      return;
    }

    // Validate all attendees
    for (let i = 0; i < attendees.length; i++) {
      if (!attendees[i].fullName.trim()) {
        setErrorMessage(`Please enter the full name for Attendee #${i + 1} (${attendees[i].ticketTypeName}).`);
        return;
      }
    }

    if (!agreeNoRefund) {
      setErrorMessage('Please acknowledge and accept the strict No-Refund Policy.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { order, paymentLink } = await api.reserveCheckout({
        buyerName,
        buyerEmail,
        buyerPhone,
        items: selectedItems,
        attendees
      });

      onOrderCreated(order, paymentLink);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to initialize checkout. Please retry.');
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 font-serif">
      <div className="bg-[#1C0B12] border border-[#3B1522] rounded-[2px] max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[#3B1522] flex items-center justify-between bg-[#16080E]">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#C8A251] font-medium block mb-1">
              Gala Ticket Reservation
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-normal text-[#EDE5DB]">
              Guest Registration & Payment
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#A89C8F] hover:text-[#EDE5DB] rounded-[2px] hover:bg-[#2C101C] transition-colors cursor-pointer"
            aria-label="Close Checkout"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* 15-Minute Reservation Expiration Notice */}
        <div className="bg-[#200C14] px-6 py-3 border-b border-[#3B1522] flex items-center gap-2.5 text-xs text-[#C7BCAD]">
          <Clock className="w-4 h-4 text-[#C8A251] shrink-0 stroke-[1.5]" />
          <span>
            Selected seats are locked for <strong className="text-[#EDE5DB] font-normal">15 minutes</strong> upon submission to complete checkout.
          </span>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8 overflow-y-auto flex-1 text-[#EDE5DB]">
          {errorMessage && (
            <div className="p-4 bg-red-950/60 border border-red-800/50 rounded-[2px] text-red-200 text-xs flex items-center gap-3 font-sans">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 stroke-[1.5]" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Buyer Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#3B1522] pb-2.5">
              <User className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
              <h3 className="text-xs uppercase tracking-[0.25em] font-serif text-[#EDE5DB] font-medium">
                1. Primary Contact & Billing
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C8A251] font-medium mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chief Adebayo Adeleke"
                  value={buyerName}
                  onChange={(e) => handleBuyerNameChange(e.target.value)}
                  className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-4 py-3 text-sm text-[#EDE5DB] placeholder-[#73655D] focus:outline-none transition-colors"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C8A251] font-medium mb-1.5">
                  Email Address (Passes sent here) *
                </label>
                <input
                  type="email"
                  required
                  placeholder="patron@example.com"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-4 py-3 text-sm text-[#EDE5DB] placeholder-[#73655D] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#C8A251] font-medium mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+234 801 234 5678"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-4 py-3 text-sm text-[#EDE5DB] placeholder-[#73655D] focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Individual Attendee Details for Every Ticket */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#3B1522] pb-2.5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#C8A251] stroke-[1.5]" />
                <h3 className="text-xs uppercase tracking-[0.25em] font-serif text-[#EDE5DB] font-medium">
                  2. Guest Badging ({attendees.length} {attendees.length === 1 ? 'Guest' : 'Guests'})
                </h3>
              </div>
              <span className="text-[10px] text-[#A89C8F] font-light italic">
                Names printed on gala badges
              </span>
            </div>

            <div className="space-y-4">
              {attendees.map((att, idx) => (
                <div
                  key={idx}
                  className="p-4 sm:p-5 bg-[#200C14] border border-[#3B1522] rounded-[2px] space-y-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#C8A251] uppercase tracking-wider font-medium">
                      Guest #{idx + 1} • <span className="text-[#EDE5DB]">{att.ticketTypeName} (₦{att.ticketPrice.toLocaleString()})</span>
                    </span>
                    <span className="text-[10px] text-[#A89C8F] uppercase tracking-widest">
                      Individual Pass
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    {/* Title */}
                    <div className="sm:col-span-3">
                      <label className="block text-[9px] uppercase tracking-wider text-[#A89C8F] mb-1">
                        Title
                      </label>
                      <select
                        value={att.title}
                        onChange={(e) => handleAttendeeChange(idx, 'title', e.target.value)}
                        className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-3 py-2.5 text-xs text-[#EDE5DB] focus:outline-none transition-colors"
                      >
                        <option value="Mr">Mr</option>
                        <option value="Mrs">Mrs</option>
                        <option value="Miss">Miss</option>
                        <option value="Dr">Dr</option>
                        <option value="Chief">Chief</option>
                        <option value="Hon">Hon</option>
                      </select>
                    </div>

                    {/* Full Name */}
                    <div className="sm:col-span-6">
                      <label className="block text-[9px] uppercase tracking-wider text-[#A89C8F] mb-1">
                        Guest Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Guest Name for Official Pass"
                        value={att.fullName}
                        onChange={(e) => handleAttendeeChange(idx, 'fullName', e.target.value)}
                        className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-3 py-2.5 text-xs text-[#EDE5DB] placeholder-[#73655D] focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Gender */}
                    <div className="sm:col-span-3">
                      <label className="block text-[9px] uppercase tracking-wider text-[#A89C8F] mb-1">
                        Gender
                      </label>
                      <select
                        value={att.gender}
                        onChange={(e) => handleAttendeeChange(idx, 'gender', e.target.value)}
                        className="w-full bg-[#18090E] border border-[#3B1522] focus:border-[#C8A251] rounded-[2px] px-3 py-2.5 text-xs text-[#EDE5DB] focus:outline-none transition-colors"
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Prefer not to say</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Order Summary & Strict No Refund Acknowledgement */}
          <div className="p-5 bg-[#18090E] border border-[#3B1522] rounded-[2px] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#A89C8F]">Total Gala Admission</span>
              <span className="font-serif font-medium text-2xl text-[#EDE5DB]">
                ₦{totalAmount.toLocaleString()}
              </span>
            </div>

            <label className="flex items-start gap-3 cursor-pointer pt-3 border-t border-[#3B1522]">
              <input
                type="checkbox"
                required
                checked={agreeNoRefund}
                onChange={(e) => setAgreeNoRefund(e.target.checked)}
                className="mt-1 accent-[#C8A251] w-4 h-4 rounded-[2px] cursor-pointer"
              />
              <span className="text-xs text-[#B8ACA0] leading-relaxed font-light">
                I understand and agree to the <strong className="text-[#EDE5DB] font-normal">Strict No-Refund Policy</strong>. All ticket purchases are final, and 100% of proceeds are committed to charitable medical and hospital outreach projects.
              </span>
            </label>
          </div>

          {/* Modal Footer / Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-[#D8A748] hover:bg-[#E5B658] text-[#14060A] font-serif font-semibold text-xs uppercase tracking-[0.22em] rounded-[2px] flex items-center justify-center gap-3 transition-all cursor-pointer shadow-md disabled:opacity-50"
              id="checkout-pay-now-btn"
            >
              {isSubmitting ? (
                <span>Reserving Tickets & Connecting Flutterwave...</span>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 stroke-[1.5]" />
                  <span>Pay ₦{totalAmount.toLocaleString()} via Flutterwave</span>
                </>
              )}
            </button>
            <p className="text-[10px] text-center text-[#A89C8F] uppercase tracking-widest mt-3 flex items-center justify-center gap-1.5 font-sans">
              <Lock className="w-3 h-3 text-[#C8A251] stroke-[1.5]" />
              <span>256-Bit Encrypted Secure Checkout</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

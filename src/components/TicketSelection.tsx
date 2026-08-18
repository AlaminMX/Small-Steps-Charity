import React, { useState } from 'react';
import { Plus, Minus, ArrowRight } from 'lucide-react';
import { TicketType } from '../types';

interface TicketSelectionProps {
  ticketTypes: TicketType[];
  onProceedToCheckout: (selectedItems: { ticketTypeId: string; quantity: number }[]) => void;
}

export const TicketSelection: React.FC<TicketSelectionProps> = ({
  ticketTypes,
  onProceedToCheckout
}) => {
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const handleQuantityChange = (ticketTypeId: string, delta: number, maxAvailable: number) => {
    const current = quantities[ticketTypeId] || 0;
    const next = Math.max(0, Math.min(maxAvailable, current + delta));
    setQuantities({ ...quantities, [ticketTypeId]: next });
  };

  const totalTickets = (Object.values(quantities) as number[]).reduce((a: number, b: number) => a + b, 0);

  const totalAmount = ticketTypes.reduce((sum, tt) => {
    const qty = quantities[tt.id] || 0;
    return sum + qty * tt.price;
  }, 0);

  const handleCheckout = () => {
    const selected = (Object.entries(quantities) as [string, number][])
      .filter(([_, qty]) => qty > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));

    if (selected.length === 0) return;
    onProceedToCheckout(selected);
  };

  return (
    <section id="tickets-section" className="py-24 sm:py-32 bg-[#18090E] text-center px-4 sm:px-6 lg:px-8 border-t border-[#3B1522]">
      <div className="max-w-4xl mx-auto">
        {/* Section Header */}
        <div className="space-y-4 mb-14 sm:mb-18">
          <p className="text-xs sm:text-sm tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium">
            A D M I S S I O N
          </p>
          <h2 className="text-4xl sm:text-6xl md:text-7xl font-serif font-normal text-[#EDE5DB] tracking-tight">
            Secure your ticket
          </h2>
        </div>

        {/* Ticket Tier Cards Grid */}
        <div className="space-y-5 text-left max-w-2xl mx-auto mb-14">
          {ticketTypes.map((tt) => {
            const qty = quantities[tt.id] || 0;
            const isSoldOut = tt.availableInventory <= 0 || !tt.isEnabled;

            return (
              <div
                key={tt.id}
                className={`bg-[#220D16] border border-[#3B1522] hover:border-[#C8A251]/40 p-6 sm:p-8 rounded-[2px] transition-all relative ${
                  qty > 0 ? 'border-[#C8A251] bg-[#2A101C]' : ''
                } ${isSoldOut ? 'opacity-50' : ''}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Category Name & Price */}
                  <div>
                    <span className="block text-xs sm:text-sm tracking-[0.28em] text-[#C8A251] uppercase font-serif font-semibold mb-1.5">
                      {tt.name.toUpperCase()}
                    </span>
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl sm:text-4xl md:text-5xl font-serif text-[#EDE5DB] font-normal">
                        ₦{tt.price.toLocaleString()}
                      </span>
                      {isSoldOut ? (
                        <span className="text-sm text-red-400 font-serif italic">Sold out</span>
                      ) : (
                        <span className="text-sm sm:text-base text-[#A89C8F] font-serif italic">
                          ({tt.availableInventory} seats remaining)
                        </span>
                      )}
                    </div>
                    {tt.description && (
                      <p className="text-sm sm:text-base text-[#C7BCAD] font-serif mt-2.5 max-w-md font-light leading-relaxed">
                        {tt.description}
                      </p>
                    )}
                  </div>

                  {/* Quantity Stepper */}
                  {!isSoldOut && (
                    <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(tt.id, -1, tt.availableInventory)}
                        disabled={qty <= 0}
                        className="w-10 h-10 rounded-[2px] border border-[#3B1522] hover:border-[#C8A251] disabled:opacity-30 disabled:hover:border-[#3B1522] flex items-center justify-center text-[#EDE5DB] hover:text-[#C8A251] transition-colors cursor-pointer bg-[#18090E]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center text-lg sm:text-xl font-serif text-[#EDE5DB]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(tt.id, 1, tt.availableInventory)}
                        disabled={qty >= tt.availableInventory}
                        className="w-10 h-10 rounded-[2px] border border-[#3B1522] hover:border-[#C8A251] disabled:opacity-30 disabled:hover:border-[#3B1522] flex items-center justify-center text-[#EDE5DB] hover:text-[#C8A251] transition-colors cursor-pointer bg-[#18090E]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Perks Checklist */}
                {tt.perks && tt.perks.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-[#3B1522]/80">
                    <span className="block text-[11px] uppercase tracking-[0.25em] text-[#C8A251] font-serif font-medium mb-2.5">
                      Included Privileges
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-[#C7BCAD] font-serif">
                      {tt.perks.map((perk, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <span className="text-[#C8A251] text-xs">◆</span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Floating Order Summary and Checkout Trigger */}
        {totalTickets > 0 && (
          <div className="sticky bottom-6 max-w-xl mx-auto bg-[#200C14] border border-[#C8A251]/50 p-5 rounded-[2px] shadow-2xl flex items-center justify-between gap-4 animate-in slide-in-from-bottom-4 duration-300 z-30">
            <div>
              <span className="block text-xs uppercase tracking-wider text-[#A89C8F] font-serif">
                Total ({totalTickets} {totalTickets === 1 ? 'ticket' : 'tickets'})
              </span>
              <span className="text-2xl sm:text-3xl font-serif text-[#EDE5DB]">
                ₦{totalAmount.toLocaleString()}
              </span>
            </div>
            <button
              onClick={handleCheckout}
              id="proceed-checkout-btn"
              className="px-6 sm:px-8 py-3 bg-[#C8A251] hover:bg-[#D8B468] text-[#16070B] font-serif font-semibold text-xs sm:text-sm uppercase tracking-widest rounded-[2px] transition-all flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Continue to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

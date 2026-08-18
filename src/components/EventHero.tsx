import React from 'react';
import { EventDetails } from '../types';
import { EventCountdown } from './EventCountdown';

interface EventHeroProps {
  event: EventDetails;
  onReserveClick?: () => void;
  onBuyTickets?: () => void;
}

export const EventHero: React.FC<EventHeroProps> = ({ event, onReserveClick, onBuyTickets }) => {
  const handleClick = () => {
    if (onReserveClick) onReserveClick();
    else if (onBuyTickets) onBuyTickets();
    else {
      document.getElementById('tickets-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative bg-burgundy-hero flex flex-col items-center">
      {/* Main Poster Hero Container matching reference image exactly */}
      <section className="relative min-h-[92vh] w-full flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <div className="relative max-w-3xl mx-auto w-full flex flex-col items-center z-10">
          {/* Eyebrow */}
          <p className="text-[11px] sm:text-xs md:text-sm tracking-[0.35em] text-[#C8A251] uppercase font-serif mb-8 sm:mb-12 font-medium">
            SMALL STEPS CHARITY INITIATIVE
          </p>

          {/* Headings */}
          <div className="space-y-1 sm:space-y-2 mb-3 sm:mb-4">
            <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-[68px] font-serif font-normal text-[#EDE5DB] tracking-normal lowercase leading-tight">
              small steps:
            </h1>
            <h2 className="text-4xl sm:text-6xl md:text-7xl lg:text-[80px] font-serif italic font-normal text-[#D8A748] tracking-normal leading-[1.1]">
              The burgundy affair
            </h2>
          </div>

          {/* Subtitle */}
          <p className="text-lg sm:text-2xl md:text-[28px] font-serif italic text-[#C7BCAD] font-light mt-2 sm:mt-4 mb-8 sm:mb-12">
            Beyond the Red Carpet
          </p>

          {/* Divider: horizontal line - small solid square - horizontal line */}
          <div className="flex items-center justify-center gap-4 w-full max-w-xs mb-10 sm:mb-14">
            <div className="h-[1px] w-20 sm:w-28 bg-[#C8A251]/40" />
            <div className="w-2 h-2 bg-[#C8A251] shrink-0" />
            <div className="h-[1px] w-20 sm:w-28 bg-[#C8A251]/40" />
          </div>

          {/* Event Schedule List */}
          <div className="space-y-6 sm:space-y-8 mb-8 sm:mb-10 text-center">
            <div>
              <span className="block text-[11px] sm:text-xs tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium mb-1">
                DATE
              </span>
              <p className="text-lg sm:text-xl md:text-2xl font-serif text-[#EDE5DB] font-normal">
                {event.eventDate || '28th November, 2026'}
              </p>
            </div>

            <div>
              <span className="block text-[11px] sm:text-xs tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium mb-1">
                TIME
              </span>
              <p className="text-lg sm:text-xl md:text-2xl font-serif text-[#EDE5DB] font-normal">
                {event.eventTime || '4:00 PM'}
              </p>
            </div>

            <div>
              <span className="block text-[11px] sm:text-xs tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium mb-1">
                DRESS CODE
              </span>
              <p className="text-lg sm:text-xl md:text-2xl font-serif text-[#EDE5DB] font-normal">
                {event.dressCode || 'Black tie'}
              </p>
            </div>
          </div>

          {/* Venue Note */}
          <p className="text-xs sm:text-sm md:text-base font-serif text-[#A89C8F] font-light max-w-md mx-auto mb-9 sm:mb-11 leading-relaxed">
            Venue details will be sent to your email after purchase.
          </p>

          {/* Primary CTA Button */}
          <button
            onClick={handleClick}
            id="hero-reserve-btn"
            className="px-10 sm:px-14 py-3.5 sm:py-4 bg-[#D8A748] hover:bg-[#E5B658] text-[#14060A] font-serif font-semibold text-xs sm:text-sm tracking-[0.22em] uppercase transition-all duration-200 cursor-pointer shadow-md active:scale-[0.99] rounded-[2px]"
          >
            RESERVE YOUR SEAT
          </button>
        </div>
      </section>

      {/* Subtle Live Countdown Ribbon below the poster hero */}
      <div className="w-full border-t border-[#3B1522]/80 bg-[#16070D]/90 py-8 px-4 text-center">
        <div className="max-w-xl mx-auto">
          <span className="block text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#C8A251] font-serif mb-4 font-medium">
            Countdown to The Gala
          </span>
          <EventCountdown targetDate={event.eventDate} targetTime={event.eventTime} />
        </div>
      </div>
    </div>
  );
};

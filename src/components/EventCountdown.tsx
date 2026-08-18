import React, { useEffect, useState } from 'react';

interface EventCountdownProps {
  targetDate: string; // ISO date string e.g. "2026-11-28"
  targetTime?: string; // e.g. "4:00 PM"
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export const EventCountdown: React.FC<EventCountdownProps> = ({ targetDate, targetTime = '4:00 PM' }) => {
  const calculateTimeLeft = (): TimeLeft => {
    try {
      const dateParts = targetDate.split('-');
      const year = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const day = parseInt(dateParts[2], 10);

      const target = new Date(year, month, day, 16, 0, 0); // 16:00 (4 PM)
      const now = new Date();
      const difference = target.getTime() - now.getTime();

      if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
      }

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
        isPast: false
      };
    } catch {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
    }
  };

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate, targetTime]);

  if (timeLeft.isPast) {
    return (
      <div className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#250F18] border border-[#C8A251]/40 rounded-[2px]">
        <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-pulse"></span>
        <span className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#C8A251] font-serif font-semibold">
          Gala In Progress / Commenced
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-nowrap items-center justify-center gap-2 sm:gap-4 md:gap-5 py-2 max-w-full overflow-x-hidden">
      {/* Days */}
      <div className="flex flex-col items-center justify-center w-[68px] sm:w-20 md:w-24 p-2 sm:p-3 rounded-[2px] bg-[#220D16] border border-[#3B1522] shadow-sm shrink-0">
        <span className="text-xl sm:text-3xl md:text-4xl font-serif text-[#EDE5DB] tracking-tight font-normal leading-none">
          {String(timeLeft.days).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#C8A251] mt-1 sm:mt-1.5 font-serif font-medium whitespace-nowrap">
          Days
        </span>
      </div>

      <div className="text-base sm:text-xl font-serif text-[#C8A251]/40 -mt-2 shrink-0">:</div>

      {/* Hours */}
      <div className="flex flex-col items-center justify-center w-[68px] sm:w-20 md:w-24 p-2 sm:p-3 rounded-[2px] bg-[#220D16] border border-[#3B1522] shadow-sm shrink-0">
        <span className="text-xl sm:text-3xl md:text-4xl font-serif text-[#EDE5DB] tracking-tight font-normal leading-none">
          {String(timeLeft.hours).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#C8A251] mt-1 sm:mt-1.5 font-serif font-medium whitespace-nowrap">
          Hours
        </span>
      </div>

      <div className="text-base sm:text-xl font-serif text-[#C8A251]/40 -mt-2 shrink-0">:</div>

      {/* Minutes */}
      <div className="flex flex-col items-center justify-center w-[68px] sm:w-20 md:w-24 p-2 sm:p-3 rounded-[2px] bg-[#220D16] border border-[#3B1522] shadow-sm shrink-0">
        <span className="text-xl sm:text-3xl md:text-4xl font-serif text-[#EDE5DB] tracking-tight font-normal leading-none">
          {String(timeLeft.minutes).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#C8A251] mt-1 sm:mt-1.5 font-serif font-medium whitespace-nowrap">
          Mins
        </span>
      </div>

      <div className="text-base sm:text-xl font-serif text-[#C8A251]/40 -mt-2 shrink-0">:</div>

      {/* Seconds */}
      <div className="flex flex-col items-center justify-center w-[68px] sm:w-20 md:w-24 p-2 sm:p-3 rounded-[2px] bg-[#220D16] border border-[#3B1522] shadow-sm shrink-0">
        <span className="text-xl sm:text-3xl md:text-4xl font-serif text-[#D8B468] tracking-tight font-normal leading-none">
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
        <span className="text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#C8A251] mt-1 sm:mt-1.5 font-serif font-medium whitespace-nowrap">
          Secs
        </span>
      </div>
    </div>
  );
};

import React from 'react';

export const WhyItMatters: React.FC = () => {
  return (
    <section id="why-this-matters-section" className="py-24 sm:py-32 bg-[#1C0B12] border-t border-b border-[#3B1522] text-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Tracked Gold Eyebrow */}
        <p className="text-xs sm:text-sm tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium">
          W H Y &nbsp; T H I S &nbsp; M A T T E R S
        </p>

        {/* Core Impact Statement */}
        <p className="text-xl sm:text-2xl md:text-3xl lg:text-[34px] font-serif text-[#EDE5DB] leading-relaxed font-light tracking-wide max-w-3xl mx-auto">
          Funds raised through the event will support our charitable initiatives, including providing essential sanitary and personal hygiene supplies to secondary school students, helping them maintain their dignity, confidence, and well-being.
        </p>

        {/* Decorative divider */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <div className="w-12 h-[1px] bg-[#C8A251]/40" />
          <div className="w-2 h-2 bg-[#C8A251]/70 rotate-45" />
          <div className="w-12 h-[1px] bg-[#C8A251]/40" />
        </div>
      </div>
    </section>
  );
};

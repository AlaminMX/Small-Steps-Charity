import React from 'react';

export const PreviousOutreach: React.FC = () => {
  return (
    <section id="outreach-section" className="py-24 sm:py-32 bg-[#1C0B12] border-t border-[#3B1522] text-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Section Header */}
        <div className="space-y-4 mb-14 sm:mb-18">
          <p className="text-xs sm:text-sm tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium">
            T R A C K &nbsp; R E C O R D
          </p>
          <h2 className="text-4xl sm:text-6xl md:text-7xl font-serif font-normal text-[#EDE5DB] tracking-tight">
            Previous Milestones
          </h2>
          <p className="text-base sm:text-lg text-[#B8ACA0] font-serif italic max-w-2xl mx-auto font-light">
            Real action. Real lives touched. Discover how community support was converted into tangible medical aid and relief.
          </p>
        </div>

        {/* Impact Stories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 text-left">
          {/* Initiative 1: Hike for Healing */}
          <div className="bg-[#220D16] border border-[#3B1522] p-7 sm:p-9 rounded-[2px] space-y-4 flex flex-col justify-between shadow-md hover:border-[#C8A251]/40 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[#C8A251]">
                <span className="text-xs uppercase tracking-[0.25em] font-serif font-semibold">Initiative 01</span>
                <span className="text-xs font-serif italic text-[#C8A251]/70">Field Outreach</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-serif text-[#EDE5DB] font-medium">
                Hike for Healing
              </h3>
              <p className="text-sm sm:text-base text-[#C7BCAD] leading-relaxed font-serif font-light">
                Participants registered for a community hike to raise funds for hospital outreach projects. Proceeds were dedicated to purchasing essential medical supplies and personal hygiene care packs for pediatric wards.
              </p>
            </div>
            <p className="pt-4 border-t border-[#3B1522] text-sm font-serif italic text-[#C8A251]/90">
              "Every step taken could create a meaningful impact."
            </p>
          </div>

          {/* Initiative 2: Hospital Outreach to FMC */}
          <div className="bg-[#220D16] border border-[#3B1522] p-7 sm:p-9 rounded-[2px] space-y-4 flex flex-col justify-between shadow-md hover:border-[#C8A251]/40 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[#C8A251]">
                <span className="text-xs uppercase tracking-[0.25em] font-serif font-semibold">Initiative 02</span>
                <span className="text-xs font-serif italic text-[#C8A251]/70">Direct Hospital Relief</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-serif text-[#EDE5DB] font-medium">
                Hospital Outreach to FMC
              </h3>
              <p className="text-sm sm:text-base text-[#C7BCAD] leading-relaxed font-serif font-light">
                Direct financial assistance to patients facing acute hardship. Through generous donors, we paid hospital discharge bills for indigent patients and funded critical newborn and emergency care.
              </p>
            </div>
            <p className="pt-4 border-t border-[#3B1522] text-sm font-serif italic text-[#C8A251]/90">
              "Ensuring that those in need receive the healthcare they deserve."
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

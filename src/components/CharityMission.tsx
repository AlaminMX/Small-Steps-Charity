import React from 'react';

export const CharityMission: React.FC = () => {
  const missionPoints = [
    {
      num: '01',
      title: 'Compassion & Kindness',
      desc: 'To reach out with compassion and kindness to children and less-privileged individuals in underserved communities.'
    },
    {
      num: '02',
      title: 'Meaningful Impact',
      desc: 'Bringing hope through meaningful and impactful initiatives that create sustainable relief.'
    },
    {
      num: '03',
      title: 'Girl Child Advocacy',
      desc: 'To support, empower, and advocate for the girl child by promoting access to education, raising health awareness, offering mentorship, and standing against challenges that limit her potential.'
    },
    {
      num: '04',
      title: 'Humanitarian Projects',
      desc: 'To carry out heartfelt humanitarian and community service projects in schools, hospitals, orphanages, refugee camps, and rural areas, touching lives where help is needed most.'
    },
    {
      num: '05',
      title: 'Guided Annual Outreach',
      desc: 'To consistently create opportunities for outreach each year, guided by the needs of the people we serve and the resources available to make a real difference.'
    },
    {
      num: '06',
      title: 'Relief & Dignity',
      desc: 'To provide relief materials, educational support, and welfare assistance that uplift, empower, and restore dignity to vulnerable children and disadvantaged groups.'
    },
    {
      num: '07',
      title: 'Volunteerism & Unity',
      desc: 'To inspire a spirit of compassion, volunteerism, and unity, encouraging individuals and communities to come together in support of those in need.'
    },
    {
      num: '08',
      title: 'One Small Step at a Time',
      desc: 'To contribute meaningfully to the growth, well-being, and brighter future of underprivileged communities, one small step at a time.'
    }
  ];

  return (
    <section id="mission-section" className="py-24 sm:py-32 bg-[#18090E] border-t border-[#3B1522] text-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Section Header */}
        <div className="space-y-4 mb-14 sm:mb-18">
          <p className="text-xs sm:text-sm tracking-[0.35em] text-[#C8A251] uppercase font-serif font-medium">
            O U R &nbsp; G U I D I N G &nbsp; P R I N C I P L E S
          </p>
          <h2 className="text-4xl sm:text-6xl md:text-7xl font-serif font-normal text-[#EDE5DB] tracking-tight">
            Small Steps Charity Mission
          </h2>
          <p className="text-base sm:text-lg text-[#B8ACA0] font-serif italic max-w-2xl mx-auto font-light">
            Every step we take is anchored in dignity, transparency, and relentless dedication to underserved youth.
          </p>
        </div>

        {/* Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 text-left">
          {missionPoints.map((item) => (
            <div
              key={item.num}
              className="bg-[#220D16] border border-[#3B1522] p-6 sm:p-8 rounded-[2px] space-y-3 transition-colors hover:border-[#C8A251]/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-widest text-[#C8A251]/70">
                  {item.num}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#C8A251]/50" />
              </div>
              <h3 className="text-xl sm:text-2xl font-serif text-[#EDE5DB] font-medium">
                {item.title}
              </h3>
              <p className="text-sm sm:text-base text-[#C7BCAD] leading-relaxed font-serif font-light">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

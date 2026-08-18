import React, { useState, useRef, useEffect } from 'react';
import { Menu, X, Check } from 'lucide-react';
import { EventDetails } from '../types';

interface NavigationProps {
  event?: EventDetails;
  onNavigate?: (view: string) => void;
  onNavigateHome?: () => void;
  onNavigateMyTickets?: () => void;
  onOpenStaff?: () => void;
  onOpenAdmin?: () => void;
  onBuyTickets?: () => void;
  currentView?: string;
  onOpenAuth?: () => void;
  currentUser?: any;
}

export const Navigation: React.FC<NavigationProps> = ({
  onNavigate,
  onNavigateHome,
  onNavigateMyTickets,
  onOpenStaff,
  onOpenAdmin,
  onBuyTickets,
  currentView = 'home'
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen]);

  const handleSelectOption = (key: string, type: 'view' | 'section') => {
    setActiveSection(key);
    setDropdownOpen(false);

    if (type === 'view') {
      if (key === 'home') {
        if (onNavigateHome) onNavigateHome();
        else if (onNavigate) onNavigate('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (key === 'my_tickets') {
        if (onNavigateMyTickets) onNavigateMyTickets();
        else if (onNavigate) onNavigate('my_tickets');
      } else if (key === 'staff') {
        if (onOpenStaff) onOpenStaff();
        else if (onNavigate) onNavigate('staff');
      } else if (key === 'admin') {
        if (onOpenAdmin) onOpenAdmin();
        else if (onNavigate) onNavigate('admin');
      }
    } else if (type === 'section') {
      if (onNavigateHome) onNavigateHome();
      else if (onNavigate) onNavigate('home');

      if (key === 'tickets-section') {
        if (onBuyTickets) {
          onBuyTickets();
        } else {
          setTimeout(() => {
            document.getElementById('tickets-section')?.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }
      } else {
        setTimeout(() => {
          document.getElementById(key)?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    }
  };

  const isOptionActive = (key: string, type: 'view' | 'section') => {
    if (type === 'view') {
      if (key === 'my_tickets' && (currentView === 'my_tickets' || currentView === 'my-tickets')) return true;
      if (key === 'staff' && currentView === 'staff') return true;
      if (key === 'admin' && currentView === 'admin') return true;
      if (key === 'home' && currentView === 'home' && activeSection === 'home') return true;
    }
    if (type === 'section' && currentView === 'home' && activeSection === key) {
      return true;
    }
    return false;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1C0B12]/95 backdrop-blur-md transition-all shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo & Name */}
          <button
            onClick={() => handleSelectOption('home', 'view')}
            className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer"
            id="nav-brand-btn"
          >
            <div className="w-10 h-10 rounded-[2px] bg-[#250F18] flex items-center justify-center text-[#C8A251] font-serif text-lg font-bold transition-all shadow-inner">
              SS
            </div>
            <div>
              <span className="block text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#C8A251] font-medium font-serif">
                Small Steps Initiative
              </span>
              <span className="block text-base sm:text-lg font-serif text-[#EDE5DB] tracking-wide group-hover:text-[#C8A251] transition-colors lowercase">
                the burgundy affair
              </span>
            </div>
          </button>

          {/* Right Side: Drop Down Menu Icon Alone */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={`p-2.5 rounded-[2px] transition-all cursor-pointer flex items-center justify-center ${
                dropdownOpen
                  ? 'bg-[#C8A251] text-[#16070B]'
                  : 'text-[#C8A251] hover:text-[#EDE5DB] hover:bg-[#2C101C]'
              }`}
              id="top-nav-dropdown-btn"
              aria-label="Toggle navigation menu"
              aria-expanded={dropdownOpen}
            >
              {dropdownOpen ? (
                <X className="w-5 h-5 stroke-[1.5]" />
              ) : (
                <Menu className="w-5 h-5 stroke-[1.5]" />
              )}
            </button>

            {/* Subdued Luxury Drop Down Menu */}
            {dropdownOpen && (
              <div
                className="absolute right-0 mt-3 w-72 sm:w-80 bg-[#200C14] border border-[#C8A251]/40 rounded-[2px] shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
                role="menu"
                aria-orientation="vertical"
              >
                {/* Menu Header */}
                <div className="px-5 py-3 bg-[#16080E] border-b border-[#3B1522] flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.22em] text-[#C8A251] font-serif font-semibold">
                    Navigation Index
                  </span>
                  <span className="text-[10px] text-[#A89C8F] font-serif uppercase tracking-wider">
                    Gala 2026
                  </span>
                </div>

                <div className="p-2 space-y-1 font-serif">
                  {/* Public Event Sections */}
                  <button
                    onClick={() => handleSelectOption('home', 'view')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('home', 'view')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('home', 'view') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>◆</span>
                      <span>The Gala</span>
                    </span>
                    {isOptionActive('home', 'view') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  <button
                    onClick={() => handleSelectOption('why-this-matters-section', 'section')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('why-this-matters-section', 'section')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('why-this-matters-section', 'section') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>◆</span>
                      <span>Why This Matters</span>
                    </span>
                    {isOptionActive('why-this-matters-section', 'section') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  <button
                    onClick={() => handleSelectOption('tickets-section', 'section')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('tickets-section', 'section')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('tickets-section', 'section') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>◆</span>
                      <span>Admission (Passes)</span>
                    </span>
                    {isOptionActive('tickets-section', 'section') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  <button
                    onClick={() => handleSelectOption('mission-section', 'section')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('mission-section', 'section')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('mission-section', 'section') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>◆</span>
                      <span>Our Mission</span>
                    </span>
                    {isOptionActive('mission-section', 'section') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  {/* Divider */}
                  <div className="my-2 border-t border-[#3B1522]"></div>

                  <div className="px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#A89C8F] font-semibold">
                    Portals & Passes
                  </div>

                  {/* Customer Portal */}
                  <button
                    onClick={() => handleSelectOption('my_tickets', 'view')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('my_tickets', 'view')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('my_tickets', 'view') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>—</span>
                      <span>My Passes</span>
                    </span>
                    {isOptionActive('my_tickets', 'view') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  {/* Staff Portal */}
                  <button
                    onClick={() => handleSelectOption('staff', 'view')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('staff', 'view')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('staff', 'view') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>—</span>
                      <span>Staff Check-In Gate</span>
                    </span>
                    {isOptionActive('staff', 'view') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>

                  {/* Admin Portal */}
                  <button
                    onClick={() => handleSelectOption('admin', 'view')}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm tracking-wider uppercase rounded-[2px] transition-all cursor-pointer ${
                      isOptionActive('admin', 'view')
                        ? 'bg-[#C8A251] text-[#16070B] font-semibold shadow-sm'
                        : 'text-[#EDE5DB] hover:bg-[#2C101C] hover:text-[#C8A251]'
                    }`}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={`text-[9px] ${isOptionActive('admin', 'view') ? 'text-[#16070B]' : 'text-[#C8A251]'}`}>—</span>
                      <span>Super Admin Console</span>
                    </span>
                    {isOptionActive('admin', 'view') && <Check className="w-3.5 h-3.5 text-[#16070B] stroke-[2]" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

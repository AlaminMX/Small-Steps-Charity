import React, { useState, useEffect } from 'react';
import { api } from './lib/api';
import { EventDetails, Order, TicketType } from './types';
import { Navigation } from './components/Navigation';
import { EventHero } from './components/EventHero';
import { EventStory } from './components/EventStory';
import { WhyItMatters } from './components/WhyItMatters';
import { CharityMission } from './components/CharityMission';
import { PreviousOutreach } from './components/PreviousOutreach';
import { TicketSelection } from './components/TicketSelection';
import { CheckoutModal } from './components/CheckoutModal';
import { PaymentVerificationView } from './components/PaymentVerificationView';
import { CustomerDashboard } from './components/CustomerDashboard';
import { StaffCheckInPortal } from './components/staff/StaffCheckInPortal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginModal } from './components/LoginModal';
import { Heart, ShieldAlert, Sparkles, Mail, MapPin, Phone } from 'lucide-react';

export default function App() {
  // Navigation & View Router
  const [currentView, setCurrentView] = useState<'home' | 'my_tickets' | 'staff' | 'admin' | 'verify'>(
    'home'
  );

  // Authenticated State — restore from a previous session if the token is
  // still present, so a page refresh doesn't silently boot the admin/staff
  // back to the public site while their session is still valid server-side.
  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    try {
      const raw = localStorage.getItem('ss_auth_user');
      const token = localStorage.getItem('ss_auth_token');
      if (raw && token) return JSON.parse(raw);
    } catch {
      /* no-op */
    }
    return null;
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginInitialRole, setLoginInitialRole] = useState<'admin' | 'staff'>('admin');

  // Checkout State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedTicketItems, setSelectedTicketItems] = useState<
    { ticketTypeId: string; quantity: number }[]
  >([]);

  // Verification State
  const [verifyOrderId, setVerifyOrderId] = useState<string>('');

  // Domain Data
  const [eventDetails, setEventDetails] = useState<EventDetails>({
    id: 'evt-burgundy-2026',
    title: 'The Burgundy Affair',
    theme: 'Beyond the Red Carpet',
    tagline: 'An Evening of Distinction, Dignity, and Direct Humanitarian Impact',
    description:
      'The Burgundy Affair is our premier annual fundraising gala uniting leaders, philanthropists, and patrons to champion healthcare relief and sanitary dignity for vulnerable students across Nigeria.',
    eventDate: '2026-11-28',
    eventTime: '16:00',
    timezone: 'WAT (GMT+1)',
    dressCode: 'Black Tie / Evening Glamour',
    venueNotes: 'Venue details and arrival instructions will be sent privately via email to registered ticket holders.',
    noRefundNotice:
      'Strict No-Refund Policy: 100% of all ticket proceeds directly fund sanitary pad provisions for secondary schools and hospital medical bills for indigent patients.',
    organizerName: 'Small Steps Charity Initiative',
    organizerEmail: 'alaminmad88@gmail.com'
  });

  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    {
      id: 'tt-early-bird',
      name: 'Early Bird',
      price: 25000,
      originalInventory: 50,
      availableInventory: 50,
      soldCount: 0,
      isEnabled: true,
      description: 'Limited early-access individual seating with welcome champagne reception and gala program recognition.',
      perks: [
        'Full gala floor admission & banquet dinner',
        'Welcome champagne toast & refreshments',
        'Commemorative event badge & program guide',
        'Access to silent auction & musical performances'
      ]
    },
    {
      id: 'tt-regular',
      name: 'Regular',
      price: 30000,
      originalInventory: 150,
      availableInventory: 150,
      soldCount: 0,
      isEnabled: true,
      description: 'Standard individual admission with prime table seating and complete four-course dinner service.',
      perks: [
        'Standard floor table seating & plated 4-course banquet',
        'Welcome reception & cocktail hour access',
        'Individual verified digital QR admission badge',
        'Direct sponsorship of 10 student hygiene kits'
      ]
    },
    {
      id: 'tt-vip',
      name: 'VIP',
      price: 50000,
      originalInventory: 50,
      availableInventory: 50,
      soldCount: 0,
      isEnabled: true,
      description: 'Premier VIP experience with front-tier seating, sommelier wine pairing, and VIP lounge access.',
      perks: [
        'Front-tier reserved VIP table placement',
        'Premium champagne & vintage wine pairing',
        'Exclusive VIP Patron Lounge & photo studio access',
        'Direct sponsorship of 25 student hygiene kits & medical aid'
      ]
    }
  ]);

  // Read URL query parameters on initial mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');
    const orderIdParam = urlParams.get('orderId');

    if (orderIdParam) {
      setVerifyOrderId(orderIdParam);
      setCurrentView('verify');
    } else if (viewParam === 'my-tickets') {
      setCurrentView('my_tickets');
    } else if (viewParam === 'admin') {
      setCurrentView('admin');
    } else if (viewParam === 'staff') {
      setCurrentView('staff');
    }

    // Fetch live event data and inventory from server
    async function fetchEventData() {
      try {
        const data = await api.getEvent();
        if (data.event) setEventDetails(data.event);
        if (data.ticketTypes && data.ticketTypes.length > 0) {
          setTicketTypes(data.ticketTypes);
        }
      } catch (err) {
        console.warn('Using default event configuration:', err);
      }
    }

    fetchEventData();
  }, []);

  // Handle proceed to checkout
  const handleProceedToCheckout = (
    selectedItems: { ticketTypeId: string; quantity: number }[]
  ) => {
    setSelectedTicketItems(selectedItems);
    setIsCheckoutOpen(true);
  };

  // Handle Order Created / Redirect to Payment
  const handleOrderCreated = (order: Order, paymentLink: string) => {
    setIsCheckoutOpen(false);
    // In production or simulated environment: redirect to payment verification
    if (paymentLink && paymentLink.startsWith('http')) {
      window.location.href = paymentLink;
    } else {
      setVerifyOrderId(order.id);
      setCurrentView('verify');
    }
  };

  // Open Staff Portal
  const handleOpenStaff = () => {
    if (currentUser?.role === 'staff' || currentUser?.role === 'admin') {
      setCurrentView('staff');
    } else {
      setLoginInitialRole('staff');
      setIsLoginModalOpen(true);
    }
  };

  // Open Admin Portal
  const handleOpenAdmin = () => {
    if (currentUser?.role === 'admin') {
      setCurrentView('admin');
    } else {
      setLoginInitialRole('admin');
      setIsLoginModalOpen(true);
    }
  };

  const handleLoginSuccess = (user: any) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('ss_auth_user', JSON.stringify(user));
    } catch {
      /* no-op */
    }
    if (user.role === 'admin') {
      setCurrentView('admin');
    } else {
      setCurrentView('staff');
    }
  };

  const handleLogout = () => {
    api.logout().catch(() => {});
    try {
      localStorage.removeItem('ss_auth_user');
    } catch {
      /* no-op */
    }
    setCurrentUser(null);
    setCurrentView('home');
  };

  // Handle scroll to ticket section
  const handleScrollToTickets = () => {
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const el = document.getElementById('tickets-section');
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById('tickets-section');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#20040D] text-[#FAF6F0] flex flex-col selection:bg-[#E5B85C] selection:text-[#1A030A]">
      {/* Dynamic View Rendering */}
      {currentView === 'staff' ? (
        <StaffCheckInPortal
          onBackToHome={() => setCurrentView('home')}
          currentUser={currentUser}
        />
      ) : currentView === 'admin' && currentUser?.role === 'admin' ? (
        <AdminDashboard
          event={eventDetails}
          onLogout={handleLogout}
          onEventUpdated={(updated) => setEventDetails(updated)}
        />
      ) : (
        <>
          {/* Main Navigation Bar */}
          <Navigation
            event={eventDetails}
            onNavigateHome={() => setCurrentView('home')}
            onNavigateMyTickets={() => setCurrentView('my_tickets')}
            onOpenStaff={handleOpenStaff}
            onOpenAdmin={handleOpenAdmin}
            onBuyTickets={handleScrollToTickets}
            currentView={currentView}
          />

          {/* Verification View */}
          {currentView === 'verify' && (
            <main className="flex-1">
              <PaymentVerificationView
                orderId={verifyOrderId}
                onNavigateHome={() => setCurrentView('home')}
                onNavigateMyTickets={() => setCurrentView('my_tickets')}
              />
            </main>
          )}

          {/* Customer Dashboard ("My Tickets") View */}
          {currentView === 'my_tickets' && (
            <main className="flex-1">
              <CustomerDashboard
                event={eventDetails}
                onNavigateHome={() => setCurrentView('home')}
              />
            </main>
          )}

          {/* Public Home & Event Showcase View */}
          {currentView === 'home' && (
            <main className="flex-1">
              {/* 1. Hero with Countdown & Direct Admission CTA */}
              <EventHero
                event={eventDetails}
                onBuyTickets={handleScrollToTickets}
              />

              {/* 2. Event Story (Why "The Burgundy Affair") */}
              <EventStory />

              {/* 3. Why It Matters (School Sanitary Pad Outreach) */}
              <WhyItMatters />

              {/* 4. Charity Mission Pillars */}
              <CharityMission />

              {/* 5. Previous Outreach (Hike for Healing & FMC Outreach) */}
              <PreviousOutreach />

              {/* 6. Ticket Category Selection */}
              <TicketSelection
                ticketTypes={ticketTypes}
                onProceedToCheckout={handleProceedToCheckout}
              />
            </main>
          )}

          {/* Global Editorial Footer */}
          <footer className="bg-[#14070B] border-t border-[#3B1522] pt-16 pb-12 text-[#C7BCAD]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
                {/* Brand & Mission */}
                <div className="md:col-span-2 space-y-3">
                  <span className="text-xs sm:text-sm uppercase tracking-[0.28em] text-[#C8A251] font-medium block font-serif">
                    Small Steps Charity Initiative
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-serif font-medium text-[#EDE5DB]">
                    The Burgundy Affair
                  </h3>
                  <p className="text-sm text-[#B8ACA0] leading-relaxed font-serif font-light max-w-md">
                    Dedicated to transforming lives through grassroots healthcare interventions, hospital bill settlements, and sustainable school hygiene programs across Nigeria.
                  </p>
                </div>

                {/* Event Details */}
                <div className="space-y-3">
                  <span className="text-xs uppercase tracking-widest text-[#C8A251] font-medium block font-serif">
                    Gala Information
                  </span>
                  <div className="text-sm space-y-1.5 text-[#C7BCAD] font-serif font-light">
                    <p className="font-medium text-[#EDE5DB]">{eventDetails.eventDate} • {eventDetails.eventTime} {eventDetails.timezone}</p>
                    <p className="text-[#B8ACA0]">Dress Code: <span className="text-[#EDE5DB]">{eventDetails.dressCode}</span></p>
                    <p className="text-xs text-[#9E9486] italic">{eventDetails.venueNotes}</p>
                  </div>
                </div>

                {/* Organizer & Portals */}
                <div className="space-y-3">
                  <span className="text-xs uppercase tracking-widest text-[#C8A251] font-medium block font-serif">
                    Contact & Access
                  </span>
                  <div className="text-sm space-y-2 text-[#C7BCAD] font-serif">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#C8A251]" />
                      <a href={`mailto:${eventDetails.organizerEmail}`} className="hover:text-[#C8A251] transition-colors">
                        {eventDetails.organizerEmail}
                      </a>
                    </div>
                    <div className="pt-2 flex flex-col gap-2 text-xs uppercase tracking-wider font-medium">
                      <button
                        onClick={handleOpenStaff}
                        className="text-left text-[#A89C8F] hover:text-[#C8A251] transition-colors cursor-pointer"
                      >
                        Staff Check-In Gate →
                      </button>
                      <button
                        onClick={handleOpenAdmin}
                        className="text-left text-[#A89C8F] hover:text-[#C8A251] transition-colors cursor-pointer"
                      >
                        Super Admin Console →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* No-Refund Disclaimer Banner */}
              <div className="border-t border-[#3B1522] pt-6 pb-6 text-center text-sm text-[#A89C8F] font-serif font-light max-w-3xl mx-auto">
                <span className="text-[#C8A251] font-medium uppercase tracking-wider">Notice: </span>
                {eventDetails.noRefundNotice}
              </div>

              {/* Copyright */}
              <div className="border-t border-[#3B1522]/80 pt-5 flex flex-col sm:flex-row items-center justify-between text-xs text-[#8A7E72] gap-3 font-serif">
                <span>© 2026 Small Steps Charity Initiative. All rights reserved.</span>
                <span className="font-mono text-xs text-[#C8A251]/60">Built for The Burgundy Affair Gala</span>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        selectedItems={selectedTicketItems}
        ticketTypes={ticketTypes}
        onOrderCreated={handleOrderCreated}
      />

      {/* Login Modal for Admin/Staff */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        initialRole={loginInitialRole}
      />
    </div>
  );
}

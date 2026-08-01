import React, { useState, useEffect } from 'react';
import { Home, Wrench, Clock, User, Briefcase, Sparkles } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { ServiceCategories } from './components/ServiceCategories';
import { BookingPage } from './components/BookingPage';
import { AIDiagnosticModal } from './components/AIDiagnosticModal';
import { BookingModal } from './components/BookingModal';
import { UserProfileDrawer } from './components/UserProfileDrawer';
import { OTPAuthModal } from './components/OTPAuthModal';
import { Footer } from './components/Footer';
import { ProPartnerLanding } from './components/ProPartnerLanding';
import { ProDashboard } from './components/ProDashboard';

import { INITIAL_SERVICES, INITIAL_USER, INITIAL_BOOKINGS, MOCK_TECHNICIANS } from './data';
import { ServiceOffer, ServiceCategory, UserProfile, Booking, SavedAddress, ProProfile } from './types';
import {
  saveBookingToFirebase,
  subscribeToBookingsFromFirebase,
  saveProfileToFirebase,
  fetchProfileFromFirebase,
  seedInitialTechniciansInFirebase
} from './lib/firebase';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  
  // Pro 1-Week Persistent Session State
  const [proProfile, setProProfile] = useState<ProProfile | null>(() => {
    try {
      const saved = localStorage.getItem('provio_pro_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.expiresAt) {
          if (Date.now() > parsed.expiresAt) {
            localStorage.removeItem('provio_pro_profile');
            return null;
          }
          return parsed.profile;
        } else if (parsed.id) {
          // Upgrade legacy stored profile format to 1-week session
          const sessionObj = {
            profile: parsed,
            expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
          };
          localStorage.setItem('provio_pro_profile', JSON.stringify(sessionObj));
          return parsed;
        }
      }
    } catch (e) {
      return null;
    }
    return null;
  });

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setPathname(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSetProProfile = (profile: ProProfile) => {
    setProProfile(profile);
    try {
      const sessionObj = {
        profile,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 1 week duration
      };
      localStorage.setItem('provio_pro_profile', JSON.stringify(sessionObj));
    } catch (e) {
      console.warn('LocalStorage save pro error:', e);
    }
  };

  const [services, setServices] = useState<ServiceOffer[]>(INITIAL_SERVICES);
  
  // Customer 1-Week Persistent Session State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('provio_customer_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
          localStorage.removeItem('provio_customer_session');
          return false;
        }
        return Boolean(parsed.isAuthenticated);
      }
    } catch (e) {
      console.warn('Load customer session error:', e);
    }
    return false;
  });

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('provio_customer_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
          localStorage.removeItem('provio_customer_session');
          return INITIAL_USER;
        }
        if (parsed.user) return parsed.user;
      }
    } catch (e) {
      console.warn('Load customer profile error:', e);
    }
    return INITIAL_USER;
  });

  const [selectedAddress, setSelectedAddress] = useState<SavedAddress | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  // View state: 'home' | 'booking_page'
  const [currentView, setCurrentView] = useState<'home' | 'booking_page'>('home');
  const [pageService, setPageService] = useState<ServiceOffer | null>(null);
  const [pageSubCategory, setPageSubCategory] = useState<string>('');

  // Modals & Drawers
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceOffer | null>(null);
  const [initialIssueTitle, setInitialIssueTitle] = useState('');
  const [initialIssueDesc, setInitialIssueDesc] = useState('');
  const [initialPrice, setInitialPrice] = useState<number | undefined>(undefined);

  const [isAIDiagnosticOpen, setIsAIDiagnosticOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'bookings' | 'addresses' | 'payments'>('bookings');

  // Fetch services and subscribe to Real Production Firebase Firestore for bookings & profile
  useEffect(() => {
    // 1. Fetch catalog services
    fetch('/api/services')
      .then(r => r.ok ? r.json() : INITIAL_SERVICES)
      .then(data => setServices(data))
      .catch(err => console.warn('Services load fallback:', err));

    // Seed technicians in Firestore
    seedInitialTechniciansInFirebase(MOCK_TECHNICIANS);

    // 2. Fetch User Profile from Firestore if authenticated
    if (isAuthenticated && user.id) {
      fetchProfileFromFirebase(user.id).then((fbProfile) => {
        if (fbProfile) {
          const cleanAddresses = (fbProfile.addresses || []).filter(
            a => !a.street.includes('742 Evergreen') && !a.street.includes('500 Howard')
          );
          const cleanProfile = { ...fbProfile, addresses: cleanAddresses };
          setUser(cleanProfile);
          if (cleanAddresses.length > 0) {
            setSelectedAddress(cleanAddresses[0]);
          }
        }
      });
    }
  }, [isAuthenticated, user.id]);

  // Real-time Firebase Firestore Subscription for Bookings with strict isolation per customer account
  useEffect(() => {
    // If user is logged out, completely clear bookings for customer security
    if (!isAuthenticated) {
      setBookings([]);
      return;
    }

    const currentCleanPhone = (user.phone || '').replace(/\D/g, '');
    const currentUserId = user.id;

    const unsubscribe = subscribeToBookingsFromFirebase((fbBookings) => {
      // Filter out dummy template booking PRV-89421
      const userOnlyBookings = (fbBookings || []).filter(b => {
        if (b.id === 'PRV-89421') return false;

        const bookingCleanPhone = (b.customerPhone || '').replace(/\D/g, '');
        const matchesUserId = Boolean(currentUserId && b.userId && b.userId === currentUserId);
        const matchesPhone = Boolean(
          currentCleanPhone &&
          bookingCleanPhone &&
          currentCleanPhone.length >= 10 &&
          (currentCleanPhone.endsWith(bookingCleanPhone) || bookingCleanPhone.endsWith(currentCleanPhone))
        );

        return matchesUserId || matchesPhone;
      });

      setBookings(userOnlyBookings);
    });

    return () => {
      unsubscribe();
    };
  }, [isAuthenticated, user.id, user.phone]);

  const activeBookingCount = bookings.filter(b => b.status !== 'completed' && b.status !== 'cancelled').length;

  // Handlers
  const handleOpenBookingPage = (service: ServiceOffer, subTitle?: string) => {
    setPageService(service);
    setPageSubCategory(subTitle || '');
    setCurrentView('booking_page');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBookingModal = (service: ServiceOffer, issueTitle?: string, desc?: string, price?: number) => {
    setSelectedService(service);
    setInitialIssueTitle(issueTitle || '');
    setInitialIssueDesc(desc || '');
    setInitialPrice(price);
    setIsBookingModalOpen(true);
  };

  const handleStartBookingWithDiagnosis = (category: ServiceCategory, issueTitle: string, description: string, estimatedPrice: number) => {
    const matchingService = services.find(s => s.category === category) || services[0];
    handleOpenBookingPage(matchingService, issueTitle);
  };

  const handleHeroSearchSubmit = (query: string) => {
    const lower = query.toLowerCase();
    let matchedCat: ServiceCategory = 'electrical';
    if (lower.includes('water') || lower.includes('sink') || lower.includes('pipe') || lower.includes('leak') || lower.includes('plumb') || lower.includes('drain')) {
      matchedCat = 'plumbing';
    } else if (lower.includes('washer') || lower.includes('fridge') || lower.includes('ac') || lower.includes('oven') || lower.includes('appliance')) {
      matchedCat = 'appliance';
    }

    const matchingService = services.find(s => s.category === matchedCat) || services[0];
    handleOpenBookingPage(matchingService, query);
  };

  const handleBookingCreated = (newBooking: Booking) => {
    saveBookingToFirebase(newBooking);
    setBookings(prev => [newBooking, ...prev]);
  };

  const handleAddAddress = async (newAddrData: Omit<SavedAddress, 'id'>) => {
    const newAddr: SavedAddress = {
      id: 'addr-' + Date.now(),
      ...newAddrData
    };
    const updatedUser = {
      ...user,
      addresses: [...user.addresses, newAddr]
    };
    setUser(updatedUser);
    saveProfileToFirebase(updatedUser);

    try {
      await fetch('/api/profile/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAddrData)
      });
    } catch (e) {
      console.warn('Backend sync handleAddAddress:', e);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    const updatedAddresses = user.addresses.filter(a => a.id !== addressId);
    const updatedUser = {
      ...user,
      addresses: updatedAddresses
    };
    setUser(updatedUser);
    saveProfileToFirebase(updatedUser);
    if (selectedAddress?.id === addressId) {
      setSelectedAddress(updatedAddresses[0] || null);
    }
  };

  const handleLoginSuccess = (phone: string, name?: string) => {
    setIsAuthenticated(true);
    const cleanDigits = phone.replace(/\D/g, '');
    const userId = `usr_${cleanDigits || Date.now()}`;
    const formattedPhone = phone.includes('+91') ? phone : `+91 ${phone}`;

    const updatedUser: UserProfile = {
      ...user,
      id: userId,
      phone: formattedPhone,
      name: name && name.trim() && name.trim() !== 'Homeowner' ? name.trim() : 'Customer',
      email: `${userId}@provio.com`
    };

    setUser(updatedUser);
    saveProfileToFirebase(updatedUser);

    try {
      localStorage.setItem('provio_customer_session', JSON.stringify({
        isAuthenticated: true,
        user: updatedUser,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 1 week duration
      }));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUser(INITIAL_USER);
    setBookings([]);
    setIsProfileOpen(false);
    try {
      localStorage.removeItem('provio_customer_session');
    } catch (e) {
      console.warn('LocalStorage clear session error:', e);
    }
  };

  const handleOpenProfile = (tab: 'bookings' | 'addresses' | 'payments' = 'bookings') => {
    setProfileTab(tab);
    setIsProfileOpen(true);
  };

  const activeBookingsCount = bookings.filter(b => b.status !== 'completed' && b.status !== 'cancelled').length;

  // ROUTE 1: Pro Partner Dashboard URL (/pro-partner/dashboard)
  if (pathname.startsWith('/pro-partner/dashboard')) {
    const activePro: ProProfile = proProfile || {
      id: 'pro-default-78',
      name: 'Ramesh Verma',
      phone: '+91 9876543210',
      whatsapp: '+91 9876543210',
      flatHouseNo: 'Flat 402, Block B',
      streetAddress: 'Connaught Place, New Delhi',
      cityAddress: 'Delhi NCR',
      lat: 28.6139,
      lng: 77.2090,
      services: ['electrical', 'plumbing', 'appliance'],
      experienceYears: '5-8 Years',
      acceptedTerms: true,
      isOnboarded: true,
      isOnline: true,
      completedJobsCount: 14,
      skippedJobsCount: 2,
      currentActiveBookingId: null,
      createdAt: new Date().toISOString()
    };

    return (
      <ProDashboard
        proProfile={activePro}
        onLogout={() => {
          localStorage.removeItem('provio_pro_profile');
          setProProfile(null);
          navigate('/pro-partner');
        }}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  // ROUTE 2: Pro Partner Landing Page URL (/pro-partner)
  if (pathname.startsWith('/pro-partner')) {
    return (
      <ProPartnerLanding
        onNavigateToDashboard={(profile) => {
          handleSetProProfile(profile);
          navigate('/pro-partner/dashboard');
        }}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  // ROUTE 3: Customer Main Website (/)
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col selection:bg-orange-500 selection:text-white">

      {/* Top Navbar with Logo */}
      <Navbar
        user={user}
        selectedAddress={selectedAddress}
        isAuthenticated={isAuthenticated}
        onSelectAddress={setSelectedAddress}
        onOpenProfile={handleOpenProfile}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        activeBookingCount={activeBookingsCount}
        onGoHome={() => {
          setCurrentView('home');
          navigate('/');
        }}
        onNavigateToProPartner={() => navigate('/pro-partner')}
      />

      {/* Main Page Content */}
      <main className="flex-1 pb-20 sm:pb-0">

        {currentView === 'home' ? (
          <>
            {/* Hero Banner with Search */}
            <HeroBanner
              onSearchSubmit={handleHeroSearchSubmit}
              onOpenAIDiagnostic={() => setIsAIDiagnosticOpen(true)}
            />

            {/* Service Cards with Hover Animations and Redirect CTAs */}
            <ServiceCategories
              services={services}
              onSelectCategory={(cat) => {
                const s = services.find(serv => serv.category === cat);
                if (s) handleOpenBookingPage(s);
              }}
              onBookService={(service, subTitle) => handleOpenBookingPage(service, subTitle)}
            />
          </>
        ) : (
          /* Dedicated Booking Page as requested in user images */
          pageService && (
            <BookingPage
              service={pageService}
              userAddress={selectedAddress}
              user={user}
              isAuthenticated={isAuthenticated}
              initialSubCategoryTitle={pageSubCategory}
              onBack={() => {
                setCurrentView('home');
                navigate('/');
              }}
              onBookingConfirmed={handleBookingCreated}
              onOpenLoginModal={() => setIsLoginModalOpen(true)}
            />
          )
        )}

      </main>

      {/* Footer */}
      <Footer onNavigateToProPartner={() => navigate('/pro-partner')} />

      {/* Mobile App Bottom Floating Bar (iOS/Android Native Touch Navigation) */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2 px-3 flex items-center justify-around shadow-2xl">
        <button
          onClick={() => {
            setCurrentView('home');
            navigate('/');
          }}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            pathname === '/' && currentView === 'home' ? 'text-orange-500 font-bold' : 'text-slate-500 font-medium'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => setIsAIDiagnosticOpen(true)}
          className="flex flex-col items-center gap-0.5 cursor-pointer text-slate-500 font-medium hover:text-orange-500 transition-colors"
        >
          <Sparkles className="w-5 h-5 text-orange-500" />
          <span className="text-[10px]">AI Help</span>
        </button>

        <button
          onClick={() => {
            if (isAuthenticated) {
              setProfileTab('bookings');
              setIsProfileOpen(true);
            } else {
              setIsLoginModalOpen(true);
            }
          }}
          className="relative flex flex-col items-center gap-0.5 cursor-pointer text-slate-500 font-medium hover:text-orange-500 transition-colors"
        >
          <div className="relative">
            <Clock className="w-5 h-5" />
            {activeBookingCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-orange-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {activeBookingCount}
              </span>
            )}
          </div>
          <span className="text-[10px]">Bookings</span>
        </button>

        <button
          onClick={() => {
            if (isAuthenticated) {
              setIsProfileOpen(true);
            } else {
              setIsLoginModalOpen(true);
            }
          }}
          className="flex flex-col items-center gap-0.5 cursor-pointer text-slate-500 font-medium hover:text-orange-500 transition-colors"
        >
          <User className="w-5 h-5" />
          <span className="text-[10px]">Account</span>
        </button>

        <button
          onClick={() => navigate('/pro-partner')}
          className="flex flex-col items-center gap-0.5 cursor-pointer text-orange-600 font-bold hover:text-orange-700 transition-colors bg-orange-50 px-2 py-1 rounded-xl"
        >
          <Briefcase className="w-4 h-4" />
          <span className="text-[9px]">Pro Mode</span>
        </button>
      </nav>

      {/* Mobile Number OTP Authentication Modal */}
      <OTPAuthModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        currentUser={user}
        targetRole="customer"
      />

      {/* Gemini AI Diagnostic Modal */}
      <AIDiagnosticModal
        isOpen={isAIDiagnosticOpen}
        onClose={() => setIsAIDiagnosticOpen(false)}
        services={services}
        onStartBookingWithDiagnosis={handleStartBookingWithDiagnosis}
      />

      {/* Booking Drawer Modal */}
      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        service={selectedService}
        initialCategory={selectedService?.category}
        initialIssueTitle={initialIssueTitle}
        initialIssueDesc={initialIssueDesc}
        initialPrice={initialPrice}
        userAddress={selectedAddress}
        user={user}
        isAuthenticated={isAuthenticated}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onBookingCreated={handleBookingCreated}
      />

      {/* User Profile Drawer */}
      <UserProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
        bookings={bookings}
        isAuthenticated={isAuthenticated}
        initialTab={profileTab}
        onAddAddress={handleAddAddress}
        onDeleteAddress={handleDeleteAddress}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
      />

    </div>
  );
}

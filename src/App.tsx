import React, { useState, useEffect } from 'react';
import { Home, Wrench, Clock, User, Briefcase, Grid, MapPin } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { ServiceCategories } from './components/ServiceCategories';
import { BookingPage } from './components/BookingPage';
import { BookingModal } from './components/BookingModal';
import { UserProfileDrawer } from './components/UserProfileDrawer';
import { OTPAuthModal } from './components/OTPAuthModal';
import { Footer } from './components/Footer';
import { ProPartnerLanding } from './components/ProPartnerLanding';
import { ProDashboard } from './components/ProDashboard';
import { SEOHelmet } from './components/SEOHelmet';
import { CitySelectionModal } from './components/CitySelectionModal';
import { UnsupportedCityPage } from './components/UnsupportedCityPage';

import { INITIAL_SERVICES, INITIAL_USER, INITIAL_BOOKINGS, MOCK_TECHNICIANS } from './data';
import { ServiceOffer, ServiceCategory, UserProfile, Booking, SavedAddress, ProProfile } from './types';
import {
  CityConfig,
  getCityBySlug,
  getActiveCities,
  getStoredCitySlug,
  setStoredCitySlug,
  detectCityFromCoords,
  detectCityFromAddressString
} from './lib/cities';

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
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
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

  // City State & Location Detection
  const [currentCity, setCurrentCity] = useState<CityConfig>(() => {
    const segments = pathname.slice(1).split('/').filter(Boolean);
    const firstSegment = segments[0];
    if (firstSegment) {
      const cityMatch = getCityBySlug(firstSegment);
      if (cityMatch && cityMatch.isActive) {
        setStoredCitySlug(cityMatch.slug);
        return cityMatch;
      }
    }
    // Check stored city
    const storedSlug = getStoredCitySlug();
    if (storedSlug) {
      const storedMatch = getCityBySlug(storedSlug);
      if (storedMatch && storedMatch.isActive) return storedMatch;
    }
    // Default MVP fallback city: Delhi
    return getCityBySlug('delhi') || getActiveCities()[0];
  });

  const [isCityModalOpen, setIsCityModalOpen] = useState<boolean>(false);
  const [isLocatingCity, setIsLocatingCity] = useState<boolean>(false);

  // Auto detect location or prompt city selector on root '/'
  useEffect(() => {
    const segments = pathname.slice(1).split('/').filter(Boolean);
    if (segments.length === 0) {
      const storedSlug = getStoredCitySlug();
      if (storedSlug && getCityBySlug(storedSlug)?.isActive) {
        navigate(`/${storedSlug}`);
      } else {
        // Attempt browser Geolocation API
        if ('geolocation' in navigator) {
          setIsLocatingCity(true);
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const { latitude, longitude } = pos.coords;
              const detected = detectCityFromCoords(latitude, longitude);
              setIsLocatingCity(false);
              if (detected && detected.isActive) {
                setStoredCitySlug(detected.slug);
                setCurrentCity(detected);
                navigate(`/${detected.slug}`);
              } else {
                setIsCityModalOpen(true);
              }
            },
            (err) => {
              setIsLocatingCity(false);
              setIsCityModalOpen(true);
            },
            { timeout: 8000 }
          );
        } else {
          setIsCityModalOpen(true);
        }
      }
    } else {
      const citySlug = segments[0];
      const cityMatch = getCityBySlug(citySlug);
      if (cityMatch && cityMatch.isActive) {
        setCurrentCity(cityMatch);
        setStoredCitySlug(cityMatch.slug);
      }
    }
  }, [pathname]);

  // Handle switching cities
  const handleSelectCity = (city: CityConfig) => {
    setCurrentCity(city);
    setStoredCitySlug(city.slug);
    setIsCityModalOpen(false);

    const segments = pathname.slice(1).split('/').filter(Boolean);
    if (segments.length >= 2) {
      // Preserve service category if on a service page e.g. /delhi/electrician -> /gurugram/electrician
      navigate(`/${city.slug}/${segments[1]}`);
    } else {
      navigate(`/${city.slug}`);
    }
  };

  const handleDetectGPSCity = () => {
    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocatingCity(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const detected = detectCityFromCoords(latitude, longitude);
        setIsLocatingCity(false);
        if (detected && detected.isActive) {
          handleSelectCity(detected);
        } else {
          alert('Provio is currently available in Delhi and Gurugram only. Please select your city manually.');
        }
      },
      (err) => {
        setIsLocatingCity(false);
        alert('Could not retrieve your location. Please select Delhi or Gurugram manually.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Modals & Drawers
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceOffer | null>(null);
  const [initialIssueTitle, setInitialIssueTitle] = useState('');
  const [initialIssueDesc, setInitialIssueDesc] = useState('');
  const [initialPrice, setInitialPrice] = useState<number | undefined>(undefined);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<'bookings' | 'addresses' | 'payments'>('bookings');

  // Fetch services and subscribe to Real Production Firebase Firestore
  useEffect(() => {
    fetch('/api/services')
      .then(r => r.ok ? r.json() : INITIAL_SERVICES)
      .then(data => setServices(data))
      .catch(err => console.warn('Services load fallback:', err));

    seedInitialTechniciansInFirebase(MOCK_TECHNICIANS);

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

  useEffect(() => {
    if (!isAuthenticated) {
      setBookings([]);
      return;
    }

    const currentCleanPhone = (user.phone || '').replace(/\D/g, '');
    const currentUserId = user.id;

    const unsubscribe = subscribeToBookingsFromFirebase((fbBookings) => {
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

  // Navigation handlers
  const handleOpenBookingPageForCategory = (category: ServiceCategory, subTitle?: string) => {
    const s = services.find(serv => serv.category === category) || services[0];
    let slug = 'electrician';
    if (category === 'plumbing') slug = 'plumber';
    if (category === 'appliance') slug = 'appliance';

    navigate(`/${currentCity.slug}/${slug}`);
  };

  const handleOpenBookingPageForService = (service: ServiceOffer, subTitle?: string) => {
    let slug = 'electrician';
    if (service.category === 'plumbing') slug = 'plumber';
    if (service.category === 'appliance') slug = 'appliance';

    navigate(`/${currentCity.slug}/${slug}`);
  };

  const handleHeroSearchSubmit = (query: string) => {
    const lower = query.toLowerCase();
    let matchedCat: ServiceCategory = 'electrical';
    if (lower.includes('water') || lower.includes('sink') || lower.includes('pipe') || lower.includes('leak') || lower.includes('plumb') || lower.includes('drain')) {
      matchedCat = 'plumbing';
    } else if (lower.includes('washer') || lower.includes('fridge') || lower.includes('ac') || lower.includes('oven') || lower.includes('appliance')) {
      matchedCat = 'appliance';
    }

    handleOpenBookingPageForCategory(matchedCat, query);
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
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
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

  // --- ROUTE EVALUATION ---
  const segments = pathname.slice(1).split('/').filter(Boolean);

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
        onNavigateHome={() => navigate(`/${currentCity.slug}`)}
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
        onNavigateHome={() => navigate(`/${currentCity.slug}`)}
      />
    );
  }

  // Parse City & Service from URL
  const firstSegment = segments[0] || '';
  const secondSegment = segments[1] || '';

  // Evaluate if firstSegment is an unsupported city
  const cityConfig = getCityBySlug(firstSegment);
  const isUnsupportedCity = Boolean(firstSegment && (!cityConfig || !cityConfig.isActive));

  // Determine Service matching second segment or fallback
  let matchedServiceForPage: ServiceOffer | null = null;
  if (secondSegment) {
    const lowerSec = secondSegment.toLowerCase();
    if (lowerSec.includes('electrician') || lowerSec.includes('electrical')) {
      matchedServiceForPage = services.find(s => s.category === 'electrical') || services[0];
    } else if (lowerSec.includes('plumber') || lowerSec.includes('plumbing')) {
      matchedServiceForPage = services.find(s => s.category === 'plumbing') || services[1];
    } else if (lowerSec.includes('appliance')) {
      matchedServiceForPage = services.find(s => s.category === 'appliance') || services[2];
    }
  }

  const activeCity = cityConfig || currentCity;

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col selection:bg-orange-500 selection:text-white">

      {/* SEO Helmet: Injects dynamic document.title, meta description, OG tags, canonical URL, and JSON-LD Schema */}
      <SEOHelmet
        city={activeCity}
        service={matchedServiceForPage || undefined}
        canonicalPath={pathname}
      />

      {/* Top Navbar */}
      <Navbar
        user={user}
        selectedAddress={selectedAddress}
        isAuthenticated={isAuthenticated}
        currentCity={activeCity}
        onSelectCity={handleSelectCity}
        onSelectAddress={setSelectedAddress}
        onOpenProfile={handleOpenProfile}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        activeBookingCount={activeBookingCount}
        onGoHome={() => navigate(`/${activeCity.slug}`)}
        onNavigateToProPartner={() => navigate('/pro-partner')}
      />

      {/* Main Page Content */}
      <main className="flex-1 pb-20 sm:pb-0">

        {isUnsupportedCity ? (
          /* Render Unsupported City Page e.g. /mumbai, /chennai */
          <UnsupportedCityPage
            requestedCityName={firstSegment}
            onSelectCity={handleSelectCity}
          />
        ) : matchedServiceForPage ? (
          /* City + Service Specific Booking Page e.g. /delhi/electrician, /gurugram/plumber */
          <BookingPage
            service={matchedServiceForPage}
            userAddress={selectedAddress}
            user={user}
            isAuthenticated={isAuthenticated}
            initialSubCategoryTitle=""
            onBack={() => navigate(`/${activeCity.slug}`)}
            onBookingConfirmed={handleBookingCreated}
            onOpenLoginModal={() => setIsLoginModalOpen(true)}
          />
        ) : (
          /* City Homepage e.g. /delhi, /gurugram */
          <>
            <HeroBanner
              onSearchSubmit={handleHeroSearchSubmit}
              cityName={activeCity.name}
            />

            <ServiceCategories
              services={services}
              onSelectCategory={(cat) => handleOpenBookingPageForCategory(cat)}
              onBookService={(service, subTitle) => handleOpenBookingPageForService(service, subTitle)}
            />

            {/* City Specific Coverage & Verification Banner */}
            <section className="bg-slate-50 border-t border-b border-slate-200/80 py-12 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
                
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-black mb-4">
                    📍
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mb-2">
                    {activeCity.name} Service Coverage
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium mb-3">
                    Provio active doorstep coverage includes top areas in {activeCity.name}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCity.serviceAreas.map(area => (
                      <span key={area} className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black mb-4">
                    ⚡
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mb-2">
                    {activeCity.avgArrivalMins}-Min Flash Dispatch
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium mb-3">
                    Over <strong className="text-slate-900">{activeCity.activeProsCount}+ verified professionals</strong> currently on standby in {activeCity.name}.
                  </p>
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                    ✓ {activeCity.satisfiedCustomers} satisfied jobs completed in {activeCity.name}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/90">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-black mb-4">
                    🛡️
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mb-2">
                    {activeCity.name} Pricing & Warranty
                  </h3>
                  <ul className="text-xs text-slate-600 space-y-2 font-medium">
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-500 font-bold">✓</span> Base inspection & labor from ₹199
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-500 font-bold">✓</span> 100% upfront quote before work begins
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-500 font-bold">✓</span> 30-Day Provio Service Warranty
                    </li>
                  </ul>
                </div>

              </div>

              {/* City Specific Local Reviews */}
              <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-slate-200">
                <h3 className="text-xl font-black text-slate-900 mb-6 text-center">
                  Recent Verified Reviews from {activeCity.name} Homeowners
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {activeCity.reviews.map(rev => (
                    <div key={rev.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-extrabold text-slate-900">{rev.author}</span>
                        <span className="text-[10px] text-amber-500 font-black">★★★★★ 5.0</span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium italic mb-3">"{rev.text}"</p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                        <span>📍 {rev.location}</span>
                        <span>{rev.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* City Specific FAQs */}
              <div className="max-w-4xl mx-auto mt-12 pt-8 border-t border-slate-200">
                <h3 className="text-xl font-black text-slate-900 mb-6 text-center">
                  Frequently Asked Questions ({activeCity.name})
                </h3>
                <div className="space-y-4">
                  {activeCity.faqs.map((faq, idx) => (
                    <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200">
                      <h4 className="text-sm font-black text-slate-900 mb-1.5">{faq.question}</h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>

            </section>
          </>
        )}

      </main>

      {/* Footer */}
      <Footer onNavigateToProPartner={() => navigate('/pro-partner')} />

      {/* Mobile App Bottom Floating Bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-2 px-3 flex items-center justify-around shadow-2xl">
        <button
          onClick={() => navigate(`/${activeCity.slug}`)}
          className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
            !matchedServiceForPage && !isUnsupportedCity ? 'text-orange-500 font-bold' : 'text-slate-500 font-medium'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </button>

        <button
          onClick={() => setIsCityModalOpen(true)}
          className="flex flex-col items-center gap-0.5 cursor-pointer text-slate-500 font-medium hover:text-orange-500 transition-colors"
        >
          <MapPin className="w-5 h-5 text-orange-500" />
          <span className="text-[10px]">{activeCity.name}</span>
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

      {/* City Selection Modal */}
      <CitySelectionModal
        isOpen={isCityModalOpen}
        onSelectCity={handleSelectCity}
        onDetectLocation={handleDetectGPSCity}
        isLocating={isLocatingCity}
        onClose={() => setIsCityModalOpen(false)}
      />

      {/* Mobile Number OTP Authentication Modal */}
      <OTPAuthModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        currentUser={user}
        targetRole="customer"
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

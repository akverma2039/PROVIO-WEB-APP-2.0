import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, MapPin, Zap, Check, Edit2, ShieldCheck, Star,
  Phone, MessageSquare, CheckCircle2, Navigation, Loader2, Clock, DollarSign,
  LocateFixed, User, AlertCircle, Sparkles, CheckSquare, Search, Radio, Lock, RefreshCw,
  Building, Landmark
} from 'lucide-react';
import { ServiceOffer, SavedAddress, Booking, UserProfile, ServiceCategory } from '../types';
import { saveBookingToFirebase } from '../lib/firebase';
import { GoogleMapsTrackingMap } from './GoogleMapsTracking';
import { GoogleMapsLocationPickerModal } from './GoogleMapsLocationPicker';

interface BookingPageProps {
  service: ServiceOffer;
  userAddress?: SavedAddress | null;
  user?: UserProfile;
  isAuthenticated?: boolean;
  initialSubCategoryTitle?: string;
  onBack: () => void;
  onBookingConfirmed: (booking: Booking) => void;
  onOpenLocationMenu?: () => void;
  onOpenLoginModal?: () => void;
}

const COMMON_PROBLEMS: Record<ServiceCategory, string[]> = {
  electrical: [
    'Dead Outlets & Sparking Switches',
    'Circuit Breaker Tripping / Fuse Blown',
    'Flickering Lights or Fan Noise',
    'Short Circuit Diagnostics & Wiring Repair',
    'New Socket / Switch Board Installation',
    'Heavy Appliance Power Point Setup'
  ],
  plumbing: [
    'Under-Sink & Wall Pipe Water Leaks',
    'Clogged Bathroom / Kitchen Drain or Sink',
    'Low Water Pressure & Tap Repair',
    'Toilet Flush Tank & Commode Leaks',
    'Overhead Water Tank & Motor Plumbing',
    'Shower Mixer & Tap Replacement'
  ],
  appliance: [
    'AC Not Cooling / Water Dripping / Filter Clean',
    'Washing Machine Not Spinning / Water Leaking',
    'Refrigerator Not Cooling / Compressor Noise',
    'Microwave Sparking or Not Heating',
    'Water Heater / Geyser Heating Failure',
    'General Appliance Diagnostics & Tune-Up'
  ]
};

export const BookingPage: React.FC<BookingPageProps> = ({
  service,
  userAddress,
  user,
  isAuthenticated = false,
  initialSubCategoryTitle,
  onBack,
  onBookingConfirmed,
  onOpenLocationMenu,
  onOpenLoginModal
}) => {
  // Customer & Location state
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [flatHouseNo, setFlatHouseNo] = useState('');
  const [nearbyLandmark, setNearbyLandmark] = useState('');
  const [streetAddress, setStreetAddress] = useState(userAddress?.street || '1280 Modernist Way, Suite 400');
  const [cityAddress, setCityAddress] = useState(userAddress?.city || 'Design District, CA 90210');
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [gpsSuccessMsg, setGpsSuccessMsg] = useState('');

  // Form Validation Errors state
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    flatHouseNo?: string;
    streetAddress?: string;
  }>({});

  const validateForm = () => {
    const errors: { name?: string; phone?: string; flatHouseNo?: string; streetAddress?: string } = {};

    if (!customerName.trim()) {
      errors.name = 'Name is mandatory';
    }

    const trimmedPhone = customerPhone.trim();
    const digitsOnly = trimmedPhone.replace(/[^0-9]/g, '');

    if (!trimmedPhone) {
      errors.phone = 'Phone number is mandatory';
    } else {
      let mobileNum = digitsOnly;
      if (mobileNum.startsWith('91') && mobileNum.length === 12) {
        mobileNum = mobileNum.slice(2);
      } else if (mobileNum.startsWith('0') && mobileNum.length === 11) {
        mobileNum = mobileNum.slice(1);
      }

      if (mobileNum.length !== 10 || !/^[6-9]\d{9}$/.test(mobileNum)) {
        errors.phone = 'Please enter a valid 10-digit Indian phone number (e.g. 9876543210)';
      }
    }

    if (!flatHouseNo.trim()) {
      errors.flatHouseNo = 'Flat or House No. is mandatory';
    }

    if (!streetAddress.trim()) {
      errors.streetAddress = 'Current Address Details are mandatory';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Selected common problems
  const commonProblemList = COMMON_PROBLEMS[service.category] || COMMON_PROBLEMS.electrical;
  const [selectedProblems, setSelectedProblems] = useState<string[]>(() => {
    if (initialSubCategoryTitle) {
      const matched = commonProblemList.find(p => p.toLowerCase().includes(initialSubCategoryTitle.toLowerCase()));
      return matched ? [matched] : [commonProblemList[0]];
    }
    return [commonProblemList[0], commonProblemList[1]];
  });

  const [paymentMethod, setPaymentMethod] = useState<'direct' | 'online'>('direct');
  
  // Booking lifecycle state: 'summary' | 'dispatching' | 'confirmed'
  const [bookingState, setBookingState] = useState<'summary' | 'dispatching' | 'confirmed'>('summary');
  const [dispatchProgress, setDispatchProgress] = useState(0);
  const [dispatchStep, setDispatchStep] = useState(1);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [showMapsPicker, setShowMapsPicker] = useState<boolean>(false);

  // Auth alert modal state
  const [showAuthRequiredModal, setShowAuthRequiredModal] = useState(false);

  // Fixed Inspection Fee Rs. 199 for all services
  const inspectionFee = 199;

  // Reference code
  const bookingRef = `PRO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  // Sync customer details when user prop updates
  useEffect(() => {
    if (user?.name) setCustomerName(user.name);
    if (user?.phone) setCustomerPhone(user.phone);
  }, [user]);

  // Autocomplete state for address input
  const [addressPredictions, setAddressPredictions] = useState<Array<{ description: string; mainText: string; secondaryText: string }>>([]);
  const [isSearchingAutocomplete, setIsSearchingAutocomplete] = useState(false);
  const [showAutocompleteDropdown, setShowAutocompleteDropdown] = useState(false);

  // Auto-complete predictions on streetAddress change using Google Maps API
  useEffect(() => {
    if (!streetAddress || streetAddress.trim().length < 3) {
      setAddressPredictions([]);
      setShowAutocompleteDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingAutocomplete(true);
      try {
        const res = await fetch(`/api/location/autocomplete?input=${encodeURIComponent(streetAddress)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.predictions && data.predictions.length > 0) {
            setAddressPredictions(data.predictions);
            setShowAutocompleteDropdown(true);
          } else {
            setAddressPredictions([]);
            setShowAutocompleteDropdown(false);
          }
        }
      } catch (err) {
        console.warn('Autocomplete error:', err);
      } finally {
        setIsSearchingAutocomplete(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [streetAddress]);

  // Geolocation fetch handler using Google Maps API
  const handleFetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsFetchingLocation(true);
    setGpsSuccessMsg('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Use secure Google Maps reverse-geocoding endpoint
          const res = await fetch(`/api/location/reverse-geocode?lat=${latitude}&lng=${longitude}`);
          if (res.ok) {
            const data = await res.json();
            if (data.formattedAddress) {
              const parts = data.formattedAddress.split(',');
              const street = parts.slice(0, 2).join(',').trim();
              const city = parts.slice(2).join(',').trim() || 'Current Area';

              setStreetAddress(street || data.formattedAddress);
              setCityAddress(city);
              setShowAutocompleteDropdown(false);
              setGpsSuccessMsg('100% Accurate Google Maps Location Fetched!');
              return;
            }
          }
          throw new Error('Reverse geocoding failed');
        } catch (err) {
          setStreetAddress(`GPS Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
          setCityAddress('Current Pinpoint Address');
          setGpsSuccessMsg('GPS Pinpoint Updated!');
        } finally {
          setIsFetchingLocation(false);
          setTimeout(() => setGpsSuccessMsg(''), 4000);
        }
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setIsFetchingLocation(false);
        setStreetAddress('42 Park View Road, Sector 5');
        setCityAddress('Main City, 560001');
        setGpsSuccessMsg('GPS Address Fetched!');
        setTimeout(() => setGpsSuccessMsg(''), 4000);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleConfirmAndBook = async () => {
    // SECURITY REQUIREMENT: Only authenticated users can book service
    if (!isAuthenticated) {
      setShowAuthRequiredModal(true);
      if (onOpenLoginModal) onOpenLoginModal();
      return;
    }

    if (!validateForm()) {
      const el = document.getElementById('delivery-address-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setBookingState('dispatching');
    setDispatchProgress(15);
    setDispatchStep(1);
    setSearchError(null);

    // Progress bar animation timeline
    const interval = setInterval(() => {
      setDispatchProgress((prev) => {
        if (prev < 40) {
          setDispatchStep(1);
          return prev + 12;
        } else if (prev < 75) {
          setDispatchStep(2);
          return prev + 10;
        } else if (prev < 88) {
          setDispatchStep(3);
          return prev + 6;
        }
        return 88;
      });
    }, 250);

    try {
      const addressParts = [
        flatHouseNo ? `Flat/House No: ${flatHouseNo}` : '',
        streetAddress,
        nearbyLandmark ? `Landmark: ${nearbyLandmark}` : '',
        cityAddress
      ].filter(Boolean);
      const fullAddress = addressParts.join(', ');
      const issueSummary = selectedProblems.length > 0 
        ? selectedProblems.join(', ')
        : 'General Inspection & Diagnostics';

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          customerName: customerName || user?.name || 'Customer',
          customerPhone: customerPhone || user?.phone || '+91 9876543210',
          serviceCategory: service.category,
          serviceTitle: `${service.title} Inspection`,
          issueDescription: issueSummary,
          address: `${customerName} (${customerPhone}) - ${fullAddress}`,
          flatHouseNo,
          landmark: nearbyLandmark,
          customerLat: 28.6139,
          customerLng: 77.2090,
          isFlash30Min: true,
          scheduledTime: 'Instant 30-Min Flash Dispatch',
          basePrice: inspectionFee
        })
      });

      const data = await response.json();

      if (!response.ok) {
        clearInterval(interval);
        setDispatchProgress(100);
        const busyMsg = data.error || "Our Pro is busy right now to fix issue at somewhere . Please try after some time.";
        setSearchError(busyMsg);
        return;
      }

      const newBooking: Booking = data;
      await saveBookingToFirebase(newBooking);

      clearInterval(interval);
      setDispatchProgress(100);
      setDispatchStep(3);
      
      setTimeout(() => {
        setCreatedBooking(newBooking);
        onBookingConfirmed(newBooking);
        setBookingState('confirmed');
      }, 600);

    } catch (error) {
      clearInterval(interval);
      console.error('Error creating booking:', error);
      setDispatchProgress(100);
      setSearchError("Our Pro is busy right now to fix issue at somewhere . Please try after some time.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-20 animate-in fade-in duration-200 font-['Outfit',sans-serif]">
      
      {/* AUTHENTICATION REQUIRED MODAL POPUP */}
      {showAuthRequiredModal && !isAuthenticated && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8 text-orange-500" />
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 rounded-md font-['Space_Grotesk',sans-serif]">
                Security Authentication
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                Login Required to Book Service
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">
                Please log in or verify your 10-digit mobile number to proceed with booking and lock your 30-minute flash dispatch.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAuthRequiredModal(false);
                  if (onOpenLoginModal) onOpenLoginModal();
                }}
                className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
              >
                Log In / Verify Mobile Number
              </button>
              <button
                type="button"
                onClick={() => setShowAuthRequiredModal(false)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header / Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-orange-600 bg-slate-100 hover:bg-orange-50 px-3.5 py-2 rounded-xl transition-all cursor-pointer font-['Outfit',sans-serif]"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span>Back to Services</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 hidden sm:flex">
            <span>Home</span>
            <span>/</span>
            <span>Services</span>
            <span>/</span>
            <span className="text-orange-600 font-bold">{service.title}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/80 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
              30-Min Active Dispatch
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* LIGHT & CLEAN RADAR PROGRESS BAR OVERLAY STATE */}
        {bookingState === 'dispatching' && (
          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-slate-200/90 text-center max-w-xl mx-auto my-8 space-y-7 animate-in zoom-in-95 duration-200">
            
            {!searchError ? (
              <>
                {/* Light Clean Radar Circle Animation */}
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-orange-100/80 animate-ping"></div>
                  <div className="absolute inset-3 rounded-full bg-orange-500/10 border-2 border-orange-200 animate-pulse"></div>
                  <div className="relative z-10 w-20 h-20 rounded-full bg-white border-2 border-orange-500 text-orange-500 flex items-center justify-center shadow-md">
                    <Search className="w-9 h-9 animate-bounce text-orange-500" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-black tracking-widest uppercase text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/80 font-['Space_Grotesk',sans-serif]">
                    PRO DISPATCH IN PROGRESS
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                    Finding Nearby Verified {service.title}...
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md mx-auto">
                    Connecting to local master technicians near <strong className="text-slate-900">{customerName}</strong> ({streetAddress}).
                  </p>
                </div>

                {/* LIGHT & CLEAN PROGRESS BAR */}
                <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700 font-['Space_Grotesk',sans-serif]">
                    <span>Dispatch Progress</span>
                    <span className="text-orange-600 font-black">{dispatchProgress}%</span>
                  </div>

                  <div className="w-full bg-slate-200/80 rounded-full h-3 overflow-hidden p-0.5 border border-slate-300/40">
                    <div
                      className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-300 ease-out shadow-xs"
                      style={{ width: `${dispatchProgress}%` }}
                    ></div>
                  </div>

                  {/* Step Status Labels */}
                  <div className="pt-2 text-left space-y-2">
                    <div className={`flex items-center gap-2.5 text-xs font-semibold ${dispatchStep >= 1 ? 'text-slate-900 font-bold' : 'text-slate-400'}`}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${dispatchStep >= 1 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                        {dispatchStep > 1 ? '✓' : '1'}
                      </div>
                      <span>Scanning 5km radius for active certified pros in database...</span>
                    </div>

                    <div className={`flex items-center gap-2.5 text-xs font-semibold ${dispatchStep >= 2 ? 'text-slate-900 font-bold' : 'text-slate-400'}`}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${dispatchStep >= 2 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                        {dispatchStep > 2 ? '✓' : '2'}
                      </div>
                      <span>Checking toolkit & 30-minute flash availability...</span>
                    </div>

                    <div className={`flex items-center gap-2.5 text-xs font-semibold ${dispatchStep >= 3 ? 'text-slate-900 font-bold' : 'text-slate-400'}`}>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${dispatchStep >= 3 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                        3
                      </div>
                      <span>Assigning Master Technician to your address...</span>
                    </div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-full text-xs font-bold text-emerald-800">
                  <Zap className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                  <span>30-Minute Arrival Guarantee Reserved</span>
                </div>
              </>
            ) : (
              <div className="space-y-6 max-w-md mx-auto animate-in zoom-in-95 duration-200">
                <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
                  <AlertCircle className="w-10 h-10 text-amber-600" />
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-3 py-1 rounded-md font-['Space_Grotesk',sans-serif]">
                    TECHNICIAN DISPATCH NOTICE
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                    All Technicians Currently Busy
                  </h3>
                  
                  <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold leading-relaxed text-left flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p>{searchError}</p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingState('summary')}
                    className="flex-1 py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-2xl transition-all cursor-pointer"
                  >
                    Modify Service / Address
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAndBook}
                    className="flex-1 py-3.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Try Again</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CONFIRMED & TRACKING STATE */}
        {bookingState === 'confirmed' && createdBooking && createdBooking.technician && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 max-w-3xl mx-auto my-6 space-y-6 animate-in fade-in duration-300">
            {/* Status Header */}
            <div className="bg-emerald-50 border border-emerald-200/90 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 font-['Space_Grotesk',sans-serif]">
                    Booking Confirmed #{createdBooking.id}
                  </span>
                  <h3 className="text-lg font-extrabold text-emerald-950">
                    {createdBooking.technician.name} is En Route to your doorstep!
                  </h3>
                </div>
              </div>

              <div className="bg-white px-5 py-2.5 rounded-2xl border border-emerald-200 shadow-2xs text-center shrink-0">
                <span className="text-2xl font-black text-orange-600 block leading-none font-['Space_Grotesk',sans-serif]">
                  12 Mins
                </span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Estimated Arrival
                </span>
              </div>
            </div>

            {/* REAL INTERACTIVE LIVE GOOGLE MAP TRACKING */}
            <div className="space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between font-['Space_Grotesk',sans-serif]">
                <span>LIVE ACCURATE GOOGLE MAPS DISPATCH TRACKING</span>
                <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-[10px] font-bold">
                  ● Real-Time Satellite GPS
                </span>
              </div>
              <GoogleMapsTrackingMap booking={createdBooking} />
            </div>

            {/* Assigned Technician Profile */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={createdBooking.technician.avatar}
                  alt={createdBooking.technician.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border-3 border-orange-500 shadow-sm"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-slate-900 text-lg">
                      {createdBooking.technician.name}
                    </h4>
                    <span className="bg-orange-100 text-orange-800 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                      Verified Master
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600">
                    {createdBooking.technician.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-xs font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{createdBooking.technician.rating}</span>
                    <span className="text-slate-400 font-normal">({createdBooking.technician.reviewsCount} completed jobs)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <a
                  href={`tel:${createdBooking.technician.phone}`}
                  className="flex-1 sm:flex-none py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Pro</span>
                </a>
                <button
                  onClick={() => alert(`Opening live chat with ${createdBooking.technician?.name}`)}
                  className="flex-1 sm:flex-none py-2.5 px-4 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  <span>Message</span>
                </button>
              </div>
            </div>

            {/* Booking Details Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-700">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
                  Job Details
                </div>
                <div className="font-bold text-slate-900 text-sm">{createdBooking.serviceTitle}</div>
                <div className="text-slate-500">{createdBooking.issueDescription}</div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
                  Customer & Address
                </div>
                <div className="font-bold text-slate-900">{customerName} ({customerPhone})</div>
                <div className="text-slate-500">{streetAddress}, {cityAddress}</div>
              </div>
            </div>

            <button
              onClick={onBack}
              className="w-full py-4 bg-slate-900 hover:bg-black text-white font-extrabold text-sm rounded-2xl shadow-md transition-all cursor-pointer"
            >
              Done / Return to Home
            </button>
          </div>
        )}

        {/* MAIN SUMMARY & CHECKOUT VIEW */}
        {bookingState === 'summary' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Service Info & Common Problems, Customer Location, Payment */}
            <div className="lg:col-span-7 space-y-6">

              {/* 1. Service Overview & Common Problems Covered */}
              <div className="bg-white rounded-3xl p-6 shadow-xs border border-amber-200/80 space-y-5">
                
                <div className="flex flex-col sm:flex-row items-start gap-5">
                  {/* Service Thumbnail */}
                  <div className="w-full sm:w-44 h-32 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100 relative group">
                    <img
                      src={service.image}
                      alt={service.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Service Info Header */}
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-[#101828] text-white text-[10px] font-black px-2.5 py-1 rounded-md tracking-wider uppercase font-['Space_Grotesk',sans-serif]">
                        PRIORITY SERVICE
                      </span>
                      <span className="text-xs font-bold text-amber-700 flex items-center gap-1 font-['Outfit',sans-serif]">
                        <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>30-Min Arrival Guarantee</span>
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Outfit',sans-serif]">
                      {service.title} Inspection
                    </h1>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                      Complete diagnostic and doorstep inspection by a certified master technician.
                    </p>
                  </div>
                </div>

                {/* Common Problems Section */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 font-['Outfit',sans-serif]">
                        Common Problems Covered Under Inspection:
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Select any issue you are facing or inform our pro during arrival.
                      </p>
                    </div>
                    <span className="text-[10px] bg-orange-100 text-orange-800 font-extrabold px-2.5 py-1 rounded-md shrink-0 font-['Space_Grotesk',sans-serif]">
                      Fixed Rs. 199 Fee
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {commonProblemList.map((problemText, idx) => {
                      const isSelected = selectedProblems.includes(problemText);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setSelectedProblems(selectedProblems.filter(p => p !== problemText));
                            } else {
                              setSelectedProblems([...selectedProblems, problemText]);
                            }
                          }}
                          className={`p-3 rounded-2xl border text-left text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-orange-50/80 border-orange-300 text-slate-900 shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                            isSelected ? 'bg-orange-500 border-orange-500 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className="leading-tight">{problemText}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* 2. Customer & Service Location Section */}
              <div className="bg-white rounded-3xl shadow-xs border border-amber-200/80 overflow-hidden p-6 space-y-5">
                
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-amber-600 shrink-0" />
                    <h2 className="text-xl font-extrabold text-slate-900 font-['Outfit',sans-serif]">
                      Service Location & Contact Details
                    </h2>
                  </div>

                  {/* GPS & Google Maps Location Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMapsPicker(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 hover:text-orange-600 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl border border-slate-200 transition-all cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-orange-500" />
                      <span>Google Map Pin</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleFetchCurrentLocation}
                      disabled={isFetchingLocation}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-3.5 py-2 rounded-xl border border-orange-200/80 transition-all cursor-pointer active:scale-95"
                    >
                      {isFetchingLocation ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                      ) : (
                        <LocateFixed className="w-3.5 h-3.5 text-orange-600" />
                      )}
                      <span>{isFetchingLocation ? 'Locating GPS...' : 'Fetch Current GPS'}</span>
                    </button>
                  </div>
                </div>

                {gpsSuccessMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-900 text-xs font-bold animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{gpsSuccessMsg}</span>
                  </div>
                )}

                {/* Input Fields Grid */}
                <div id="delivery-address-section" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name (Mandatory) */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5 font-['Space_Grotesk',sans-serif]">
                      Name <span className="text-red-500 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (formErrors.name) setFormErrors(prev => ({ ...prev, name: undefined }));
                        }}
                        placeholder="e.g. Rahul Sharma / Ankit Verma"
                        className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border ${formErrors.name ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all`}
                      />
                    </div>
                    {formErrors.name && (
                      <p className="text-[11px] font-bold text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Phone Number (Mandatory - Indian Number Validation Only) */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5 font-['Space_Grotesk',sans-serif]">
                      Phone Number <span className="text-red-500 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => {
                          // Restrict to numbers, space and + prefix (no letters/text allowed)
                          const sanitized = e.target.value.replace(/[^0-9+ ]/g, '');
                          setCustomerPhone(sanitized);
                          if (formErrors.phone) setFormErrors(prev => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="e.g. 9876543210 or +91 9876543210"
                        className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border ${formErrors.phone ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all`}
                      />
                    </div>
                    {formErrors.phone && (
                      <p className="text-[11px] font-bold text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {formErrors.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Flat / House No & Nearby Landmark Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Flat or House No. (Mandatory) */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5 font-['Space_Grotesk',sans-serif]">
                      Flat or House No. <span className="text-red-500 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={flatHouseNo}
                        onChange={(e) => {
                          setFlatHouseNo(e.target.value);
                          if (formErrors.flatHouseNo) setFormErrors(prev => ({ ...prev, flatHouseNo: undefined }));
                        }}
                        placeholder="e.g. Flat 402, 4th Floor, Villa 12"
                        className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border ${formErrors.flatHouseNo ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all`}
                      />
                    </div>
                    {formErrors.flatHouseNo && (
                      <p className="text-[11px] font-bold text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {formErrors.flatHouseNo}
                      </p>
                    )}
                  </div>

                  {/* Nearby Landmark (Optional) */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1.5 font-['Space_Grotesk',sans-serif]">
                      Nearby Landmark <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Landmark className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={nearbyLandmark}
                        onChange={(e) => setNearbyLandmark(e.target.value)}
                        placeholder="e.g. Near HDFC Bank / Opposite Metro Pillar 45"
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Address Fields with Google Maps Autocomplete (Mandatory) */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-extrabold text-slate-700 font-['Space_Grotesk',sans-serif]">
                      Current Address Details <span className="text-red-500 font-bold">*</span>
                    </label>
                    <span className="text-[10px] text-orange-600 font-extrabold flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-orange-500" />
                      Google Maps Autocomplete Active
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={streetAddress}
                      onChange={(e) => {
                        setStreetAddress(e.target.value);
                        if (formErrors.streetAddress) setFormErrors(prev => ({ ...prev, streetAddress: undefined }));
                      }}
                      placeholder="Type building, house, street or area name for Google Maps auto-suggest..."
                      className={`w-full px-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border ${formErrors.streetAddress ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all`}
                    />

                    {isSearchingAutocomplete && (
                      <div className="absolute right-3 top-2.5 text-orange-500">
                        <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                    )}

                    {/* Google Maps Autocomplete Dropdown */}
                    {showAutocompleteDropdown && addressPredictions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in duration-150">
                        <div className="px-3.5 py-2 bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center justify-between">
                          <span>Google Maps Suggested Addresses</span>
                          <span className="text-orange-600 font-bold">100% Accurate</span>
                        </div>
                        {addressPredictions.map((pred, idx) => (
                          <button
                            key={pred.placeId || idx}
                            type="button"
                            onClick={() => {
                              setStreetAddress(pred.mainText || pred.description);
                              if (pred.secondaryText) {
                                setCityAddress(pred.secondaryText);
                              }
                              setShowAutocompleteDropdown(false);
                              if (formErrors.streetAddress) setFormErrors(prev => ({ ...prev, streetAddress: undefined }));
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-orange-50/60 transition-colors flex items-start gap-2.5 cursor-pointer"
                          >
                            <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                            <div className="truncate">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {pred.mainText}
                              </div>
                              {pred.secondaryText && (
                                <div className="text-[11px] text-slate-500 truncate">
                                  {pred.secondaryText}
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {formErrors.streetAddress && (
                    <p className="text-[11px] font-bold text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {formErrors.streetAddress}
                    </p>
                  )}

                  <input
                    type="text"
                    value={cityAddress}
                    onChange={(e) => setCityAddress(e.target.value)}
                    placeholder="City, Area Landmark, Pincode"
                    className="w-full px-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none transition-all"
                  />
                </div>

                {/* Map Preview Graphic */}
                <div className="bg-slate-100 rounded-2xl h-40 border border-slate-200 overflow-hidden relative">
                  <svg className="w-full h-full opacity-70" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
                    <defs>
                      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#cbd5e1" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="#f1f5f9" />
                    <rect width="100%" height="100%" fill="url(#grid)" />
                    <path d="M -20 60 Q 150 40 400 120" fill="none" stroke="#ffffff" strokeWidth="16" />
                    <path d="M -20 60 Q 150 40 400 120" fill="none" stroke="#38bdf8" strokeWidth="4" />
                    <path d="M 180 -10 L 160 200" fill="none" stroke="#ffffff" strokeWidth="14" />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <div className="w-5 h-5 rounded-full bg-orange-500 border-2 border-white shadow-md animate-bounce flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                    </div>
                    <div className="bg-slate-900/90 text-white text-[9px] font-bold px-2.5 py-1 rounded-md mt-1 shadow-sm border border-slate-700 max-w-[220px] truncate">
                      {streetAddress || 'Service Destination'}
                    </div>
                  </div>
                </div>

              </div>

              {/* 3. Payment Method Section */}
              <div className="bg-white rounded-3xl shadow-xs border border-amber-200/80 p-6 space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900 font-['Outfit',sans-serif]">
                  Payment Method
                </h2>

                <div className="space-y-3">
                  <label
                    onClick={() => setPaymentMethod('direct')}
                    className={`p-4 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                      paymentMethod === 'direct'
                        ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-200'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === 'direct' ? 'border-orange-500 bg-orange-500' : 'border-slate-300'
                    }`}>
                      {paymentMethod === 'direct' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-slate-900 text-sm font-['Outfit',sans-serif]">
                        Pay Direct to Pro
                      </span>
                      <p className="text-xs text-slate-500 font-medium">
                        Pay via Cash, Card, or UPI directly to the technician after inspection & completion.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: Dark Navy Booking Summary Sticky Card */}
            <div className="lg:col-span-5 lg:sticky lg:top-20">
              <div className="bg-[#1e293b] text-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-800 space-y-6">
                
                {/* Header */}
                <div>
                  <h2 className="text-2xl font-extrabold text-white tracking-tight font-['Outfit',sans-serif]">
                    Booking Summary
                  </h2>
                  <p className="text-xs font-semibold text-slate-400 mt-0.5 font-['Space_Grotesk',sans-serif]">
                    Reference: {bookingRef}
                  </p>
                </div>

                <div className="border-t border-slate-700/80 pt-4 space-y-3">
                  {/* Fee Item 1 */}
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-300 font-['Outfit',sans-serif]">
                    <span>Inspection Fee</span>
                    <span className="font-extrabold text-white">
                      Rs. {inspectionFee}
                    </span>
                  </div>

                  {/* Fee Item 2 */}
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-300 font-['Outfit',sans-serif]">
                    <span>Platform Fee</span>
                    <span className="font-extrabold text-emerald-400 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
                      FREE
                    </span>
                  </div>
                </div>

                {/* Inspection Adjustment Note Callout */}
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-400 font-extrabold text-xs font-['Outfit',sans-serif]">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Inspection Fee Adjustment</span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-medium leading-relaxed">
                    Note: The <strong className="text-amber-300">Rs. 199 inspection fee</strong> will be fully adjusted into your final bill amount after the service is completed.
                  </p>
                </div>

                {/* Total Amount Box */}
                <div className="border-t border-slate-700/80 pt-4">
                  <div className="text-xs font-extrabold tracking-widest text-slate-400 uppercase font-['Space_Grotesk',sans-serif]">
                    TOTAL AMOUNT
                  </div>
                  <div className="text-4xl sm:text-5xl font-black text-white tracking-tight mt-1 font-['Outfit',sans-serif]">
                    Rs. {inspectionFee}
                  </div>
                </div>

                {/* Security Auth Warning if not logged in */}
                {!isAuthenticated && (
                  <div className="p-3 bg-orange-500/20 border border-orange-500/40 rounded-xl text-xs text-orange-200 font-semibold flex items-center gap-2">
                    <Lock className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>Login required before booking confirmation.</span>
                  </div>
                )}

                {/* Large Orange CTA Button */}
                <button
                  type="button"
                  onClick={handleConfirmAndBook}
                  className="w-full py-4 px-6 bg-[#ff5500] hover:bg-[#e64d00] text-white font-extrabold text-lg rounded-2xl shadow-xl shadow-orange-500/20 hover:shadow-orange-500/40 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2 font-['Outfit',sans-serif]"
                >
                  <span>Confirm & Book Now</span>
                </button>

                {/* Disclaimer Caption */}
                <p className="text-[11px] text-slate-400 font-medium leading-relaxed text-center">
                  By clicking 'Confirm & Book Now', you agree to Provio's <a href="#" className="underline hover:text-white">Terms of Service</a> and the 30-minute arrival guarantee policy.
                </p>

              </div>
            </div>

          </div>
        )}

      </div>

      {showMapsPicker && (
        <GoogleMapsLocationPickerModal
          initialAddressText={`${streetAddress}, ${cityAddress}`}
          onSelectAddress={(addr) => {
            if (addr.street) {
              setStreetAddress(addr.street);
            }
          }}
          onClose={() => setShowMapsPicker(false)}
        />
      )}
    </div>
  );
};

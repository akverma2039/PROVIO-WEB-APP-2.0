import React, { useState, useEffect } from 'react';
import {
  X, Zap, Clock, MapPin, CheckCircle2, ShieldCheck, Phone,
  MessageSquare, Star, ArrowRight, Loader2, Navigation, AlertCircle, RefreshCw, Compass
} from 'lucide-react';
import { ServiceOffer, ServiceCategory, SavedAddress, Booking, Technician, UserProfile } from '../types';
import { saveBookingToFirebase } from '../lib/firebase';
import { GoogleMapsTrackingMap } from './GoogleMapsTracking';
import { GoogleMapsLocationPickerModal } from './GoogleMapsLocationPicker';
import { WhatsAppButton } from './WhatsAppButton';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: ServiceOffer | null;
  initialCategory?: ServiceCategory;
  initialIssueTitle?: string;
  initialIssueDesc?: string;
  initialPrice?: number;
  userAddress?: SavedAddress | null;
  user?: UserProfile;
  isAuthenticated?: boolean;
  onOpenLoginModal?: () => void;
  onBookingCreated: (booking: Booking) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  service,
  initialCategory,
  initialIssueTitle,
  initialIssueDesc,
  initialPrice,
  userAddress,
  user,
  isAuthenticated,
  onOpenLoginModal,
  onBookingCreated
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(initialIssueTitle || '');
  const [customIssueText, setCustomIssueText] = useState<string>(initialIssueDesc || '');
  const [addressText, setAddressText] = useState<string>(userAddress ? `${userAddress.street}, ${userAddress.city}` : '');
  const [isFlash30Min, setIsFlash30Min] = useState<boolean>(true);
  const [scheduledSlot, setScheduledSlot] = useState<string>('Today, 2:00 PM - 4:00 PM');
  const [isSearchingPro, setIsSearchingPro] = useState<boolean>(false);
  const [searchProgress, setSearchProgress] = useState<number>(0);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'tracking'>('details');
  const [showMapsPicker, setShowMapsPicker] = useState<boolean>(false);

  // Autocomplete state for address input in BookingModal
  const [addressPredictions, setAddressPredictions] = useState<Array<{ description: string; mainText: string; secondaryText: string }>>([]);
  const [isSearchingAutocomplete, setIsSearchingAutocomplete] = useState(false);
  const [showAutocompleteDropdown, setShowAutocompleteDropdown] = useState(false);

  useEffect(() => {
    if (!addressText || addressText.trim().length < 3) {
      setAddressPredictions([]);
      setShowAutocompleteDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingAutocomplete(true);
      try {
        const res = await fetch(`/api/location/autocomplete?input=${encodeURIComponent(addressText)}`);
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
  }, [addressText]);

  // Sync initial inputs if provided
  useEffect(() => {
    if (initialIssueTitle) setSelectedSubCategory(initialIssueTitle);
    if (initialIssueDesc) setCustomIssueText(initialIssueDesc);
  }, [initialIssueTitle, initialIssueDesc]);

  if (!isOpen || !service) return null;

  const currentCategorySubCats = service.subCategories || [];
  const selectedSubObj = currentCategorySubCats.find(s => s.title === selectedSubCategory);
  const basePrice = initialPrice || selectedSubObj?.estimatedPrice || currentCategorySubCats[0]?.estimatedPrice || 89;

  const handleCreateBooking = async () => {
    if (!isAuthenticated) {
      if (onOpenLoginModal) onOpenLoginModal();
      return;
    }

    setStep(3); // Radar matching step
    setIsSearchingPro(true);
    setSearchProgress(15);
    setSearchError(null);

    // Progressive bar animation
    const interval = setInterval(() => {
      setSearchProgress((prev) => {
        if (prev < 80) return prev + 15;
        return 85;
      });
    }, 250);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          customerName: user?.name || 'Customer',
          customerPhone: user?.phone || '+91 9876543210',
          serviceCategory: service.category,
          serviceTitle: selectedSubCategory || service.title,
          issueDescription: customIssueText || 'Standard ' + service.title,
          address: addressText,
          isFlash30Min,
          scheduledTime: isFlash30Min ? 'Instant 30-Min Flash Dispatch' : scheduledSlot,
          basePrice
        })
      });

      const data = await response.json();

      if (!response.ok) {
        clearInterval(interval);
        setSearchProgress(100);
        setIsSearchingPro(false);
        const busyMsg = data.error || "Our Pro is busy right now to fix issue at somewhere . Please try after some time.";
        setSearchError(busyMsg);
        return;
      }

      const newBooking: Booking = data;
      await saveBookingToFirebase(newBooking);

      clearInterval(interval);
      setSearchProgress(100);

      setTimeout(() => {
        setIsSearchingPro(false);
        setCreatedBooking(newBooking);
        onBookingCreated(newBooking);
        setStep(4); // Tracking screen
      }, 600);

    } catch (error) {
      clearInterval(interval);
      console.error('Error creating booking:', error);
      setIsSearchingPro(false);
      setSearchProgress(100);
      setSearchError("Our Pro is busy right now to fix issue at somewhere . Please try after some time.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden">

        {/* Header */}
        <div className="bg-gray-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-orange-500 text-white font-bold">
              <Zap className="w-5 h-5 fill-white" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400">
                Provio Real-Time Booking
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {service.title}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">

          {/* STEP 1: SELECT ISSUE & DETAILS */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-wider mb-2">
                  1. Select Common Issue or Service Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentCategorySubCats.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubCategory(sub.title)}
                      className={`p-3.5 rounded-2xl border text-left transition-all ${
                        selectedSubCategory === sub.title
                          ? 'border-orange-500 bg-orange-50/80 ring-2 ring-orange-200 text-gray-900 font-bold'
                          : 'border-gray-200 hover:border-orange-300 bg-white text-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900">{sub.title}</span>
                        <span className="text-xs font-black text-orange-600">${sub.estimatedPrice}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{sub.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-wider mb-2">
                  Specific Problem Notes (Optional)
                </label>
                <input
                  type="text"
                  value={customIssueText}
                  onChange={(e) => setCustomIssueText(e.target.value)}
                  placeholder="e.g. Needs repair before 5pm, outlet is near kitchen sink..."
                  className="w-full p-3.5 rounded-xl border border-gray-200 text-sm font-medium focus:border-orange-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="w-full py-4 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold text-base rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue to Location & Arrival</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: LOCATION & FLASH SCHEDULE */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-wider">
                    Service Address
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMapsPicker(true)}
                    className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200/60 cursor-pointer transition-colors"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Choose on Google Map</span>
                  </button>
                </div>
                <div className="relative flex items-center gap-2">
                  <div className="relative flex-1">
                    <MapPin className="w-5 h-5 text-orange-500 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      value={addressText}
                      onChange={(e) => setAddressText(e.target.value)}
                      placeholder="Type address for Google Maps suggestions..."
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-gray-200 text-sm font-bold text-gray-800 focus:border-orange-500 focus:outline-hidden"
                    />
                    {isSearchingAutocomplete && (
                      <div className="absolute right-3 top-3.5 text-orange-500">
                        <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                    )}

                    {/* Google Maps Autocomplete Suggestions Dropdown */}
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
                              setAddressText(pred.description || `${pred.mainText}, ${pred.secondaryText}`);
                              setShowAutocompleteDropdown(false);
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
                  <button
                    type="button"
                    onClick={() => setShowMapsPicker(true)}
                    className="py-3.5 px-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-orange-400" />
                    <span className="hidden sm:inline">Google Map</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-gray-400 uppercase tracking-wider mb-2">
                  Choose Arrival Option
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  {/* 30-Min Flash Option */}
                  <button
                    type="button"
                    onClick={() => setIsFlash30Min(true)}
                    className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden ${
                      isFlash30Min
                        ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-300'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-orange-600 font-extrabold text-sm">
                      <Zap className="w-4 h-4 fill-orange-500" />
                      <span>⚡ 30-Min Flash Arrival</span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 font-medium">
                      Guaranteed arrival in 30 mins or service is free.
                    </p>
                    <span className="inline-block mt-2 text-[10px] font-bold bg-orange-100 text-orange-800 px-2 py-0.5 rounded-md">
                      Most Popular
                    </span>
                  </button>

                  {/* Scheduled Slot Option */}
                  <button
                    type="button"
                    onClick={() => setIsFlash30Min(false)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      !isFlash30Min
                        ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-300'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-gray-900 font-bold text-sm">
                      <Clock className="w-4 h-4 text-gray-500" />
                      <span>📅 Schedule Later</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 font-medium">
                      Pick a future date & time slot convenient for you.
                    </p>
                  </button>
                </div>

                {!isFlash30Min && (
                  <div className="mt-3">
                    <select
                      value={scheduledSlot}
                      onChange={(e) => setScheduledSlot(e.target.value)}
                      className="w-full p-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-800"
                    >
                      <option>Today, 2:00 PM - 4:00 PM</option>
                      <option>Today, 5:00 PM - 7:00 PM</option>
                      <option>Tomorrow, 9:00 AM - 11:00 AM</option>
                      <option>Tomorrow, 1:00 PM - 3:00 PM</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Pricing Summary Box */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 border border-gray-200/80">
                <div className="flex justify-between text-xs text-gray-600 font-medium">
                  <span>Standard Labor & Inspection</span>
                  <span className="font-bold text-gray-900">${basePrice}</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-600 font-semibold">
                  <span>Diagnostic Fee (Promo Waived)</span>
                  <span className="font-bold text-emerald-600">$0</span>
                </div>
                <div className="flex justify-between text-xs text-orange-600 font-bold">
                  <span>30-Min Flash Dispatch Guarantee</span>
                  <span>Included ($0)</span>
                </div>
                <div className="border-t border-gray-200 pt-2 flex justify-between text-base font-extrabold text-gray-900">
                  <span>Estimated Total</span>
                  <span className="text-orange-600">${basePrice}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="py-3.5 px-5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-2xl transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleCreateBooking}
                  className="flex-1 py-3.5 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold text-base rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-5 h-5 fill-white" />
                  <span>Confirm & Dispatch Pro</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SEARCHING PRO RADAR & PROGRESS BAR ANIMATION */}
          {step === 3 && (
            <div className="py-8 px-4 flex flex-col items-center justify-center text-center space-y-6">
              {!searchError ? (
                <>
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full bg-orange-100 flex items-center justify-center animate-ping opacity-75 absolute inset-0"></div>
                    <div className="w-24 h-24 rounded-full bg-orange-500 flex items-center justify-center relative z-10 shadow-xl">
                      <Navigation className="w-10 h-10 text-white animate-bounce" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-2xl font-black text-gray-900">
                      Searching Online Database for Pros...
                    </h3>
                    <p className="text-sm text-gray-600 font-medium mt-1">
                      Checking live technician availability near <span className="font-bold">{addressText}</span>
                    </p>
                  </div>

                  {/* Progressive Bar */}
                  <div className="w-full max-w-md bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-2 text-left">
                    <div className="flex justify-between items-center text-xs font-bold text-gray-700">
                      <span>Database Pro Lookup</span>
                      <span className="text-orange-600 font-black">{searchProgress}%</span>
                    </div>

                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden p-0.5 border border-gray-300/60">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-300 ease-out shadow-xs"
                        style={{ width: `${searchProgress}%` }}
                      ></div>
                    </div>

                    <div className="text-[11px] font-semibold text-gray-500 flex items-center gap-2 pt-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500 shrink-0" />
                      <span>Matching active certified technicians from database...</span>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-2 bg-orange-50 border border-orange-200 text-orange-800 text-xs font-bold px-4 py-2 rounded-full">
                    <Zap className="w-4 h-4 text-orange-500" />
                    <span>30-Minute Flash Guarantee Active</span>
                  </div>
                </>
              ) : (
                <div className="space-y-6 max-w-md mx-auto animate-in zoom-in-95 duration-200">
                  <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
                    <AlertCircle className="w-10 h-10 text-amber-600" />
                  </div>

                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-3 py-1 rounded-md">
                      Technician Dispatch Status
                    </span>
                    <h3 className="text-xl font-extrabold text-gray-900 mt-2">
                      All Technicians Currently Busy
                    </h3>
                    
                    <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold leading-relaxed text-left flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <p>Our Pro is busy right now to fix issue at somewhere . Please try after some time.</p>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-xl transition-all"
                    >
                      Back to Location
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateBooking}
                      className="flex-1 py-3 px-4 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Retry Search</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: LIVE TRACKER & ASSIGNED TECHNICIAN */}
          {step === 4 && createdBooking && createdBooking.technician && (
            <div className="space-y-6 animate-in fade-in duration-300">

              {/* Status Header */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                      Booking Confirmed #{createdBooking.id}
                    </span>
                    <h4 className="text-sm font-extrabold text-emerald-950">
                      {createdBooking.technician.name} is En Route!
                    </h4>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-orange-600 block leading-tight">
                    12:00
                  </span>
                  <span className="text-[10px] font-bold text-gray-500 uppercase">
                    ETA Minutes
                  </span>
                </div>
              </div>

              {/* LIVE GOOGLE MAP TRACKING COMPONENT */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                  <span>REAL LIVE ACCURATE GOOGLE MAP TRACKING</span>
                  <span className="text-orange-600 font-bold text-[11px] font-mono">GPS Active</span>
                </div>
                <GoogleMapsTrackingMap booking={createdBooking} />
              </div>

              {/* Technician Card */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src={createdBooking.technician.avatar}
                    alt={createdBooking.technician.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-orange-500 shrink-0"
                  />
                  <div>
                    <h4 className="font-bold text-gray-900 text-base flex items-center gap-2">
                      <span>{createdBooking.technician.name}</span>
                      <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md uppercase">
                        Verified Pro
                      </span>
                    </h4>
                    <p className="text-xs font-semibold text-gray-500">
                      {createdBooking.technician.title} • {createdBooking.technician.phone}
                    </p>
                    <div className="flex items-center gap-1 mt-1 text-xs font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{createdBooking.technician.rating}</span>
                      <span className="text-gray-400 font-normal">({createdBooking.technician.reviewsCount} jobs)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                  <a
                    href={`tel:${createdBooking.technician.phone}`}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-orange-50 hover:bg-orange-100 text-orange-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                    title="Call Technician"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Pro</span>
                  </a>
                  
                  <WhatsAppButton
                    phone={createdBooking.technician.phone}
                    message={`Hello ${createdBooking.technician.name}, I am reaching out regarding my Provio service booking #${createdBooking.id} for ${createdBooking.serviceTitle}.`}
                    variant="compact"
                    label="WhatsApp Chat"
                    className="flex-1 sm:flex-initial"
                  />
                </div>
              </div>

              {/* Status Timeline */}
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200/70 space-y-3">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Live Dispatch Status
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-emerald-500"></div>
                    <span className="text-[10px] font-bold text-gray-900">Confirmed</span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-orange-500 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-orange-600">En Route</span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-gray-200"></div>
                    <span className="text-[10px] font-medium text-gray-400">Arrived</span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-gray-200"></div>
                    <span className="text-[10px] font-medium text-gray-400">Completed</span>
                  </div>
                </div>
              </div>

              {/* Vehicle & Address Info */}
              <div className="text-xs text-gray-600 space-y-1 bg-white p-3 rounded-xl border border-gray-100">
                <p><span className="font-bold text-gray-900">Vehicle:</span> {createdBooking.technician.vehicle}</p>
                <p><span className="font-bold text-gray-900">Address:</span> {createdBooking.address}</p>
                <p><span className="font-bold text-gray-900">Service:</span> {createdBooking.serviceTitle}</p>
              </div>

              <button
                onClick={onClose}
                className="w-full py-3.5 bg-gray-900 hover:bg-black text-white font-bold text-sm rounded-xl cursor-pointer"
              >
                Done / Keep Tracking in Profile
              </button>
            </div>
          )}

        </div>
      </div>

      {showMapsPicker && (
        <GoogleMapsLocationPickerModal
          initialAddressText={addressText}
          onSelectAddress={(addr) => {
            if (addr.street) {
              setAddressText(addr.street);
            }
          }}
          onClose={() => setShowMapsPicker(false)}
        />
      )}
    </div>
  );
};

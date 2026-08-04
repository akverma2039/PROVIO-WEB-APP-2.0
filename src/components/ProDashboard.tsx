import React, { useState, useEffect } from 'react';
import {
  Power, MapPin, Phone, User, CheckCircle2, Navigation, AlertTriangle,
  Clock, Check, X, ShieldCheck, Wrench, RefreshCw, Radio, Compass, MessageSquare, ExternalLink, LogOut
} from 'lucide-react';
import { ProProfile, Booking, BookingStatus } from '../types';
import {
  subscribeToBookingsFromFirebase,
  updateProOnlineStatusInFirebase,
  acceptBookingByPro,
  skipBookingByPro,
  updateBookingStatusByPro,
  subscribeToProProfile
} from '../lib/firebase';
import { calculateDistanceKm, isWithinRadius } from '../lib/distance';
import { WhatsAppButton } from './WhatsAppButton';

interface ProDashboardProps {
  proProfile: ProProfile;
  onLogout: () => void;
  onNavigateHome: () => void;
}

export const ProDashboard: React.FC<ProDashboardProps> = ({
  proProfile: initialProProfile,
  onLogout,
  onNavigateHome
}) => {
  const [pro, setPro] = useState<ProProfile>(initialProProfile);
  const [isOnline, setIsOnline] = useState<boolean>(initialProProfile.isOnline ?? true);
  const [proLocation, setProLocation] = useState<{ lat: number; lng: number }>({
    lat: initialProProfile.lat || 28.6139,
    lng: initialProProfile.lng || 77.2090
  });
  const [locationName, setLocationName] = useState<string>('Delhi NCR (Fetching GPS...)');
  const [isFetchingGps, setIsFetchingGps] = useState<boolean>(false);

  // Live Firestore Bookings
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [activeAcceptedBooking, setActiveAcceptedBooking] = useState<Booking | null>(null);

  // Subscribe to Pro profile updates in Firestore
  useEffect(() => {
    const unsub = subscribeToProProfile(pro.id, (updated) => {
      if (updated) {
        setPro(updated);
      }
    });
    return () => unsub();
  }, [pro.id]);

  // Fetch Pro Current Location via Browser Geolocation API
  const fetchProGPS = () => {
    setIsFetchingGps(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setProLocation({ lat, lng });

          // Update location in Firestore
          updateProOnlineStatusInFirebase(pro.id, isOnline, { lat, lng });

          // Reverse geocode via server proxy
          try {
            const res = await fetch(`/api/location/reverse-geocode?lat=${lat}&lng=${lng}`);
            if (res.ok) {
              const data = await res.json();
              if (data.formattedAddress) {
                setLocationName(data.formattedAddress);
              }
            }
          } catch (e) {
            console.warn('Pro reverse geocode error:', e);
            setLocationName(`GPS Fixed: (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
          } finally {
            setIsFetchingGps(false);
          }
        },
        (err) => {
          console.warn('Geolocation error:', err);
          setIsFetchingGps(false);
          setLocationName('Connaught Place, New Delhi (Default)');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setIsFetchingGps(false);
    }
  };

  useEffect(() => {
    fetchProGPS();
  }, []);

  // Handle Online/Offline toggle
  const handleToggleOnline = (newStatus: boolean) => {
    setIsOnline(newStatus);
    updateProOnlineStatusInFirebase(pro.id, newStatus, proLocation);
  };

  // Subscribe to Real-Time Bookings from Firestore
  useEffect(() => {
    const unsub = subscribeToBookingsFromFirebase((bookings) => {
      setAllBookings(bookings);

      // Check if pro has an active accepted booking in progress
      const active = bookings.find(
        (b) => (b.acceptedByProId === pro.id || b.technician?.id === pro.id) &&
               ['en_route', 'arrived', 'in_progress', 'assigned'].includes(b.status)
      );
      setActiveAcceptedBooking(active || null);
    });

    return () => unsub();
  }, [pro.id]);

  // Stream live GPS updates every 15s if Pro has active en-route booking
  useEffect(() => {
    if (!activeAcceptedBooking || activeAcceptedBooking.status === 'completed') return;

    const interval = setInterval(() => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setProLocation({ lat, lng });
          updateBookingStatusByPro(activeAcceptedBooking.id, pro.id, activeAcceptedBooking.status, { lat, lng });
        });
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [activeAcceptedBooking, pro.id]);

  // Filter incoming live booking requests:
  // 1. Pro is Online
  // 2. Booking status is 'searching' or 'assigned'
  // 3. Category matches Pro's selected service list (e.g. electrical/plumbing/appliance)
  // 4. Pro hasn't skipped this booking
  // 5. Customer location is WITHIN 7 KM RADIUS
  const liveBookingRequests = allBookings.filter((b) => {
    if (!isOnline) return false;
    if (activeAcceptedBooking) return false; // Hide new requests if pro is doing an active job
    if (b.status !== 'searching' && b.status !== 'assigned') return false;

    // Check service category match
    const proCatMap: { [key: string]: string[] } = {
      electrical: ['electrical', 'electrician'],
      plumbing: ['plumbing', 'plumber'],
      appliance: ['appliance', 'appliance repair']
    };

    const proServices = pro.services || [];
    const isCatMatch = proServices.length === 0 || proServices.some((s) => {
      const allowed = proCatMap[s] || [s];
      return allowed.includes(b.serviceCategory);
    });

    if (!isCatMatch) return false;

    // Check if skipped by this pro
    if (b.skippedByProIds && b.skippedByProIds.includes(pro.id)) {
      return false;
    }

    // Check 7 KM Radius constraint
    const distanceKm = calculateDistanceKm(
      proLocation.lat,
      proLocation.lng,
      b.customerLat || 28.6139,
      b.customerLng || 77.2090
    );

    return distanceKm <= 7.0;
  });

  // Handle Accept
  const handleAcceptBooking = async (b: Booking) => {
    await acceptBookingByPro(b.id, pro);
  };

  // Handle Skip
  const handleSkipBooking = async (b: Booking) => {
    await skipBookingByPro(b.id, pro.id);
  };

  // Handle Status updates on active job
  const handleUpdateStatus = async (newStatus: BookingStatus) => {
    if (!activeAcceptedBooking) return;
    await updateBookingStatusByPro(activeAcceptedBooking.id, pro.id, newStatus, proLocation);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-orange-500 selection:text-white">
      
      {/* Top Navigation Bar (Light Mode) */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer group" onClick={onNavigateHome}>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white font-black text-lg sm:text-xl shadow-md shadow-orange-500/20 font-['Space_Grotesk',sans-serif] group-hover:scale-105 transition-transform shrink-0">
              P
            </div>
            <div>
              <div className="text-sm sm:text-base font-black tracking-tight text-slate-900 flex items-center gap-1.5 font-['Space_Grotesk',sans-serif]">
                <span>Pro Partner</span>
                <span className="text-[9px] sm:text-[10px] font-black bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-md uppercase tracking-wide">
                  LIVE
                </span>
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                <span>Hi,</span>
                <span className="text-slate-900 font-bold truncate max-w-[100px] sm:max-w-none">{pro.name || 'Technician'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Online / Offline Toggle Switch */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 bg-slate-100 border border-slate-200/90 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl shadow-xs">
              <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider font-['Space_Grotesk',sans-serif] ${
                isOnline ? 'text-emerald-700' : 'text-slate-500'
              }`}>
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
              <button
                type="button"
                onClick={() => handleToggleOnline(!isOnline)}
                className={`w-10 sm:w-11 h-5 sm:h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                  isOnline ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-white shadow-md transition-transform ${
                  isOnline ? 'translate-x-5' : 'translate-x-0'
                }`} />
              </button>
            </div>

            <button
              onClick={onLogout}
              className="text-[11px] sm:text-xs font-bold text-slate-600 hover:text-red-600 transition-colors border border-slate-200 sm:border-none px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer flex items-center gap-1"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500 sm:hidden" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-7 flex-1 w-full space-y-4 sm:space-y-6 pb-24 sm:pb-12">
        
        {/* Location & Service Zone Banner (Light Mode) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center shrink-0">
              <Compass className={`w-5 h-5 ${isFetchingGps ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 font-['Space_Grotesk',sans-serif] flex items-center gap-2">
                <span>CURRENT PRO GPS LOCATION</span>
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-[10px]">
                  7 KM RADIUS ACTIVE
                </span>
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 truncate max-w-xl">
                {locationName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchProGPS}
            disabled={isFetchingGps}
            className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isFetchingGps ? 'animate-spin' : ''}`} />
            <span>Update GPS</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          
          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Services Served</div>
            <div className="text-sm font-bold text-orange-600 mt-1 capitalize flex flex-wrap gap-1">
              {pro.services?.map(s => (
                <span key={s} className="bg-orange-50 border border-orange-200 text-orange-700 px-2 py-0.5 rounded-md text-[11px] font-bold">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Completed Jobs</div>
            <div className="text-2xl font-black text-emerald-600 mt-1 font-['Space_Grotesk',sans-serif]">
              {pro.completedJobsCount || 0}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Skipped Jobs</div>
            <div className="text-2xl font-black text-slate-500 mt-1 font-['Space_Grotesk',sans-serif]">
              {pro.skippedJobsCount || 0}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Operating Zone</div>
            <div className="text-sm font-bold text-amber-600 mt-1">
              Max 7.0 KM
            </div>
          </div>

        </div>

        {/* ACTIVE ACCEPTED JOB SECTION (Light Mode) */}
        {activeAcceptedBooking && (
          <div className="bg-emerald-50/70 border-2 border-emerald-400/80 rounded-3xl p-6 shadow-md space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-emerald-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black animate-pulse shadow-md shadow-emerald-600/20">
                  <Navigation className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black uppercase text-emerald-800 tracking-wider font-['Space_Grotesk',sans-serif] flex items-center gap-2">
                    <span>ACTIVE ACCEPTED JOB</span>
                    <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-md text-[10px] font-black uppercase shadow-xs">
                      {activeAcceptedBooking.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {activeAcceptedBooking.serviceTitle}
                  </h3>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500">Ref ID: <span className="font-bold text-slate-900">{activeAcceptedBooking.id}</span></div>
                <div className="text-xs font-bold text-emerald-700">Customer Location within 7 KM</div>
              </div>
            </div>

            {/* Customer Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4.5 rounded-2xl border border-emerald-200/90 shadow-xs">
              <div className="space-y-3">
                <div className="text-[11px] text-slate-500 font-black uppercase tracking-wider font-['Space_Grotesk',sans-serif]">Customer Contact</div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>{activeAcceptedBooking.customerName || 'Customer'}</span>
                </div>
                <div className="text-xs font-bold text-slate-700 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{activeAcceptedBooking.customerPhone || 'Not provided'}</span>
                </div>

                {/* Direct Action Buttons for Pro to contact Customer */}
                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={`tel:${activeAcceptedBooking.customerPhone}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-orange-50 hover:bg-orange-100 text-orange-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Customer</span>
                  </a>

                  <WhatsAppButton
                    phone={activeAcceptedBooking.customerPhone}
                    message={`Hello ${activeAcceptedBooking.customerName}, I am your Provio Pro technician (${pro.name}). I am en-route for your service booking #${activeAcceptedBooking.id}.`}
                    variant="compact"
                    label="WhatsApp Customer"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] text-slate-500 font-black uppercase tracking-wider font-['Space_Grotesk',sans-serif]">Service Address & Details</div>
                <div className="text-xs font-medium text-slate-800 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    {activeAcceptedBooking.flatHouseNo && (
                      <span className="text-orange-700 font-bold block">Flat/House: {activeAcceptedBooking.flatHouseNo}</span>
                    )}
                    {activeAcceptedBooking.landmark && (
                      <span className="text-slate-600 font-semibold block">Landmark: {activeAcceptedBooking.landmark}</span>
                    )}
                    <span>{activeAcceptedBooking.address}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Issue Description */}
            <div className="bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Requested Issue Details</div>
              <p className="text-xs font-medium text-slate-700 leading-relaxed">
                "{activeAcceptedBooking.issueDescription}"
              </p>
            </div>

            {/* Google Maps Directions Action */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs">
              <div className="flex items-center gap-3">
                <MapPin className="w-6 h-6 text-orange-600" />
                <div>
                  <div className="text-xs font-bold text-slate-900">Google Maps Navigation</div>
                  <div className="text-[11px] text-slate-500 font-medium">Live turn-by-turn directions to customer doorstep</div>
                </div>
              </div>
              
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(activeAcceptedBooking.address)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-5 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-orange-600/20"
              >
                <span>Open in Google Maps App</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {/* Job Lifecycle Actions */}
            <div className="pt-2 border-t border-emerald-200 space-y-3">
              <div className="text-xs font-black uppercase text-slate-600 tracking-wider font-['Space_Grotesk',sans-serif]">
                Update Status to Customer (Real-Time Live Tracking Sync)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus('en_route')}
                  className={`py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    activeAcceptedBooking.status === 'en_route'
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Navigation className="w-4 h-4" />
                  <span>1. On the Way</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdateStatus('arrived')}
                  className={`py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    activeAcceptedBooking.status === 'arrived'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>2. Arrived at Site</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdateStatus('completed')}
                  className="py-3 px-4 rounded-xl font-black text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>3. Complete Job</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* OFFLINE STATE MESSAGE (Light Mode) */}
        {!isOnline && (
          <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
              <Power className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="text-xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
                You Are Currently Offline
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                Toggle your Online switch to start receiving real-time live customer booking requests within your 7 km local operating radius!
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleOnline(true)}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-emerald-600/20 cursor-pointer transition-all font-['Space_Grotesk',sans-serif]"
            >
              Go Online Now
            </button>
          </div>
        )}

        {/* ONLINE STATE: LIVE BOOKING REQUESTS STREAM (Light Mode) */}
        {isOnline && !activeAcceptedBooking && (
          <div className="space-y-4">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                <h2 className="text-sm sm:text-base font-black text-slate-900 font-['Space_Grotesk',sans-serif] uppercase tracking-wider">
                  Live Customer Booking Requests ({liveBookingRequests.length})
                </h2>
              </div>
              <span className="text-xs text-slate-500 font-bold">Within 7.0 KM Radius Only</span>
            </div>

            {liveBookingRequests.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center mx-auto">
                  <Radio className="w-6 h-6 animate-pulse text-orange-600" />
                </div>
                <div className="text-sm font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                  Listening for nearby customer requests...
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium leading-relaxed">
                  New customer bookings within your 7 km operating zone will automatically appear here with instant sound and Skip / Accept actions.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {liveBookingRequests.map((req) => {
                  const dist = calculateDistanceKm(
                    proLocation.lat,
                    proLocation.lng,
                    req.customerLat || 28.6139,
                    req.customerLng || 77.2090
                  );

                  return (
                    <div
                      key={req.id}
                      className="bg-white border border-slate-200/90 hover:border-orange-300 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all space-y-4 animate-in slide-in-from-bottom-2 duration-200"
                    >
                      {/* Top Bar: Service title & Distance */}
                      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <div className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-800 border border-orange-200 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider mb-1">
                            <span>{req.serviceCategory}</span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                            {req.serviceTitle}
                          </h3>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold">
                            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{dist} KM away</span>
                          </span>
                          <div className="text-[10px] text-slate-500 mt-1 font-medium">Within 7 KM Limit</div>
                        </div>
                      </div>

                      {/* Customer Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
                        <div>
                          <span className="text-slate-500 font-black block text-[10px] uppercase font-['Space_Grotesk',sans-serif]">Customer Name & Contact</span>
                          <span className="text-slate-900 font-bold text-sm block mt-0.5">{req.customerName || 'Customer'}</span>
                          <span className="text-slate-600 font-medium block mt-0.5">{req.customerPhone || 'Phone hidden until accepted'}</span>
                        </div>

                        <div>
                          <span className="text-slate-500 font-black block text-[10px] uppercase font-['Space_Grotesk',sans-serif]">Full Address</span>
                          {req.flatHouseNo && (
                            <span className="text-orange-700 font-bold block mt-0.5">Flat/House: {req.flatHouseNo}</span>
                          )}
                          <span className="text-slate-700 font-medium block line-clamp-2 mt-0.5">{req.address}</span>
                        </div>
                      </div>

                      {/* Issue Description */}
                      <div className="text-xs text-slate-700 bg-slate-50/60 p-3 rounded-xl border border-slate-200/80">
                        <span className="text-slate-500 font-bold block text-[10px] uppercase mb-0.5 font-['Space_Grotesk',sans-serif]">Issue Description</span>
                        "{req.issueDescription}"
                      </div>

                      {/* CTA Buttons (Skip in Light Red, Accept in Green) */}
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        
                        {/* SKIP CTA BUTTON (Light red background) */}
                        <button
                          type="button"
                          onClick={() => handleSkipBooking(req)}
                          className="w-full py-3 rounded-xl font-bold text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 flex items-center justify-center gap-2 cursor-pointer transition-all font-['Space_Grotesk',sans-serif]"
                        >
                          <X className="w-4 h-4" />
                          <span>SKIP JOB</span>
                        </button>

                        {/* ACCEPT CTA BUTTON (Green background) */}
                        <button
                          type="button"
                          onClick={() => handleAcceptBooking(req)}
                          className="w-full py-3 rounded-xl font-black text-xs bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer transition-all font-['Space_Grotesk',sans-serif]"
                        >
                          <Check className="w-4 h-4" />
                          <span>ACCEPT JOB</span>
                        </button>

                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

      </main>

    </div>
  );
};

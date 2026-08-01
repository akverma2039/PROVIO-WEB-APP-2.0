import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Target, User, Menu, X, Clock, LogIn, Loader2, ChevronDown, Compass, Check, Map as MapIcon } from 'lucide-react';
import { UserProfile, SavedAddress } from '../types';
import { GoogleMapsLocationPickerModal } from './GoogleMapsLocationPicker';

interface NavbarProps {
  user: UserProfile | null;
  selectedAddress?: SavedAddress | null;
  isAuthenticated?: boolean;
  onSelectAddress: (address: SavedAddress) => void;
  onOpenProfile: (initialTab?: 'bookings' | 'addresses' | 'payments') => void;
  onOpenLoginModal: () => void;
  activeBookingCount: number;
  onGoHome?: () => void;
  onNavigateToProPartner?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  selectedAddress,
  isAuthenticated = false,
  onSelectAddress,
  onOpenProfile,
  onOpenLoginModal,
  activeBookingCount,
  onGoHome,
  onNavigateToProPartner
}) => {
  const [isLocationMenuOpen, setIsLocationMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [customLocationInput, setCustomLocationInput] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [locationMethod, setLocationMethod] = useState<'gps' | 'manual' | 'ip'>('gps');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLocationMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [accuracyRadius, setAccuracyRadius] = useState<number | null>(null);
  const [accuracyPercent, setAccuracyPercent] = useState<number>(95);
  const [showMapsPicker, setShowMapsPicker] = useState<boolean>(false);

  // Automatically fetch user's REAL current location on mount using Google Maps & Geocoding APIs
  const fetchRealLocation = async () => {
    setIsLocating(true);
    setLocationMethod('gps');

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          const radiusMeters = Math.round(accuracy || 12);
          setAccuracyRadius(radiusMeters);

          // Calculate high-precision confidence rating (92% - 99%)
          const calcPercent = radiusMeters < 15 ? 99 : radiusMeters < 30 ? 98 : radiusMeters < 60 ? 96 : radiusMeters < 100 ? 94 : 90;
          setAccuracyPercent(calcPercent);

          // Strategy 1: Secure Server Proxy Endpoint (prevents CORS and secures key)
          try {
            const proxyRes = await fetch(`/api/location/reverse-geocode?lat=${latitude}&lng=${longitude}`);
            if (proxyRes.ok) {
              const data = await proxyRes.json();
              if (data.formattedAddress) {
                const parts = data.formattedAddress.split(',');
                const shortAddress = parts.slice(0, 3).join(',').trim();
                setCustomLocationInput(shortAddress);
                setIsLocating(false);
                return;
              }
            }
          } catch (gErr) {
            console.warn('Secure proxy reverse geocoding failed, trying fallback:', gErr);
          }

          // Strategy 2: OpenStreetMap Nominatim High-Accuracy Geocoding (Zoom 18 = Building/House level)
          try {
            const nomRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
              { headers: { 'User-Agent': 'ProvioApp/1.0' } }
            );
            if (nomRes.ok) {
              const nomData = await nomRes.json();
              if (nomData && nomData.address) {
                const addr = nomData.address;
                const buildingNumber = addr.house_number || addr.building || '';
                const road = addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood || '';
                const neighborhood = addr.suburb || addr.neighbourhood || addr.residential || addr.city_district || '';
                const city = addr.city || addr.town || addr.village || addr.county || '';

                if (buildingNumber && road && city) {
                  setCustomLocationInput(`${buildingNumber} ${road}, ${city}`);
                } else if (road && neighborhood) {
                  setCustomLocationInput(`${road}, ${neighborhood}`);
                } else if (road && city) {
                  setCustomLocationInput(`${road}, ${city}`);
                } else if (city) {
                  setCustomLocationInput(`${city}`);
                } else if (nomData.display_name) {
                  const parts = nomData.display_name.split(',');
                  setCustomLocationInput(parts.slice(0, 2).join(',').trim());
                }
                setIsLocating(false);
                return;
              }
            }
          } catch (nomErr) {
            console.warn('Nominatim geocode failed, trying BigDataCloud:', nomErr);
          }

          // Strategy 3: BigDataCloud Reverse Geocoding
          try {
            const res = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            );
            if (res.ok) {
              const data = await res.json();
              const neighborhood = data.locality || data.localityInfo?.administrative?.[3]?.name;
              const city = data.city || data.principalSubdivision;
              if (neighborhood && city && neighborhood !== city) {
                setCustomLocationInput(`${neighborhood}, ${city}`);
              } else if (city) {
                setCustomLocationInput(`${city}, ${data.countryCode || ''}`);
              } else {
                setCustomLocationInput(`${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`);
              }
              setIsLocating(false);
              return;
            }
          } catch (err) {
            console.warn('Reverse geocode fetch error:', err);
          }

          // GPS coordinates fallback with 4-decimal high precision
          setCustomLocationInput(`Lat ${latitude.toFixed(4)}, Lon ${longitude.toFixed(4)}`);
          setIsLocating(false);
        },
        async (error) => {
          console.warn('GPS location permission denied or error, checking IP location:', error);
          setLocationMethod('ip');
          setAccuracyPercent(75);
          try {
            const ipRes = await fetch('https://ipapi.co/json/').then((r) => r.json());
            if (ipRes && ipRes.city) {
              setCustomLocationInput(`${ipRes.city}, ${ipRes.region_code || ipRes.country_code || ''}`);
              setIsLocating(false);
              return;
            }
          } catch (ipErr) {
            console.warn('IP geocode error:', ipErr);
          }
          setCustomLocationInput('New Delhi, DL');
          setIsLocating(false);
        },
        // Enable maximum accuracy, force fresh satellite/cellular fix, 15 second timeout
        { timeout: 15000, enableHighAccuracy: true, maximumAge: 0 }
      );
    } else {
      setLocationMethod('ip');
      setAccuracyPercent(70);
      try {
        const ipRes = await fetch('https://ipapi.co/json/').then((r) => r.json());
        if (ipRes && ipRes.city) {
          setCustomLocationInput(`${ipRes.city}, ${ipRes.region_code || ipRes.country_code || ''}`);
        } else {
          setCustomLocationInput('New Delhi, DL');
        }
      } catch (e) {
        setCustomLocationInput('New Delhi, DL');
      }
      setIsLocating(false);
    }
  };

  useEffect(() => {
    fetchRealLocation();
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-2xs transition-all font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">

        {/* Brand Logo: ALL CAPS PROVIO */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onGoHome && onGoHome()}
            className="flex items-center gap-1.5 group cursor-pointer border-none bg-transparent"
          >
            <span className="text-3xl font-black tracking-tight font-sans">
              <span className="text-[#0F172A] group-hover:text-black transition-colors uppercase">PRO</span>
              <span className="text-orange-500 uppercase">VIO</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
          </button>
        </div>

        {/* Real Location Widget (Center) - Premium Swiggy/Uber Style Bar */}
        <div className="relative hidden md:flex items-center flex-1 max-w-md" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsLocationMenuOpen(!isLocationMenuOpen)}
            className={`w-full flex items-center justify-between bg-slate-50 hover:bg-slate-100/80 border transition-all rounded-2xl px-4 py-2 text-left cursor-pointer group shadow-2xs ${
              isLocationMenuOpen ? 'border-orange-500 ring-2 ring-orange-100 bg-white' : 'border-slate-200/90'
            }`}
          >
            <div className="flex items-center gap-3 truncate pr-2">
              <div className="relative shrink-0 flex items-center justify-center">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  isLocating ? 'bg-orange-100 text-orange-600' : 'bg-orange-500 text-white shadow-xs'
                }`}>
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                </div>
                {locationMethod === 'gps' && !isLocating && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                )}
              </div>

              <div className="truncate">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-['Space_Grotesk',sans-serif]">
                    SERVICE LOCATION
                  </span>
                  {locationMethod === 'gps' && !isLocating && (
                    <span className="bg-emerald-50 text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.2 rounded-md border border-emerald-200/80 uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      GPS Active
                    </span>
                  )}
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate group-hover:text-orange-600 transition-colors font-['Outfit',sans-serif]">
                  {isLocating ? 'Acquiring GPS position...' : customLocationInput || 'Select your location'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  fetchRealLocation();
                }}
                title="Refresh Real Current GPS Location"
                className="p-1.5 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
              >
                <Compass className={`w-4 h-4 ${isLocating ? 'animate-spin text-orange-500' : ''}`} />
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isLocationMenuOpen ? 'rotate-180 text-orange-500' : ''}`} />
            </div>
          </button>

          {/* Premium Clean Location Popover Drawer */}
          {isLocationMenuOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-2xl border border-slate-100/80 p-4 z-50 animate-in fade-in slide-in-from-top-3 duration-200">

              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase font-['Space_Grotesk',sans-serif]">
                  Location Settings
                </span>
                <span className="text-[10px] font-extrabold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200/60 font-['Space_Grotesk',sans-serif]">
                  30-Min Service Radius
                </span>
              </div>

              {/* Instant Auto GPS Button */}
              <button
                type="button"
                onClick={() => {
                  fetchRealLocation();
                  setIsLocationMenuOpen(false);
                }}
                disabled={isLocating}
                className="w-full text-left p-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl flex items-center justify-between shadow-md transition-all cursor-pointer group active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                    {isLocating ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Target className="w-5 h-5 stroke-[2.5]" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white font-['Outfit',sans-serif] flex items-center gap-2">
                      <span>Auto-Detect Live Location</span>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-black px-1.5 py-0.5 rounded-md">
                        GPS Active
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium mt-0.5">
                      {isLocating
                        ? 'Fetching high-precision GPS coordinates...'
                        : `Google Geocoding & High-Accuracy GPS ${accuracyRadius ? `(±${accuracyRadius}m radius)` : '(Building Level)'}`}
                    </div>
                  </div>
                </div>
                <div className="bg-white/10 group-hover:bg-orange-500 text-white p-2 rounded-xl transition-colors">
                  <Compass className="w-4 h-4" />
                </div>
              </button>

              {/* Manual Location Input Box */}
              <div className="mt-3 space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest font-['Space_Grotesk',sans-serif]">
                    Or Search / Pick on Map
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLocationMenuOpen(false);
                      setShowMapsPicker(true);
                    }}
                    className="text-[11px] font-extrabold text-orange-600 hover:text-orange-700 flex items-center gap-1 bg-orange-50 px-2 py-0.5 rounded-md cursor-pointer border border-orange-200/60"
                  >
                    <MapIcon className="w-3 h-3" />
                    <span>Google Map Picker</span>
                  </button>
                </div>

                <div className="relative flex items-center">
                  <MapPin className="w-4 h-4 text-orange-500 absolute left-3.5" />
                  <input
                    type="text"
                    value={customLocationInput}
                    onChange={(e) => {
                      setCustomLocationInput(e.target.value);
                      setLocationMethod('manual');
                    }}
                    placeholder="e.g. Connaught Place, New Delhi"
                    className="w-full pl-9 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-orange-500 focus:bg-white transition-all font-['Outfit',sans-serif]"
                  />
                  <button
                    type="button"
                    onClick={() => setIsLocationMenuOpen(false)}
                    className="absolute right-2 px-2.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-extrabold rounded-lg transition-colors cursor-pointer"
                  >
                    Set
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">

          {/* Active Bookings Counter Badge */}
          {activeBookingCount > 0 && (
            <button
              onClick={() => onOpenProfile('bookings')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0F172A] text-white text-xs font-extrabold hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
            >
              <Clock className="w-3.5 h-3.5 text-orange-400" />
              <span>{activeBookingCount} Active Booking</span>
            </button>
          )}

          {/* Pro Partner Portal Link */}
          {onNavigateToProPartner && (
            <button
              onClick={onNavigateToProPartner}
              className="hidden lg:flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 hover:bg-orange-50 text-slate-800 hover:text-orange-600 font-extrabold text-xs transition-colors cursor-pointer border border-slate-200"
            >
              <span className="text-orange-500 font-black">PRO</span>
              <span>Partner Portal</span>
            </button>
          )}

          {/* My Account or Login CTA Button */}
          {isAuthenticated ? (
            <button
              onClick={() => onOpenProfile('bookings')}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-black text-white font-bold text-xs shadow-md transition-all cursor-pointer border border-slate-700"
            >
              <User className="w-4 h-4 text-orange-400" />
              <span>My Account</span>
            </button>
          ) : (
            <button
              onClick={onOpenLoginModal}
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md hover:shadow-lg shadow-orange-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>
          )}

          {/* Mobile menu trigger */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-slate-700 hover:text-slate-900 rounded-xl bg-slate-50 md:hidden cursor-pointer"
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 animate-in slide-in-from-top duration-150 shadow-xl">
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-['Space_Grotesk',sans-serif]">
                Your Service Location
              </label>
              {locationMethod === 'gps' && (
                <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  GPS Active
                </span>
              )}
            </div>
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5">
              <MapPin className="w-4 h-4 text-orange-500 mr-2 shrink-0" />
              <input
                type="text"
                value={customLocationInput}
                onChange={(e) => setCustomLocationInput(e.target.value)}
                placeholder="Enter address or city..."
                className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden font-bold"
              />
              <button
                onClick={fetchRealLocation}
                disabled={isLocating}
                className="text-orange-500 p-1.5 hover:bg-orange-50 rounded-xl transition-colors cursor-pointer"
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                ) : (
                  <Target className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={() => {
                onOpenLoginModal();
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-500 text-white font-bold text-xs shadow-md"
            >
              <LogIn className="w-4 h-4" />
              <span>Login / Signup</span>
            </button>
            <button
              onClick={() => {
                onOpenProfile('bookings');
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0F172A] text-white font-bold text-xs"
            >
              <User className="w-4 h-4" />
              <span>My Profile</span>
            </button>
          </div>
        </div>
      )}
      {showMapsPicker && (
        <GoogleMapsLocationPickerModal
          initialAddressText={customLocationInput}
          onSelectAddress={(addr) => {
            if (addr.street) {
              setCustomLocationInput(addr.street);
              setLocationMethod('manual');
            }
          }}
          onClose={() => setShowMapsPicker(false)}
        />
      )}
    </header>
  );
};


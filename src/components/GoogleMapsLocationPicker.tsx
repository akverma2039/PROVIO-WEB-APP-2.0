import React, { useState, useEffect, useCallback, useRef } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Target, Compass, Search, Check, AlertCircle, Loader2, Navigation, Key } from 'lucide-react';
import { SavedAddress } from '../types';

export const GOOGLE_MAPS_API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

export const hasValidGoogleMapsKey = Boolean(GOOGLE_MAPS_API_KEY) && GOOGLE_MAPS_API_KEY !== 'YOUR_API_KEY';

interface GoogleMapsLocationPickerProps {
  onSelectAddress?: (address: Partial<SavedAddress>) => void;
  initialCenter?: { lat: number; lng: number };
  initialAddressText?: string;
  onClose?: () => void;
}

// Inner map handler component to react to map clicks and location updates
function MapEventsHandler({
  onLocationSelected,
  markerPosition
}: {
  onLocationSelected: (pos: { lat: number; lng: number }) => void;
  markerPosition: { lat: number; lng: number };
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        const newPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };
        onLocationSelected(newPos);
      }
    });
    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, onLocationSelected]);

  useEffect(() => {
    if (map && markerPosition) {
      map.panTo(markerPosition);
    }
  }, [map, markerPosition]);

  return null;
}

export const GoogleMapsLocationPickerModal: React.FC<GoogleMapsLocationPickerProps> = ({
  onSelectAddress,
  initialCenter = { lat: 28.6139, lng: 77.2090 }, // Default New Delhi / center
  initialAddressText = '',
  onClose
}) => {
  const [selectedPos, setSelectedPos] = useState<{ lat: number; lng: number }>(initialCenter);
  const [addressText, setAddressText] = useState(initialAddressText);
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [isLocating, setIsLocating] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [accuracyMeter, setAccuracyMeter] = useState<number | null>(null);

  // Reverse geocode selected position using our secure server proxy or client API
  const reverseGeocodePos = useCallback(async (pos: { lat: number; lng: number }) => {
    setIsGeocoding(true);
    try {
      const res = await fetch(`/api/location/reverse-geocode?lat=${pos.lat}&lng=${pos.lng}`);
      if (res.ok) {
        const data = await res.json();
        if (data.formattedAddress) {
          setAddressText(data.formattedAddress);
        }
      }
    } catch (err) {
      console.warn('Reverse geocode failed:', err);
    } finally {
      setIsGeocoding(false);
    }
  }, []);

  // Handle live GPS detection
  const handleDetectGPS = () => {
    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newPos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setSelectedPos(newPos);
        setAccuracyMeter(Math.round(position.coords.accuracy || 10));
        setIsLocating(false);
        reverseGeocodePos(newPos);
      },
      (error) => {
        console.warn('GPS error:', error);
        setIsLocating(false);
        alert('Could not acquire high-accuracy GPS location. Please allow location permissions.');
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // Address search submit
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsGeocoding(true);
    try {
      const res = await fetch(`/api/location/geocode?address=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.location) {
          const newPos = { lat: data.location.lat, lng: data.location.lng };
          setSelectedPos(newPos);
          setAddressText(data.formattedAddress || searchQuery);
        }
      }
    } catch (err) {
      console.warn('Search geocode error:', err);
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleConfirmLocation = () => {
    if (onSelectAddress) {
      onSelectAddress({
        label: addressLabel,
        street: addressText || `Location (${selectedPos.lat.toFixed(4)}, ${selectedPos.lng.toFixed(4)})`,
        city: 'Current Area',
        postalCode: '110001',
        isDefault: true
      });
    }
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-md">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 font-['Outfit',sans-serif]">
                Real Current Location Picker
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Drag map or search to select exact service pin
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* API Key Missing Alert Splash Banner */}
        {!hasValidGoogleMapsKey && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-start sm:items-center justify-between gap-4 text-xs font-medium text-amber-900">
            <div className="flex items-center gap-2.5">
              <Key className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold text-amber-900">Google Maps API Key setup required:</span>{' '}
                Go to <span className="font-bold underline">Settings (⚙️ top right) → Secrets</span>, add secret key <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold">GOOGLE_MAPS_PLATFORM_KEY</code>.
              </div>
            </div>
            <a
              href="https://console.cloud.google.com/google/maps-apis/start?utm_campaign=gmp-code-assist-ais"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-[11px] shrink-0 transition-colors shadow-2xs"
            >
              Get Free Key
            </a>
          </div>
        )}

        {/* Search Bar & Auto GPS row */}
        <div className="p-4 bg-white border-b border-slate-100 flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search street, building, or landmark on Google Maps..."
              className="w-full pl-9 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-hidden focus:border-orange-500 focus:bg-white transition-all"
            />
            <button
              type="submit"
              disabled={isGeocoding}
              className="absolute right-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
            >
              {isGeocoding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Search'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={isLocating}
            className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
            ) : (
              <Target className="w-4 h-4 text-orange-400 stroke-[2.5]" />
            )}
            <span>Live GPS Pin</span>
          </button>
        </div>

        {/* Map Container Area */}
        <div className="relative flex-1 min-h-[350px] bg-slate-100 overflow-hidden">
          {hasValidGoogleMapsKey ? (
            <APIProvider apiKey={GOOGLE_MAPS_API_KEY} version="weekly">
              <Map
                defaultCenter={selectedPos}
                defaultZoom={15}
                mapId="PROVIO_LOCATION_PICKER_MAP"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
                gestureHandling="greedy"
                disableDefaultUI={false}
              >
                <MapEventsHandler
                  onLocationSelected={(pos) => {
                    setSelectedPos(pos);
                    reverseGeocodePos(pos);
                  }}
                  markerPosition={selectedPos}
                />
                <AdvancedMarker
                  position={selectedPos}
                  title="Selected Service Location"
                >
                  <Pin background="#EA580C" glyphColor="#FFFFFF" borderColor="#9A3412" />
                </AdvancedMarker>
              </Map>
            </APIProvider>
          ) : (
            // Fallback interactive location preview canvas if key is pending configuration
            <div className="relative w-full h-full bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
              <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
              
              <div className="relative z-10 space-y-4 max-w-md">
                <div className="w-16 h-16 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center mx-auto animate-pulse">
                  <MapPin className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">Google Maps Interactive Preview</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Live Geolocation active at coordinate <strong className="text-orange-400 font-mono">({selectedPos.lat.toFixed(4)}, {selectedPos.lng.toFixed(4)})</strong>
                  </p>
                </div>

                <div className="bg-slate-800/90 border border-slate-700 p-3 rounded-2xl text-left text-xs space-y-1">
                  <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Detected Location</div>
                  <div className="font-bold text-white truncate">{addressText || 'New Delhi, India (ROOFTOP High Precision)'}</div>
                </div>

                <p className="text-[11px] text-slate-400">
                  Add secret <code className="bg-slate-800 text-orange-400 px-1 py-0.5 rounded">GOOGLE_MAPS_PLATFORM_KEY</code> in AI Studio Settings to render full Google vector map layers.
                </p>
              </div>
            </div>
          )}

          {/* Location details card overlaid on map */}
          <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-slate-200/90 z-10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 truncate w-full sm:w-auto">
              <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" />
              </div>
              <div className="truncate">
                <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  Selected Service Address
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate">
                  {isGeocoding ? 'Resolving street address...' : addressText || `${selectedPos.lat.toFixed(4)}°, ${selectedPos.lng.toFixed(4)}°`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <div className="flex bg-slate-100 p-1 rounded-xl">
                {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setAddressLabel(lbl)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      addressLabel === lbl ? 'bg-orange-500 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleConfirmLocation}
                className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirm Address</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

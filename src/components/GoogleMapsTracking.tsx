import React, { useEffect, useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { Navigation, User, Clock, ShieldCheck, MapPin, Key } from 'lucide-react';
import { Booking } from '../types';
import { GOOGLE_MAPS_API_KEY, hasValidGoogleMapsKey } from './GoogleMapsLocationPicker';

interface GoogleMapsTrackingProps {
  booking: Booking;
}

export const GoogleMapsTrackingMap: React.FC<GoogleMapsTrackingProps> = ({ booking }) => {
  // Coordinates for customer address and technician
  const userPos = { lat: 28.6139, lng: 77.2090 };
  // Technician offset slightly to simulate live en-route position
  const [techPos, setTechPos] = useState({ lat: 28.6250, lng: 77.2180 });

  // Simulate subtle tech movement along route
  useEffect(() => {
    const interval = setInterval(() => {
      setTechPos((prev) => ({
        lat: prev.lat > userPos.lat ? prev.lat - 0.0004 : prev.lat,
        lng: prev.lng > userPos.lng ? prev.lng - 0.0003 : prev.lng
      }));
    }, 4000);

    return () => clearInterval(interval);
  }, [userPos.lat, userPos.lng]);

  const centerPos = {
    lat: (userPos.lat + techPos.lat) / 2,
    lng: (userPos.lng + techPos.lng) / 2
  };

  return (
    <div className="relative w-full h-[320px] sm:h-[400px] rounded-3xl overflow-hidden shadow-lg border border-slate-200">
      
      {hasValidGoogleMapsKey ? (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} version="weekly">
          <Map
            defaultCenter={centerPos}
            defaultZoom={13}
            mapId="PROVIO_TRACKING_MAP"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            disableDefaultUI={false}
          >
            {/* Customer Home Pin */}
            <AdvancedMarker position={userPos} title="Your Service Address">
              <Pin background="#0F172A" glyphColor="#38BDF8" borderColor="#0284C7" />
            </AdvancedMarker>

            {/* Technician En-Route Pin */}
            <AdvancedMarker position={techPos} title={booking.assignedPro?.name || 'Technician'}>
              <Pin background="#EA580C" glyphColor="#FFFFFF" borderColor="#9A3412" />
            </AdvancedMarker>
          </Map>
        </APIProvider>
      ) : (
        /* Fallback Live Map view if API key is waiting to be set in AI Studio Secrets */
        <div className="relative w-full h-full bg-slate-900 text-white flex flex-col justify-between p-6">
          <div className="absolute inset-0 bg-[radial-gradient(#334155_1.5px,transparent_1.5px)] [background-size:20px_20px] opacity-40"></div>
          
          {/* Header overlay */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700/80 px-3 py-1.5 rounded-full text-xs font-bold text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>Live GPS Satellite Tracking</span>
            </div>
            
            <div className="bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[11px] font-black uppercase px-3 py-1 rounded-full">
              30-Min Flash Guarantee
            </div>
          </div>

          {/* Visual Route SVG overlay fallback */}
          <div className="relative z-10 my-auto flex items-center justify-around">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border-2 border-slate-600 text-slate-300 flex items-center justify-center mx-auto shadow-md">
                <MapPin className="w-7 h-7 text-sky-400" />
              </div>
              <div className="text-xs font-bold text-white">Your Service Location</div>
              <div className="text-[10px] text-slate-400 font-mono">
                {booking.address?.street || 'Customer Address'}
              </div>
            </div>

            {/* Connecting line */}
            <div className="flex-1 max-w-[120px] sm:max-w-[200px] px-2 flex flex-col items-center">
              <div className="text-[10px] font-extrabold text-orange-400 mb-1">
                {booking.assignedPro?.etaMinutes || 12} mins away
              </div>
              <div className="w-full h-1 bg-gradient-to-r from-sky-400 via-orange-400 to-orange-500 rounded-full animate-pulse"></div>
              <div className="text-[9px] text-slate-400 mt-1">1.4 Miles Distance</div>
            </div>

            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white flex items-center justify-center mx-auto shadow-lg animate-bounce">
                <Navigation className="w-7 h-7" />
              </div>
              <div className="text-xs font-bold text-white">
                {booking.assignedPro?.name || 'Verified Pro'}
              </div>
              <div className="text-[10px] text-emerald-400 font-extrabold flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                <span>En Route</span>
              </div>
            </div>
          </div>

          {/* API key hint bar */}
          <div className="relative z-10 bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="text-slate-300">
                To enable Google vector map tiles, add secret <code className="bg-slate-900 text-orange-400 px-1.5 py-0.5 rounded font-mono">GOOGLE_MAPS_PLATFORM_KEY</code> in AI Studio.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Live Technician Status Float Overlay */}
      <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg border border-slate-200/90 flex items-center gap-3">
        <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Live Pro Location
          </div>
          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <span>{booking.assignedPro?.name || 'Master Pro'}</span>
            <span className="text-orange-600">({booking.assignedPro?.distanceMiles || 1.4} miles)</span>
          </div>
        </div>
      </div>

    </div>
  );
};

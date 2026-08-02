import React from 'react';
import { MapPin, Navigation, Sparkles, Building2, ShieldCheck, ArrowRight, X } from 'lucide-react';
import { CityConfig, getActiveCities } from '../lib/cities';

interface CitySelectionModalProps {
  isOpen: boolean;
  onSelectCity: (city: CityConfig) => void;
  onDetectLocation?: () => void;
  isLocating?: boolean;
  onClose?: () => void;
}

export const CitySelectionModal: React.FC<CitySelectionModalProps> = ({
  isOpen,
  onSelectCity,
  onDetectLocation,
  isLocating = false,
  onClose
}) => {
  if (!isOpen) return null;

  const activeCities = getActiveCities();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 p-6 md:p-8 animate-in zoom-in-95 duration-200">
        
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-600 text-xs font-black uppercase tracking-wider mb-3">
            <MapPin className="w-3.5 h-3.5" />
            <span>Select Service Location</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight font-sans">
            Where do you need service?
          </h2>
          <p className="text-xs md:text-sm text-slate-600 font-medium mt-1">
            Provio guarantees 30-minute doorstep arrival with verified professionals in our active MVP hubs.
          </p>
        </div>

        {/* Auto Detect Location Button */}
        {onDetectLocation && (
          <button
            type="button"
            onClick={onDetectLocation}
            disabled={isLocating}
            className="w-full mb-5 py-3.5 px-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold text-xs md:text-sm flex items-center justify-between shadow-lg transition-all cursor-pointer group active:scale-98"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Navigation className={`w-5 h-5 ${isLocating ? 'animate-spin' : ''}`} />
              </div>
              <div className="text-left">
                <div className="text-white font-black text-xs md:text-sm flex items-center gap-2">
                  <span>Use Current GPS Location</span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-black border border-emerald-500/30">
                    Auto Detect
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-medium">
                  {isLocating ? 'Locating via browser GPS & geocoding...' : 'Detect if you are in Delhi or Gurugram'}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-orange-400 group-hover:translate-x-1 transition-transform" />
          </button>
        )}

        <div className="relative flex items-center justify-center my-4">
          <div className="border-t border-slate-200 w-full"></div>
          <span className="bg-white px-3 text-[10px] font-black text-slate-400 uppercase tracking-widest absolute">
            Or Choose Your City
          </span>
        </div>

        {/* City Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-4">
          {activeCities.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => onSelectCity(city)}
              className="p-4 rounded-2xl border-2 border-slate-100 hover:border-orange-500 hover:bg-orange-50/40 text-left transition-all duration-200 cursor-pointer group flex flex-col justify-between h-full bg-slate-50/50 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
                    {city.name}
                  </span>
                  <span className="text-[10px] font-extrabold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                    {city.avgArrivalMins} min ETA
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium line-clamp-2 mb-3">
                  {city.serviceAreas.slice(0, 4).join(', ')} & more
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px] font-bold text-orange-600 group-hover:text-orange-700">
                <span>{city.activeProsCount} Pros Online</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        <div className="text-center pt-2">
          <div className="flex items-center justify-center gap-2 text-slate-400 text-[11px] font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Expanding soon to Noida, Ghaziabad & Mumbai</span>
          </div>
        </div>

      </div>
    </div>
  );
};

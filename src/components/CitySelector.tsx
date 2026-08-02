import React, { useState, useRef, useEffect } from 'react';
import { MapPin, ChevronDown, Check, Sparkles, Navigation } from 'lucide-react';
import { CityConfig, getActiveCities } from '../lib/cities';

interface CitySelectorProps {
  currentCity: CityConfig;
  onSelectCity: (city: CityConfig) => void;
  onDetectLocation?: () => void;
  isLocating?: boolean;
  className?: string;
}

export const CitySelector: React.FC<CitySelectorProps> = ({
  currentCity,
  onSelectCity,
  onDetectLocation,
  isLocating = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const activeCities = getActiveCities();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 bg-slate-100/90 hover:bg-orange-50/80 border transition-all rounded-full px-3.5 py-1.5 text-left cursor-pointer group shadow-2xs ${
          isOpen ? 'border-orange-500 ring-2 ring-orange-100 bg-white' : 'border-slate-200/90'
        }`}
      >
        <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
          <MapPin className="w-3.5 h-3.5" />
        </div>

        <div className="flex flex-col leading-none">
          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 font-['Space_Grotesk',sans-serif]">
            CITY
          </span>
          <span className="text-xs font-black text-slate-900 group-hover:text-orange-600 transition-colors font-['Outfit',sans-serif]">
            {currentCity.name}
          </span>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-orange-500' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between mb-2 px-2 pt-1">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-['Space_Grotesk',sans-serif]">
              Select Service City
            </span>
            <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              MVP Active
            </span>
          </div>

          <div className="space-y-1.5">
            {activeCities.map((city) => {
              const isSelected = city.slug === currentCity.slug;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(city);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50 border border-orange-200 text-orange-950 font-bold'
                      : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${
                      isSelected ? 'bg-orange-500 text-white shadow-xs' : 'bg-slate-100 text-slate-700'
                    }`}>
                      📍
                    </div>
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>{city.name}</span>
                        <span className="text-[10px] font-semibold text-slate-400">({city.state})</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        {city.avgArrivalMins} min avg arrival • {city.activeProsCount} active pros
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Auto GPS option inside dropdown */}
          {onDetectLocation && (
            <div className="mt-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onDetectLocation();
                  setIsOpen(false);
                }}
                disabled={isLocating}
                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Navigation className={`w-3.5 h-3.5 text-orange-400 ${isLocating ? 'animate-spin' : ''}`} />
                <span>{isLocating ? 'Detecting Location...' : 'Auto-Detect My City'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { MapPin, AlertCircle, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { getActiveCities, CityConfig } from '../lib/cities';

interface UnsupportedCityPageProps {
  requestedCityName: string;
  onSelectCity: (city: CityConfig) => void;
}

export const UnsupportedCityPage: React.FC<UnsupportedCityPageProps> = ({
  requestedCityName,
  onSelectCity
}) => {
  const activeCities = getActiveCities();
  const formattedCityName = requestedCityName.charAt(0).toUpperCase() + requestedCityName.slice(1);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-slate-50 font-sans">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center animate-in fade-in zoom-in-95 duration-200">
        
        {/* Warning Badge */}
        <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-500 border border-amber-200/80 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <AlertCircle className="w-8 h-8 stroke-[2]" />
        </div>

        <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight mb-3">
          Provio is not available in <span className="text-orange-600">{formattedCityName}</span> yet
        </h1>

        <p className="text-slate-600 text-sm md:text-base font-medium max-w-md mx-auto mb-8 leading-relaxed">
          We are rapidly expanding across India! Currently, Provio’s 30-minute flash doorstep repair network operates exclusively in <strong className="text-slate-900 font-bold">Delhi</strong> and <strong className="text-slate-900 font-bold">Gurugram</strong>.
        </p>

        {/* City Selection Options */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 mb-8">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-3 font-['Space_Grotesk',sans-serif]">
            Select an Active Service Hub
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeCities.map((city) => (
              <button
                key={city.id}
                onClick={() => onSelectCity(city)}
                className="p-4 bg-white hover:bg-orange-50 border-2 border-slate-200 hover:border-orange-500 rounded-xl text-left transition-all duration-200 cursor-pointer group flex items-center justify-between shadow-2xs hover:shadow-md"
              >
                <div>
                  <div className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition-colors flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    <span>{city.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {city.avgArrivalMins} min avg doorstep ETA
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-orange-500 group-hover:translate-x-1 transition-transform" />
              </button>
            ))}
          </div>
        </div>

        {/* Guarantee details */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-500 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Licensed Technicians</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>100% Fixed Pricing</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>30-Day Warranty</span>
          </div>
        </div>

      </div>
    </div>
  );
};

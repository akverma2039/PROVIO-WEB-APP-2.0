import React, { useState } from 'react';
import { Zap, Search, ShieldCheck, Star, Sparkles, Clock, CheckCircle2 } from 'lucide-react';

interface HeroBannerProps {
  onSearchSubmit: (query: string) => void;
  cityName?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onSearchSubmit,
  cityName = 'Delhi NCR'
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const popularSearches = ['AC Repair', 'Plumber', 'Electrician', 'Deep Cleaning', 'Carpenter'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
  };

  return (
    <section className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-6 sm:pb-10">
      {/* Outer Rounded Banner Container - Auto height on mobile, fixed min-h on desktop */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-slate-900 min-h-0 md:min-h-[500px] lg:min-h-[540px] flex flex-col md:flex-row md:items-center shadow-xl border border-slate-200/80 group">

        {/* Background Image - Styled differently for Desktop vs Mobile for zero cropping */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="https://res.cloudinary.com/dms5iulca/image/upload/v1785500318/PROVIO_HERO_SECTION_ax2n5b.png?auto=format&fit=crop&w=1800&q=85"
            alt="PROVIO Professional Service Technician"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[85%_20%] sm:object-right md:object-center brightness-[1.02] opacity-30 md:opacity-100 transition-all duration-700 ease-out"
          />
          {/* Multi-stop Gradient Masks: Soft subtle gradient on mobile, side mask on desktop */}
          <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-white via-white/95 via-75% to-transparent w-[70%] lg:w-[62%] z-10 pointer-events-none" />
          <div className="block md:hidden absolute inset-0 bg-gradient-to-b from-white/95 via-white/90 to-white/95 z-10 pointer-events-none" />
        </div>

        {/* Hero Content Overlay */}
        <div className="relative z-20 w-full max-w-2xl px-4 sm:px-10 py-5 sm:py-12 space-y-3.5 sm:space-y-6">

          {/* Flash Guarantee & Trust Badge */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full border border-orange-200 bg-orange-50/95 backdrop-blur-md shadow-2xs">
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 fill-orange-500 shrink-0" />
            <span className="text-[9px] xs:text-[10px] sm:text-[11px] font-black tracking-widest text-orange-600 uppercase font-['Space_Grotesk',sans-serif]">
              30-MIN ARRIVAL IN {cityName.toUpperCase()}
            </span>
          </div>

          {/* Main Headline requested by user */}
          <h1 className="text-2xl xs:text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15] sm:leading-[1.08] font-['Outfit',sans-serif]">
            Find the <span className="text-orange-500">Right Professional</span> in <span className="text-orange-500">{cityName}</span>
          </h1>

          <p className="text-xs sm:text-base text-slate-600 font-medium max-w-lg leading-relaxed">
            Book verified electricians and plumbers in {cityName} in minutes. Fast 30-min doorstep arrival, transparent pricing, and trusted professionals.
          </p>

          {/* Search Card Container - Single row on mobile for space efficiency */}
          <form onSubmit={handleSubmit} className="pt-0.5 sm:pt-1">
            <div className="bg-white p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl border border-slate-200/90 flex items-center gap-1.5 sm:gap-2 w-full max-w-xl transition-all focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
              <div className="flex items-center flex-1 min-w-0 pl-1.5 sm:pl-3 py-1">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500 shrink-0 mr-1.5 sm:mr-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. AC servicing, plumber..."
                  className="w-full bg-transparent text-xs sm:text-base font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden font-['Outfit',sans-serif] truncate"
                />
              </div>
              <button
                type="submit"
                className="px-4 sm:px-8 py-2 sm:py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs sm:text-base rounded-lg sm:rounded-xl shadow-md shadow-orange-500/20 transition-all shrink-0 cursor-pointer active:scale-95 flex items-center justify-center gap-1.5 font-['Outfit',sans-serif] min-h-[38px] sm:min-h-[44px]"
              >
                <span>Find Pro</span>
              </button>
            </div>

            {/* Popular Search Chips (Scrollable on mobile) */}
            <div className="mt-2.5 sm:mt-3 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 text-xs text-slate-500">
              <span className="font-extrabold uppercase tracking-wider text-[9px] sm:text-[10px] text-slate-400 font-['Space_Grotesk',sans-serif] shrink-0">Popular:</span>
              {popularSearches.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setSearchQuery(chip);
                    onSearchSubmit(chip);
                  }}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-white/90 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 border border-slate-200/80 rounded-lg sm:rounded-xl font-semibold text-slate-700 transition-all cursor-pointer shadow-2xs text-[11px] sm:text-xs whitespace-nowrap active:scale-95 shrink-0 min-h-[30px] sm:min-h-[36px]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </form>

          {/* Social Proof & Rating Bar */}
          <div className="pt-2 sm:pt-3 flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-6 border-t border-slate-200/60">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex -space-x-2 overflow-hidden shrink-0">
                <img
                  className="inline-block h-6 w-6 sm:h-8 sm:w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/confident-construction-worker-wearing-hard-hat-safety-vest-smiling-with-his-arms-crossed-against-white-background_1066879-1678_srqauf.jpg?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 1"
                  referrerPolicy="no-referrer"
                />
                <img
                  className="inline-block h-6 w-6 sm:h-8 sm:w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/pngtree-photo-construction-workers-chest-smiling-png-image_12381049_mcdzdf.png?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 2"
                  referrerPolicy="no-referrer"
                />
                <img
                  className="inline-block h-6 w-6 sm:h-8 sm:w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/images_4_hvot0g.jpg?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 3"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-xs">
                <div className="font-extrabold text-slate-900 flex items-center gap-1 font-['Outfit',sans-serif]">
                  <span className="text-[10px] xs:text-[11px] sm:text-xs">50+ Verified Pros</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100 shrink-0" />
                </div>
                <div className="text-slate-500 font-medium text-[9px] xs:text-[10px] sm:text-[11px]">Serving in {cityName} now</div>
              </div>
            </div>

            <div className="h-5 w-px bg-slate-200 hidden sm:block"></div>

            <div className="flex items-center gap-1 text-xs shrink-0">
              <div className="flex items-center text-amber-500">
                <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400" />
                <span className="font-black ml-1 text-slate-900 font-['Space_Grotesk',sans-serif] text-xs sm:text-sm">4.1</span>
              </div>
              <span className="text-slate-500 font-medium text-[10px] sm:text-[11px]">(100+ Jobs)</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};


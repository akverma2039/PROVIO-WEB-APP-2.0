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
    <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10">
      {/* Outer Rounded Banner Container */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 min-h-[500px] lg:min-h-[540px] flex items-center shadow-xl border border-slate-200/80 group">

        {/* Background Image with HD clarity & Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://res.cloudinary.com/dms5iulca/image/upload/v1785500318/PROVIO_HERO_SECTION_ax2n5b.png?auto=format&fit=crop&w=1800&q=85"
            alt="PROVIO Professional Service Technician"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-right md:object-center brightness-[1.03] scale-100 group-hover:scale-102 transition-transform duration-700 ease-out"
          />
          {/* Multi-stop Gradient Masks for Pristine Contrast & Sunlight Feel */}
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 via-80% to-white/10 md:w-[72%] lg:w-[62%] z-10 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent md:hidden z-10 pointer-events-none" />
        </div>

        {/* Hero Content Overlay */}
        <div className="relative z-20 max-w-2xl px-6 sm:px-10 py-10 sm:py-14 space-y-6">

          {/* Flash Guarantee & Trust Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-orange-200 bg-orange-50/95 backdrop-blur-md shadow-2xs">
            <Zap className="w-4 h-4 text-orange-500 fill-orange-500" />
            <span className="text-[11px] font-black tracking-widest text-orange-600 uppercase font-['Space_Grotesk',sans-serif]">
              30-MIN ARRIVAL IN {cityName.toUpperCase()}
            </span>
          </div>

          {/* Main Headline requested by user */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.08] font-['Outfit',sans-serif]">
            Find the <span className="text-orange-500">Right Professional</span> in <span className="text-orange-500">{cityName}</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 font-medium max-w-lg leading-relaxed">
            Book verified electricians and plumbers in {cityName} in minutes. Fast 30-min doorstep arrival, transparent pricing, and trusted professionals.
          </p>

          {/* Search Card Container */}
          <form onSubmit={handleSubmit} className="pt-1">
            <div className="bg-white/95 backdrop-blur-xl p-2 rounded-2xl shadow-xl border border-slate-200/90 flex flex-col sm:flex-row items-center gap-2 max-w-xl transition-all focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
              <div className="flex items-center flex-1 px-3 py-1.5 w-full">
                <Search className="w-5 h-5 text-orange-500 shrink-0 mr-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. AC servicing, plumber, electrician..."
                  className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 focus:outline-hidden font-['Outfit',sans-serif]"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-8 py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-sm sm:text-base rounded-xl shadow-lg shadow-orange-500/20 transition-all shrink-0 cursor-pointer active:scale-98 flex items-center justify-center gap-2 font-['Outfit',sans-serif]"
              >
                <span>Find Pro</span>
              </button>
            </div>

            {/* Popular Search Chips */}
            <div className="mt-3 flex items-center gap-2 flex-wrap text-xs text-slate-500">
              <span className="font-extrabold uppercase tracking-wider text-[10px] text-slate-400 font-['Space_Grotesk',sans-serif]">Popular:</span>
              {popularSearches.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setSearchQuery(chip);
                    onSearchSubmit(chip);
                  }}
                  className="px-2.5 py-1 bg-white/80 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 border border-slate-200/80 rounded-lg font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs text-[11px]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </form>

          {/* Social Proof & Rating Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-6 border-t border-slate-200/60">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2 overflow-hidden shrink-0">
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/confident-construction-worker-wearing-hard-hat-safety-vest-smiling-with-his-arms-crossed-against-white-background_1066879-1678_srqauf.jpg?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 1"
                  referrerPolicy="no-referrer"
                />
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/pngtree-photo-construction-workers-chest-smiling-png-image_12381049_mcdzdf.png?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 2"
                  referrerPolicy="no-referrer"
                />
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://res.cloudinary.com/dms5iulca/image/upload/v1785498859/images_4_hvot0g.jpg?auto=format&fit=crop&w=100&q=80"
                  alt="Verified Pro 3"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-xs">
                <div className="font-extrabold text-slate-900 flex items-center gap-1 font-['Outfit',sans-serif]">
                  <span>50+ Verified Pros</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                </div>
                <div className="text-slate-500 font-medium text-[11px]">Serving at your location now</div>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>

            <div className="flex items-center gap-1.5 text-xs">
              <div className="flex items-center text-amber-500">
                <Star className="w-4 h-4 fill-amber-400" />
                <span className="font-black ml-1 text-slate-900 font-['Space_Grotesk',sans-serif]">4.1</span>
              </div>
              <span className="text-slate-500 font-medium text-[11px]">(100+ 30-Min Jobs Completed)</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};


import React from 'react';
import { Zap, Wrench, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { ServiceOffer, ServiceCategory } from '../types';

interface ServiceCategoriesProps {
  services: ServiceOffer[];
  onSelectCategory: (category: ServiceCategory) => void;
  onBookService: (service: ServiceOffer, subTitle?: string) => void;
}

export const ServiceCategories: React.FC<ServiceCategoriesProps> = ({
  services,
  onSelectCategory,
  onBookService
}) => {

  const getServiceIcon = (iconName: string) => {
    switch (iconName) {
      case 'electric':
        return <Zap className="w-5 h-5 text-orange-500 fill-orange-500 group-hover:rotate-12 transition-transform duration-300" />;
      case 'plumber':
        return <Wrench className="w-5 h-5 text-orange-500 group-hover:-rotate-12 transition-transform duration-300" />;
      case 'appliance':
        return (
          <div className="w-5 h-5 flex items-center justify-center font-black text-orange-500 text-[10px] border-2 border-orange-500 rounded-md group-hover:scale-110 transition-transform duration-300 font-['Space_Grotesk',sans-serif]">
            AC
          </div>
        );
      default:
        return <Zap className="w-5 h-5 text-orange-500" />;
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      
      {/* Section Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-black tracking-widest uppercase text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60 mb-2 font-['Space_Grotesk',sans-serif]">
            <Sparkles className="w-3.5 h-3.5 text-orange-500" />
            <span>Fastest Home Dispatch</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-['Outfit',sans-serif]">
            How Can We Help Today?
          </h2>
          <p className="mt-1.5 text-base text-slate-600 font-medium">
            Verified licensed experts dispatched to your door in <span className="text-orange-600 font-extrabold">30 Minutes</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-500 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200/80 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>100% Upfront Pricing • No Hidden Fees</span>
        </div>
      </div>

      {/* 3 Service Cards Grid with Hover Animations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {services.map((service) => (
          <div
            key={service.id}
            className="group bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-2xl hover:border-orange-300 hover:-translate-y-2 transition-all duration-300 flex flex-col h-full relative"
          >
            {/* Card Top Image with Smooth Zoom Effect */}
            <div className="relative h-60 sm:h-64 overflow-hidden bg-slate-100 shrink-0">
              <img
                src={service.image}
                alt={service.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
              />
              
              {/* Subtle Gradient Vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-40 group-hover:opacity-20 transition-opacity" />

              {/* Badge */}
              <div className="absolute top-3.5 left-3.5 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-extrabold text-slate-900 flex items-center gap-1.5 shadow-sm border border-slate-200/60 group-hover:border-orange-200 transition-colors font-['Outfit',sans-serif]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>30-Min Flash Active</span>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-6 flex flex-col flex-1 justify-between space-y-5 bg-white">
              <div className="space-y-2.5">
                {/* Title with Category Icon */}
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center shrink-0 border border-orange-200/60 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    {getServiceIcon(service.iconName)}
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-900 group-hover:text-orange-600 transition-colors font-['Outfit',sans-serif]">
                    {service.title}
                  </h3>
                </div>

                {/* Service Description */}
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                  {service.description}
                </p>
              </div>

              {/* Interactive Sub-services pills */}
              <div>
                <span className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2 font-['Space_Grotesk',sans-serif]">
                  Popular Options:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {service.subCategories.slice(0, 3).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onBookService(service, sub.title)}
                      className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-orange-700 border border-slate-200/60 hover:border-orange-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                    >
                      {sub.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Upgraded CTA Button with Hover Animations */}
              <button
                type="button"
                onClick={() => onBookService(service)}
                className="w-full mt-2 py-4 px-5 bg-gradient-to-r from-orange-50 to-amber-50 hover:from-orange-500 hover:to-amber-500 text-orange-600 hover:text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-2xs hover:shadow-xl hover:shadow-orange-500/25 border border-orange-200/80 hover:border-transparent transition-all duration-300 flex items-center justify-center gap-2.5 cursor-pointer group/btn active:scale-98 font-['Outfit',sans-serif]"
              >
                <span>{service.buttonText}</span>
                <div className="w-6 h-6 rounded-full bg-orange-100 group-hover/btn:bg-white/20 flex items-center justify-center transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-orange-600 group-hover/btn:text-white group-hover/btn:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

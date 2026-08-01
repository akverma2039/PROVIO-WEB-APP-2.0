import React from 'react';
import { Zap, ShieldCheck, Phone, Award, Lock, Headphones, MapPin, ArrowUpRight } from 'lucide-react';

interface FooterProps {
  onNavigateToProPartner?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateToProPartner }) => {
  return (
    <footer className="bg-slate-950 text-slate-300 pt-16 pb-12 border-t border-slate-800/80 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

        {/* Feature Badges Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pb-12 border-b border-slate-800/80">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center gap-3.5 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0 border border-orange-500/20">
              <Zap className="w-5 h-5 fill-orange-400" />
            </div>
            <div>
              <h4 className="font-extrabold text-white text-xs tracking-tight">30-Min Flash Arrival</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Guaranteed on time service</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center gap-3.5 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-white text-xs tracking-tight">Verified Technicians</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">100% background checked</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center gap-3.5 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-white text-xs tracking-tight">Upfront Flat Rates</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">No hidden surge charges</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center gap-3.5 hover:border-slate-700 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/20">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-white text-xs tracking-tight">1-Year Warranty</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">On all parts & service labor</p>
            </div>
          </div>
        </div>

        {/* Links & Brand Grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight text-white">PROVIO</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2.5 py-0.5 rounded-full">
                30-Min Home Dispatch
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Provio connects homeowners with background-verified master technicians for instant electrical, plumbing, AC, and appliance repairs with guaranteed upfront flat rates.
            </p>

            <div className="pt-2 p-3.5 rounded-2xl bg-slate-900 border border-slate-800/90 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">24/7 Home Hotline</div>
                  <div className="text-xs font-extrabold text-white">1800-PROVIO-HELP</div>
                </div>
              </div>
              <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                Always Active
              </span>
            </div>

            {onNavigateToProPartner && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onNavigateToProPartner}
                  className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider font-['Space_Grotesk',sans-serif]"
                >
                  <span>Become a Certified Pro Partner</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div>
            <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Electrical Repair</h5>
            <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Circuit Breaker Fixes</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Outlets & Switches</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Lighting & Fan Installs</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Main Panel Upgrades</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Plumbing Services</h5>
            <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Emergency Leak Repairs</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Drain & Pipe Unclogging</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Water Heater Maintenance</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Faucet & Tap Replacement</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Appliance Care</h5>
            <ul className="space-y-2.5 text-slate-400 text-xs font-medium">
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Washing Machine Repairs</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Refrigerator & Freezer</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>Air Conditioner Service</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
              <li><a href="#" className="hover:text-orange-400 transition-colors flex items-center justify-between group"><span>RO Water Purifier Fix</span> <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" /></a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} PROVIO Home Services Inc. All rights reserved.</p>
          <div className="flex gap-6 font-medium">
            <a href="#" className="hover:text-slate-300 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-300 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-slate-300 transition-colors">30-Min On-Time Guarantee</a>
          </div>
        </div>

      </div>
    </footer>
  );
};


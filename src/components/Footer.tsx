import React from 'react';
import { Phone, ArrowUpRight, MessageCircle, ShieldCheck, HeartHandshake } from 'lucide-react';

interface FooterProps {
  onNavigateToProPartner?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigateToProPartner }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 pt-12 pb-16 border-t border-slate-800/80 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        
        {/* Top Minimal Info Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800/80 items-start">
          
          {/* Brand & Mission */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white font-black text-base font-['Space_Grotesk',sans-serif] shadow-xs">
                P
              </div>
              <span className="text-xl font-black tracking-tight text-white font-['Space_Grotesk',sans-serif]">
                PROVIO
              </span>
              <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-md">
                Verified Pros
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm font-normal">
              On-demand local electrician, plumbing, AC, and home appliance repairs. Guaranteed upfront flat rates with 30-minute flash dispatch.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://wa.me/919311877312?text=Hello%20Provio%2C%20I%20need%20assistance"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp: 9311877312</span>
              </a>

              <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                <span>Verified Experts</span>
              </div>
            </div>
          </div>

          {/* Quick Service Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
            
            <div>
              <h5 className="font-bold text-slate-200 uppercase tracking-wider mb-3 text-[11px] font-['Space_Grotesk',sans-serif]">
                Services
              </h5>
              <ul className="space-y-2 text-slate-400">
                <li><a href="#" className="hover:text-white transition-colors">Electrical Repairs</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Plumbing & Leaks</a></li>
                <li><a href="#" className="hover:text-white transition-colors">AC Service & Gas</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Appliance Fixing</a></li>
              </ul>
            </div>

            <div>
              <h5 className="font-bold text-slate-200 uppercase tracking-wider mb-3 text-[11px] font-['Space_Grotesk',sans-serif]">
                Help & Support
              </h5>
              <ul className="space-y-2 text-slate-400">
                <li>
                  <a
                    href="https://wa.me/919311877312"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-400 transition-colors flex items-center gap-1"
                  >
                    <span>Instant Support</span>
                    <ArrowUpRight className="w-3 h-3 text-slate-500" />
                  </a>
                </li>
                <li><a href="#" className="hover:text-white transition-colors">Safety Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing & Rates</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQs</a></li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h5 className="font-bold text-slate-200 uppercase tracking-wider mb-3 text-[11px] font-['Space_Grotesk',sans-serif]">
                For Technicians
              </h5>
              {onNavigateToProPartner ? (
                <button
                  onClick={onNavigateToProPartner}
                  className="w-full text-left py-2 px-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-orange-400 hover:text-orange-300 font-bold transition-all cursor-pointer flex items-center justify-between text-xs group"
                >
                  <span>Pro Partner Portal</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              ) : (
                <span className="text-slate-500 text-xs">Join our verified network</span>
              )}
            </div>

          </div>

        </div>

        {/* Minimal Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PROVIO Home Services. All rights reserved.</p>
          <div className="flex items-center gap-5 text-slate-400 font-medium">
            <a href="#" className="hover:text-slate-200 transition-colors">Privacy</a>
            <span>•</span>
            <a href="#" className="hover:text-slate-200 transition-colors">Terms</a>
            <span>•</span>
            <a
              href="https://wa.me/919311877312"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              Contact
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};



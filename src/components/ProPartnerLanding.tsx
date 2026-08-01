import React, { useState } from 'react';
import {
  ShieldCheck, Wrench, Zap, CheckCircle2, Navigation, MapPin, ArrowRight,
  UserCheck, Phone, Smartphone, Clock, Award, Star, Radio, TrendingUp,
  Coins, Sparkles, ChevronRight, HelpCircle
} from 'lucide-react';
import { OTPAuthModal } from './OTPAuthModal';
import { ProOnboardingModal } from './ProOnboardingModal';
import { ProProfile } from '../types';
import { fetchProProfileFromFirebase } from '../lib/firebase';

interface ProPartnerLandingProps {
  onNavigateToDashboard: (profile: ProProfile) => void;
  onNavigateHome: () => void;
}

export const ProPartnerLanding: React.FC<ProPartnerLandingProps> = ({
  onNavigateToDashboard,
  onNavigateHome
}) => {
  const [isOTPModalOpen, setIsOTPModalOpen] = useState(false);
  const [proPhone, setProPhone] = useState('');
  const [proProfile, setProProfile] = useState<ProProfile | null>(null);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  const handleOTPAuthSuccess = async (phone: string, name?: string) => {
    setIsOTPModalOpen(false);
    const cleanPhone = phone;
    setProPhone(cleanPhone);

    // Fetch existing pro profile from Firestore
    const existing = await fetchProProfileFromFirebase(cleanPhone.replace(/[^0-9]/g, ''));
    if (existing && existing.isOnboarded) {
      setProProfile(existing);
      onNavigateToDashboard(existing);
    } else {
      // Show onboarding form
      setIsOnboardingOpen(true);
    }
  };

  const handleOnboardingComplete = (completedProfile: ProProfile) => {
    setIsOnboardingOpen(false);
    setProProfile(completedProfile);
    onNavigateToDashboard(completedProfile);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-orange-500 selection:text-white">
      
      {/* Top Pro Header (Light Mode) */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={onNavigateHome}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white font-black text-xl shadow-md shadow-orange-500/20 font-['Space_Grotesk',sans-serif] group-hover:scale-105 transition-transform">
              P
            </div>
            <div>
              <div className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Space_Grotesk',sans-serif]">
                Provio <span className="text-[11px] px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 border border-orange-200 uppercase font-black tracking-wide">PRO PARTNER</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">Technician & Expert Partner Network</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsOTPModalOpen(true)}
              className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-xl font-bold text-xs shadow-md shadow-orange-600/20 flex items-center gap-2 cursor-pointer transition-all font-['Space_Grotesk',sans-serif]"
            >
              <Smartphone className="w-4 h-4" />
              <span>Partner Login / Register</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section (Light Mode) */}
      <section className="relative overflow-hidden py-14 sm:py-20 bg-gradient-to-b from-orange-50/50 via-slate-50 to-white border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          
          <div className="inline-flex items-center gap-2 bg-orange-100/80 border border-orange-200 px-4 py-1.5 rounded-full text-orange-800 text-xs font-bold tracking-wide mb-6 shadow-xs">
            <Radio className="w-3.5 h-3.5 animate-pulse text-orange-600" />
            <span>Live Booking Requests • 7 KM Local Radius Only</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight font-['Space_Grotesk',sans-serif] leading-[1.15] max-w-4xl mx-auto">
            Become a Certified Partner & Earn <span className="text-orange-600 underline decoration-amber-400 decoration-wavy underline-offset-8">More Direct Local Jobs</span>
          </h1>

          <p className="mt-6 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto font-medium leading-relaxed">
            Join Provio's trusted home service specialist network. Receive real-time local service requests on your live phone dashboard with instant customer contacts and GPS route mapping.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => setIsOTPModalOpen(true)}
              className="w-full sm:w-auto px-8 py-4 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold text-sm uppercase tracking-wider rounded-xl shadow-lg shadow-orange-600/25 flex items-center justify-center gap-3 transition-all cursor-pointer font-['Space_Grotesk',sans-serif]"
            >
              <UserCheck className="w-5 h-5" />
              <span>Register as Pro Partner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Key Value Pill Indicators */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs text-slate-600 font-semibold">
            <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Zero Joining Fee</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Instant Payouts</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Choose Your Own Schedule</span>
            </div>
          </div>

          {/* Quick Service Categories Grid */}
          <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto text-left">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-orange-300 transition-all flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center text-xl font-bold shrink-0">
                ⚡
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">Electrician Partner</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">Wiring, Switches, MCB & Repairs</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-orange-300 transition-all flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center text-xl font-bold shrink-0">
                🔧
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">Plumber Partner</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">Leaks, Taps, Drainage & Pipes</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:border-orange-300 transition-all flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center text-xl font-bold shrink-0">
                🧊
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">Appliance Specialist</div>
                <div className="text-[11px] text-slate-500 font-medium mt-0.5">AC, Fridge, Washing Machine</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-14 sm:py-18 bg-white border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
              How Provio Pro Partner Works
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">
              Start accepting verified jobs in 4 easy steps
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative space-y-3">
              <div className="w-9 h-9 rounded-lg bg-orange-600 text-white font-black text-xs flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                01
              </div>
              <h3 className="text-sm font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Instant Mobile Login
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Enter your mobile number, receive a quick 6-digit OTP code and select your service expertise.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative space-y-3">
              <div className="w-9 h-9 rounded-lg bg-orange-600 text-white font-black text-xs flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                02
              </div>
              <h3 className="text-sm font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Set Service Area
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Save your home base location. You only get customer requests within your preferred 7 KM local radius.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative space-y-3">
              <div className="w-9 h-9 rounded-lg bg-orange-600 text-white font-black text-xs flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                03
              </div>
              <h3 className="text-sm font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Toggle "Online" Status
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Turn your status Online whenever you're ready to take jobs. Get sound alerts for incoming requests.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 relative space-y-3">
              <div className="w-9 h-9 rounded-lg bg-orange-600 text-white font-black text-xs flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                04
              </div>
              <h3 className="text-sm font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Complete & Get Paid
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Reach customer location via Google Maps navigation, complete the service and collect direct earnings.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="py-14 sm:py-18 bg-slate-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
              Why Technicians Prefer Provio Pro
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">
              Built for speed, safety, local efficiency, and daily earnings
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Strict 7 KM Radius Limit
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                No extra travel time or heavy fuel costs. All customer requests are auto-matched only within your 7 KM local area.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Real-Time Live Dashboard
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                View live customer name, house address, problem description, and exact location distance instantly on your screen.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Navigation className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Google Maps Route Navigation
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                One-tap Google Maps directions to the customer's door with real-time ETA updates streamed to the customer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Box */}
      <section className="py-12 bg-white border-t border-slate-200/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-3xl p-8 sm:p-10 text-white text-center shadow-xl shadow-orange-600/15 space-y-6">
            <h2 className="text-2xl sm:text-4xl font-black font-['Space_Grotesk',sans-serif]">
              Ready to Expand Your Local Service Business?
            </h2>
            <p className="text-orange-100 text-xs sm:text-sm max-w-xl mx-auto font-medium leading-relaxed">
              Join hundreds of top electricians, plumbers, and technicians growing their income with Provio Pro Partner Network.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setIsOTPModalOpen(true)}
                className="px-8 py-4 bg-white hover:bg-slate-100 text-orange-700 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer font-['Space_Grotesk',sans-serif] inline-flex items-center gap-2"
              >
                <span>Register Now With Mobile OTP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer (Light Mode) */}
      <footer className="mt-auto border-t border-slate-200 py-6 bg-slate-100 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="font-medium">
            © 2026 Provio Home Services • Professional Partner Portal
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <button onClick={() => setIsOTPModalOpen(true)} className="hover:text-slate-900 cursor-pointer">
              Pro Login
            </button>
          </div>
        </div>
      </footer>

      {/* Login OTP Modal */}
      <OTPAuthModal
        isOpen={isOTPModalOpen}
        onClose={() => setIsOTPModalOpen(false)}
        onAuthSuccess={handleOTPAuthSuccess}
        targetRole="pro"
      />

      {/* Onboarding KYC Form Modal */}
      <ProOnboardingModal
        isOpen={isOnboardingOpen}
        phone={proPhone}
        onClose={() => setIsOnboardingOpen(false)}
        onComplete={handleOnboardingComplete}
      />

    </div>
  );
};


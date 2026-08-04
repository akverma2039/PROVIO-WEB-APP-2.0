import React, { useState } from 'react';
import {
  ShieldCheck, Wrench, Zap, CheckCircle2, Navigation, MapPin, ArrowRight,
  UserCheck, Phone, Smartphone, Clock, Award, Star, Radio, TrendingUp,
  Coins, Sparkles, ChevronRight, HelpCircle, Briefcase, ChevronDown, Check,
  MessageCircle, HeartHandshake, Layers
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
  
  // Interactive Earnings Estimator state
  const [selectedCategory, setSelectedCategory] = useState<'electrician' | 'plumber' | 'appliance' | 'ac'>('electrician');
  const [jobsPerDay, setJobsPerDay] = useState<number>(4);

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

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

  // Earning rates per job
  const earningRates = {
    electrician: { avgPrice: 350, name: 'Electrician Services' },
    plumber: { avgPrice: 400, name: 'Plumbing Services' },
    appliance: { avgPrice: 500, name: 'Appliance Repairs' },
    ac: { avgPrice: 650, name: 'AC Service & Repair' },
  };

  const monthlyEst = jobsPerDay * earningRates[selectedCategory].avgPrice * 26;

  const faqs = [
    {
      q: "What are the documents required to join Provio as a Pro Partner?",
      a: "All you need is a valid Aadhaar card/ID proof, your phone number, and basic service expertise proof or experience details. Verification takes less than 10 minutes!"
    },
    {
      q: "How do I get paid for completed jobs?",
      a: "Customers pay you directly in cash, UPI, or online upon completion. Provio ensures 100% transparent tracking with instant wallet settlements and zero hidden charges."
    },
    {
      q: "How does the 7 KM location radius work?",
      a: "Your live dashboard automatically fetches customer booking requests within a 7 KM radius from your registered home or current location, ensuring minimal travel time and zero fuel wastage."
    },
    {
      q: "Is there any joining fee or security deposit?",
      a: "No! Joining Provio is 100% free with 0 joining fee. You only take home your hard-earned profits."
    },
    {
      q: "Can I choose my own working hours?",
      a: "Absolutely. Simply switch your status to 'Online' whenever you are ready to take jobs, and turn it 'Offline' when you take a break or finish for the day."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-orange-500 selection:text-white">
      
      {/* Top Header */}
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={onNavigateHome}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white font-black text-xl shadow-md shadow-orange-500/20 font-['Space_Grotesk',sans-serif] group-hover:scale-105 transition-transform">
              P
            </div>
            <div>
              <div className="text-base sm:text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Space_Grotesk',sans-serif]">
                Provio <span className="text-[10px] bg-orange-100 text-orange-700 font-extrabold px-2 py-0.5 rounded-md border border-orange-200">PRO PARTNER</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium hidden sm:block">Technician & Local Specialist Network</div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => window.open('https://wa.me/919311877312?text=Hello%20Provio%2C%20I%20want%20to%20join%20as%20a%20Pro%20Partner', '_blank')}
              className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">WhatsApp Help</span>
            </button>
            <button
              onClick={() => setIsOTPModalOpen(true)}
              className="px-4 py-2 sm:py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-orange-600/20 flex items-center gap-2 cursor-pointer transition-all font-['Space_Grotesk',sans-serif]"
            >
              <Smartphone className="w-4 h-4" />
              <span>Login</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-14 sm:pt-16 sm:pb-20 bg-gradient-to-b from-orange-50/60 via-slate-50 to-white border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-7 text-left space-y-6">
              
              <div className="inline-flex items-center gap-2 bg-white border border-orange-200/90 px-3.5 py-1.5 rounded-full text-orange-800 text-xs font-bold tracking-wide shadow-xs">
                <Radio className="w-3.5 h-3.5 animate-pulse text-orange-600" />
                <span>Verified Local Bookings • 7 KM Radius Only</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight font-['Space_Grotesk',sans-serif] leading-[1.15]">
                Earn More with <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-600">Direct Local Service Jobs</span> in Your City
              </h1>

              <p className="text-slate-600 text-sm sm:text-base font-medium leading-relaxed">
                Join Provio's certified partner network. Receive real-time customer requests straight to your phone with zero joining fees, instant direct customer calls, and 1-tap Google Maps navigation.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  onClick={() => setIsOTPModalOpen(true)}
                  className="px-7 py-4 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-orange-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer font-['Space_Grotesk',sans-serif]"
                >
                  <UserCheck className="w-5 h-5" />
                  <span>Join as Pro Partner Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOTPModalOpen(true)}
                  className="px-6 py-4 bg-white hover:bg-slate-100 text-slate-800 font-bold text-sm border border-slate-200 rounded-2xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-orange-500" />
                  <span>Already a Partner? Login</span>
                </button>
              </div>

              {/* Key Highlights */}
              <div className="pt-4 grid grid-cols-3 gap-3 text-left">
                <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-2xs">
                  <div className="text-lg font-black text-orange-600 font-['Space_Grotesk',sans-serif]">₹0</div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Joining Fee</div>
                </div>
                <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-2xs">
                  <div className="text-lg font-black text-emerald-600 font-['Space_Grotesk',sans-serif]">7 KM</div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Local Job Radius</div>
                </div>
                <div className="p-3 rounded-xl bg-white/80 border border-slate-200/80 shadow-2xs">
                  <div className="text-lg font-black text-amber-600 font-['Space_Grotesk',sans-serif]">100%</div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-0.5">Direct Customer Pay</div>
                </div>
              </div>

            </div>

            {/* Right Interactive Registration Card */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xl shadow-slate-200/50 space-y-5 relative">
                <div className="absolute -top-3.5 right-6 bg-gradient-to-r from-orange-600 to-amber-500 text-white font-extrabold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full shadow-md">
                  FAST ONBOARDING
                </div>

                <div>
                  <h3 className="text-xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
                    Start Receiving Jobs Today
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Enter mobile number to get instant OTP access to your live dashboard.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs shrink-0">
                      +91
                    </div>
                    <input
                      type="tel"
                      placeholder="Enter 10 digit mobile number"
                      onClick={() => setIsOTPModalOpen(true)}
                      readOnly
                      className="w-full bg-transparent text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-hidden cursor-pointer"
                    />
                  </div>

                  <button
                    onClick={() => setIsOTPModalOpen(true)}
                    className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-md shadow-orange-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-['Space_Grotesk',sans-serif]"
                  >
                    <span>Send Verification Code</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant activation in under 5 minutes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>No document upload fee or security deposit</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Direct customer payment via UPI / Cash</span>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Interactive Earnings Estimator Section */}
      <section className="py-14 sm:py-18 bg-white border-b border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black text-orange-600 uppercase tracking-widest bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
              EARNING CALCULATOR
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 font-['Space_Grotesk',sans-serif] mt-3">
              Calculate Your Potential Monthly Income
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">
              See how much you can earn based on your service expertise & daily available hours
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            
            {/* Category selection */}
            <div className="md:col-span-7 space-y-6">
              
              <div>
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
                  1. Select Your Main Profession
                </label>
                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  {(['electrician', 'plumber', 'appliance', 'ac'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                        selectedCategory === cat
                          ? 'bg-orange-50 border-orange-500 text-orange-900 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{earningRates[cat].name}</span>
                      {selectedCategory === cat && <Check className="w-4 h-4 text-orange-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-wider font-['Space_Grotesk',sans-serif]">
                    2. Estimated Jobs Completed Per Day
                  </label>
                  <span className="text-sm font-black text-orange-600 font-['Space_Grotesk',sans-serif]">
                    {jobsPerDay} Jobs / Day
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={jobsPerDay}
                  onChange={(e) => setJobsPerDay(parseInt(e.target.value))}
                  className="w-full accent-orange-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-1">
                  <span>1 job (Part-time)</span>
                  <span>5 jobs (Regular)</span>
                  <span>10 jobs (Full-time)</span>
                </div>
              </div>

            </div>

            {/* Estimated Output Card */}
            <div className="md:col-span-5">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-xl space-y-4 border border-slate-700">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Estimated Monthly Income
                </div>

                <div className="text-3xl sm:text-4xl font-black text-amber-400 font-['Space_Grotesk',sans-serif]">
                  ₹{monthlyEst.toLocaleString('en-IN')}
                  <span className="text-xs text-slate-300 font-medium block mt-1">/ month (based on 26 working days)</span>
                </div>

                <div className="space-y-2 text-xs text-slate-300 pt-3 border-t border-slate-700/80">
                  <div className="flex justify-between">
                    <span>Avg. Rate / Job:</span>
                    <span className="font-bold text-white">₹{earningRates[selectedCategory].avgPrice}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Daily Earnings:</span>
                    <span className="font-bold text-emerald-400">₹{(jobsPerDay * earningRates[selectedCategory].avgPrice).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  onClick={() => setIsOTPModalOpen(true)}
                  className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md font-['Space_Grotesk',sans-serif]"
                >
                  Start Earning This Today
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4 Simple Steps Section */}
      <section className="py-14 sm:py-18 bg-slate-50/80 border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
              How Provio Pro Partner Works
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">
              Start accepting local job requests in 4 straightforward steps
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 relative hover:border-orange-300 transition-all">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 font-black text-sm flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                01
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Register with Mobile
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Verify your phone number with a quick 6-digit OTP code and select your service skills.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 relative hover:border-orange-300 transition-all">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 font-black text-sm flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                02
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Set Your Location
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Save your home base area. You only receive bookings within your preferred 7 KM local radius.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 relative hover:border-orange-300 transition-all">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 font-black text-sm flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                03
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Toggle "ONLINE"
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Turn your status Online when you're available. Get instant sound & screen alerts for new jobs.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 relative hover:border-orange-300 transition-all">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 font-black text-sm flex items-center justify-center font-['Space_Grotesk',sans-serif]">
                04
              </div>
              <h3 className="text-base font-bold text-slate-900 font-['Space_Grotesk',sans-serif]">
                Complete & Collect Pay
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Navigate to customer location via 1-tap Google Maps, perform the work and collect your direct earnings.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Service Categories Supported */}
      <section className="py-14 sm:py-18 bg-white border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
              Who Can Join Provio Pro?
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-2 font-medium">
              We are actively onboarding experienced specialists across these major categories
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-orange-300 transition-all space-y-2 text-center group">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-2xl mx-auto group-hover:scale-110 transition-transform">
                ⚡
              </div>
              <div className="font-bold text-sm text-slate-900 font-['Space_Grotesk',sans-serif]">Electricians</div>
              <div className="text-[11px] text-slate-500">Wiring, MCB, Fan, Light & Socket repairs</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-orange-300 transition-all space-y-2 text-center group">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-2xl mx-auto group-hover:scale-110 transition-transform">
                🔧
              </div>
              <div className="font-bold text-sm text-slate-900 font-['Space_Grotesk',sans-serif]">Plumbers</div>
              <div className="text-[11px] text-slate-500">Pipe leaks, taps, drainage & bathroom fittings</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-orange-300 transition-all space-y-2 text-center group">
              <div className="w-12 h-12 rounded-xl bg-cyan-100 text-cyan-600 flex items-center justify-center text-2xl mx-auto group-hover:scale-110 transition-transform">
                ❄️
              </div>
              <div className="font-bold text-sm text-slate-900 font-['Space_Grotesk',sans-serif]">AC Technicians</div>
              <div className="text-[11px] text-slate-500">AC servicing, gas filling & installation</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-orange-300 transition-all space-y-2 text-center group">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center text-2xl mx-auto group-hover:scale-110 transition-transform">
                🧊
              </div>
              <div className="font-bold text-sm text-slate-900 font-['Space_Grotesk',sans-serif]">Appliance Experts</div>
              <div className="text-[11px] text-slate-500">Washing machine, Fridge, RO & Microwave</div>
            </div>

          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section className="py-14 sm:py-18 bg-slate-50/90 border-b border-slate-200/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-['Space_Grotesk',sans-serif]">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1.5 font-medium">
              Everything you need to know about partnering with Provio
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs transition-all"
              >
                <button
                  onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                  className="w-full px-5 py-4 text-left font-bold text-sm text-slate-900 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="font-['Space_Grotesk',sans-serif]">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                    openFaqIndex === idx ? 'rotate-180 text-orange-600' : ''
                  }`} />
                </button>
                {openFaqIndex === idx && (
                  <div className="px-5 pb-4 text-xs text-slate-600 font-medium leading-relaxed border-t border-slate-100 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Box */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 sm:p-12 text-white text-center shadow-xl space-y-6 relative overflow-hidden border border-slate-800">
            <div className="relative z-10 space-y-4">
              <h2 className="text-2xl sm:text-4xl font-black font-['Space_Grotesk',sans-serif]">
                Ready to Boost Your Daily Service Income?
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto font-medium leading-relaxed">
                Join hundreds of certified electricians, plumbers, and technicians taking local customer orders across your city.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => setIsOTPModalOpen(true)}
                  className="px-8 py-4 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-orange-600/30 transition-all cursor-pointer font-['Space_Grotesk',sans-serif] inline-flex items-center gap-2"
                >
                  <span>Register Free With Mobile OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => window.open('https://wa.me/919311877312?text=Hello%20Provio%20Support%2C%20I%20want%20to%20register', '_blank')}
                  className="px-6 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-slate-700 transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Chat on WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-slate-950 text-slate-400 border-t border-slate-800 py-8 font-sans text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-white font-['Space_Grotesk',sans-serif]">PROVIO</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-400">Professional Partner Portal</span>
          </div>
          <div className="flex items-center gap-5 font-medium text-slate-400">
            <button onClick={() => setIsOTPModalOpen(true)} className="hover:text-white transition-colors cursor-pointer">
              Partner Login
            </button>
            <span className="text-slate-700">•</span>
            <button onClick={onNavigateHome} className="hover:text-white transition-colors cursor-pointer">
              Customer Portal
            </button>
            <span className="text-slate-700">•</span>
            <a
              href="https://wa.me/919311877312"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              Help & Support
            </a>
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

import React, { useState, useEffect, useRef } from 'react';
import {
  X, CheckCircle2, User, Phone, MessageSquare, Building, Landmark, MapPin,
  Wrench, ShieldCheck, Upload, AlertCircle, FileText, Check, Loader2, Sparkles, ArrowRight
} from 'lucide-react';
import { ProProfile, ServiceCategory } from '../types';
import { saveProProfileToFirebase } from '../lib/firebase';

interface ProOnboardingModalProps {
  isOpen: boolean;
  phone: string;
  onClose: () => void;
  onComplete: (profile: ProProfile) => void;
}

export const ProOnboardingModal: React.FC<ProOnboardingModalProps> = ({
  isOpen,
  phone,
  onClose,
  onComplete
}) => {
  const [name, setName] = useState('');
  const [proPhone, setProPhone] = useState(phone);
  const [whatsapp, setWhatsapp] = useState('');
  const [flatHouseNo, setFlatHouseNo] = useState('');
  const [landmark, setLandmark] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [cityAddress, setCityAddress] = useState('');
  const [proLat, setProLat] = useState<number>(28.6139);
  const [proLng, setProLng] = useState<number>(77.2090);

  // Selected Service Categories (Mandatory at least one)
  const [selectedServices, setSelectedServices] = useState<ServiceCategory[]>(['electrical']);
  const [experienceYears, setExperienceYears] = useState('3-5 Years');

  // KYC Document uploads
  const [aadharFrontFile, setAadharFrontFile] = useState<string | null>(null);
  const [aadharBackFile, setAadharBackFile] = useState<string | null>(null);
  const [panCardFile, setPanCardFile] = useState<string | null>(null);

  // Declarations & Terms
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Errors state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Google Maps Autocomplete state
  const [addressPredictions, setAddressPredictions] = useState<Array<{ placeId?: string; description: string; mainText: string; secondaryText: string }>>([]);
  const [isSearchingAutocomplete, setIsSearchingAutocomplete] = useState(false);
  const [showAutocompleteDropdown, setShowAutocompleteDropdown] = useState(false);
  const justSelectedPredictionRef = useRef(false);

  useEffect(() => {
    if (phone) setProPhone(phone);
  }, [phone]);

  // Google Maps Autocomplete Search
  useEffect(() => {
    if (justSelectedPredictionRef.current) {
      justSelectedPredictionRef.current = false;
      setShowAutocompleteDropdown(false);
      setAddressPredictions([]);
      return;
    }

    if (!streetAddress || streetAddress.trim().length < 3) {
      setAddressPredictions([]);
      setShowAutocompleteDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingAutocomplete(true);
      try {
        const res = await fetch(`/api/location/autocomplete?input=${encodeURIComponent(streetAddress)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.predictions && data.predictions.length > 0) {
            setAddressPredictions(data.predictions);
            setShowAutocompleteDropdown(true);
          } else {
            setAddressPredictions([]);
            setShowAutocompleteDropdown(false);
          }
        }
      } catch (err) {
        console.warn('Pro address autocomplete error:', err);
      } finally {
        setIsSearchingAutocomplete(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [streetAddress]);

  if (!isOpen) return null;

  const toggleService = (cat: ServiceCategory) => {
    if (selectedServices.includes(cat)) {
      if (selectedServices.length === 1) return; // Keep at least 1
      setSelectedServices(selectedServices.filter(s => s !== cat));
    } else {
      setSelectedServices([...selectedServices, cat]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      setter(file.name);
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!name.trim()) newErrors.name = 'Full Name is required';
    if (!proPhone.trim()) newErrors.phone = 'Phone number is required';
    if (!flatHouseNo.trim()) newErrors.flatHouseNo = 'Flat or House No. is required';
    if (!streetAddress.trim()) newErrors.streetAddress = 'Address details are required via Google Maps search';
    if (selectedServices.length === 0) newErrors.services = 'Please select at least one service category';
    if (!experienceYears) newErrors.experience = 'Experience is required';
    if (!aadharFrontFile) newErrors.aadharFront = 'Aadhaar Card Front side upload is required';
    if (!aadharBackFile) newErrors.aadharBack = 'Aadhaar Card Back side upload is required';
    if (!acceptedTerms) newErrors.terms = 'You must accept the partner terms and declaration';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const proId = proPhone.replace(/[^0-9]/g, '') || `pro-${Date.now()}`;
      const newProfile: ProProfile = {
        id: proId,
        role: 'pro',
        name: name.trim(),
        phone: proPhone.trim(),
        whatsapp: whatsapp.trim() || undefined,
        flatHouseNo: flatHouseNo.trim(),
        landmark: landmark.trim() || undefined,
        streetAddress: streetAddress.trim(),
        cityAddress: cityAddress.trim() || 'Delhi NCR',
        lat: proLat,
        lng: proLng,
        services: selectedServices,
        experienceYears,
        aadharFrontUrl: aadharFrontFile || 'Aadhaar_Front_Verified.pdf',
        aadharBackUrl: aadharBackFile || 'Aadhaar_Back_Verified.pdf',
        panCardUrl: panCardFile || undefined,
        acceptedTerms: true,
        isOnboarded: true,
        isOnline: true,
        completedJobsCount: 0,
        skippedJobsCount: 0,
        currentActiveBookingId: null,
        createdAt: new Date().toISOString()
      };

      await saveProProfileToFirebase(newProfile);
      onComplete(newProfile);
    } catch (err) {
      console.error('Pro onboarding error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-full bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-2 bg-orange-500/20 text-orange-400 border border-orange-500/30 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Provio Certified Partner Onboarding</span>
          </div>
          <h2 className="text-2xl font-black font-['Space_Grotesk',sans-serif]">
            Complete Professional KYC & Profile
          </h2>
          <p className="text-slate-300 text-xs mt-1">
            Fill your verified details below to start receiving real-time live customer jobs within 7 km.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* Section 1: Contact Details */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5 font-['Space_Grotesk',sans-serif]">
              <User className="w-4 h-4 text-orange-500" />
              1. Professional Info & Contact
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                    }}
                    placeholder="e.g. Ramesh Kumar Verma"
                    className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border ${errors.name ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none`}
                  />
                </div>
                {errors.name && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.name}</p>}
              </div>

              {/* Phone Number (Mandatory) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Phone Number (Mandatory) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={proPhone}
                    onChange={(e) => {
                      setProPhone(e.target.value.replace(/[^0-9+ ]/g, ''));
                      if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                    }}
                    placeholder="e.g. +91 9876543210"
                    className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border ${errors.phone ? 'border-red-500 bg-red-50/20' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none`}
                  />
                </div>
                {errors.phone && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.phone}</p>}
              </div>

              {/* WhatsApp Number (Optional) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value.replace(/[^0-9+ ]/g, ''))}
                    placeholder="e.g. +91 9876543210 for job instant updates"
                    className="w-full pl-9 pr-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Section 2: Address with Google Maps Autocomplete */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5 font-['Space_Grotesk',sans-serif]">
              <MapPin className="w-4 h-4 text-orange-500" />
              2. Pro Base Location & Address
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Flat / House No */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Flat or House No. <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={flatHouseNo}
                      onChange={(e) => {
                        setFlatHouseNo(e.target.value);
                        if (errors.flatHouseNo) setErrors(prev => ({ ...prev, flatHouseNo: '' }));
                      }}
                      placeholder="e.g. Shop 12, Block B / House 402"
                      className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border ${errors.flatHouseNo ? 'border-red-500' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none`}
                    />
                  </div>
                  {errors.flatHouseNo && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.flatHouseNo}</p>}
                </div>

                {/* Nearby Landmark */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nearby Landmark <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Landmark className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="e.g. Opposite Metro Gate 2"
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Street Address & Google Maps Autocomplete */}
              <div className="relative">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Address Search (Google Maps Auto-Suggest) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-orange-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => {
                      setStreetAddress(e.target.value);
                      if (errors.streetAddress) setErrors(prev => ({ ...prev, streetAddress: '' }));
                    }}
                    placeholder="Type locality or street for Google Maps suggestions..."
                    className={`w-full pl-9 pr-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-50 border ${errors.streetAddress ? 'border-red-500' : 'border-slate-200'} rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none`}
                  />
                  {isSearchingAutocomplete && (
                    <div className="absolute right-3 top-3 text-orange-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                  )}
                </div>

                {/* Autocomplete Dropdown */}
                {showAutocompleteDropdown && addressPredictions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Google Maps Verified Suggestions
                    </div>
                    {addressPredictions.map((pred, idx) => (
                      <button
                        key={pred.placeId || idx}
                        type="button"
                        onClick={async () => {
                          justSelectedPredictionRef.current = true;
                          const fullAddress = pred.description || (pred.secondaryText ? `${pred.mainText}, ${pred.secondaryText}` : pred.mainText);
                          setStreetAddress(fullAddress);
                          if (pred.secondaryText) setCityAddress(pred.secondaryText);
                          setShowAutocompleteDropdown(false);
                          setAddressPredictions([]);
                          if (errors.streetAddress) setErrors(prev => ({ ...prev, streetAddress: '' }));

                          // Geocode full address to obtain exact coordinates
                          try {
                            const geoRes = await fetch(`/api/location/geocode?address=${encodeURIComponent(fullAddress)}`);
                            if (geoRes.ok) {
                              const geoData = await geoRes.json();
                              if (geoData.formattedAddress) {
                                setStreetAddress(geoData.formattedAddress);
                              }
                              if (geoData.location?.lat && geoData.location?.lng) {
                                setProLat(geoData.location.lat);
                                setProLng(geoData.location.lng);
                              }
                            }
                          } catch (err) {
                            console.warn('Geocode address error:', err);
                          }
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-orange-50/70 transition-colors flex items-start gap-2.5 cursor-pointer border-b border-slate-100 last:border-b-0"
                      >
                        <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-slate-900 leading-snug">{pred.description || pred.mainText}</div>
                          {pred.secondaryText && (
                            <div className="text-[11px] text-slate-500 font-medium mt-0.5">{pred.secondaryText}</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {errors.streetAddress && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.streetAddress}</p>}
              </div>

            </div>
          </div>

          {/* Section 3: Service Category & Experience */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5 font-['Space_Grotesk',sans-serif]">
              <Wrench className="w-4 h-4 text-orange-500" />
              3. Service Specialties & Experience
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Choose Services You Want to Serve (Mandatory - Select at least 1) <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  
                  {/* Electrician */}
                  <button
                    type="button"
                    onClick={() => toggleService('electrical')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      selectedServices.includes('electrical')
                        ? 'border-orange-500 bg-orange-50/60 text-slate-900 shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                      selectedServices.includes('electrical') ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      ⚡
                    </div>
                    <div>
                      <div className="text-xs font-bold">Electrician</div>
                      <div className="text-[10px] text-slate-500">Wiring & Repairs</div>
                    </div>
                  </button>

                  {/* Plumber */}
                  <button
                    type="button"
                    onClick={() => toggleService('plumbing')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      selectedServices.includes('plumbing')
                        ? 'border-orange-500 bg-orange-50/60 text-slate-900 shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                      selectedServices.includes('plumbing') ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      🔧
                    </div>
                    <div>
                      <div className="text-xs font-bold">Plumber</div>
                      <div className="text-[10px] text-slate-500">Pipes & Leaks</div>
                    </div>
                  </button>

                  {/* Appliance Repair */}
                  <button
                    type="button"
                    onClick={() => toggleService('appliance')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      selectedServices.includes('appliance')
                        ? 'border-orange-500 bg-orange-50/60 text-slate-900 shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                      selectedServices.includes('appliance') ? 'bg-purple-500 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      🧊
                    </div>
                    <div>
                      <div className="text-xs font-bold">Appliance Repair</div>
                      <div className="text-[10px] text-slate-500">AC, Fridge, TV</div>
                    </div>
                  </button>

                </div>
                {errors.services && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.services}</p>}
              </div>

              {/* Experience (Mandatory) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Years of Experience <span className="text-red-500">*</span>
                </label>
                <select
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="1-2 Years">1-2 Years Experience</option>
                  <option value="3-5 Years">3-5 Years Experience</option>
                  <option value="5-8 Years">5-8 Years Experience</option>
                  <option value="8+ Years Master Pro">8+ Years Master Pro</option>
                </select>
              </div>

            </div>
          </div>

          {/* Section 4: Upload Document for KYC */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5 font-['Space_Grotesk',sans-serif]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              4. KYC Document Upload Verification
            </h3>

            <div className="space-y-4">
              
              {/* Aadhaar Front (Mandatory) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aadhaar Card - Front Side <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-orange-50/50 hover:border-orange-400 transition-colors">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700 truncate">
                      {aadharFrontFile || 'Upload Front Image / PDF'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        handleFileUpload(e, setAadharFrontFile);
                        if (errors.aadharFront) setErrors(prev => ({ ...prev, aadharFront: '' }));
                      }}
                      className="hidden"
                    />
                  </label>
                  {aadharFrontFile && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Uploaded
                    </span>
                  )}
                </div>
                {errors.aadharFront && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.aadharFront}</p>}
              </div>

              {/* Aadhaar Back (Mandatory) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aadhaar Card - Back Side <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-orange-50/50 hover:border-orange-400 transition-colors">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700 truncate">
                      {aadharBackFile || 'Upload Back Image / PDF'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        handleFileUpload(e, setAadharBackFile);
                        if (errors.aadharBack) setErrors(prev => ({ ...prev, aadharBack: '' }));
                      }}
                      className="hidden"
                    />
                  </label>
                  {aadharBackFile && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Uploaded
                    </span>
                  )}
                </div>
                {errors.aadharBack && <p className="text-[11px] font-bold text-red-500 mt-1">{errors.aadharBack}</p>}
              </div>

              {/* PAN Card (Optional) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PAN Card <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-orange-50/50 hover:border-orange-400 transition-colors">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700 truncate">
                      {panCardFile || 'Upload PAN Card (Optional)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileUpload(e, setPanCardFile)}
                      className="hidden"
                    />
                  </label>
                  {panCardFile && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Uploaded
                    </span>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Section 5: Terms and Conditions for PROs & Declaration */}
          <div className="border-t border-slate-100 pt-5">
            <div className={`p-4 rounded-2xl border transition-colors ${
              errors.terms ? 'border-red-300 bg-red-50/30' : 'border-slate-200 bg-slate-50'
            }`}>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (errors.terms) setErrors(prev => ({ ...prev, terms: '' }));
                  }}
                  className="mt-0.5 w-4 h-4 rounded text-orange-600 border-slate-300 focus:ring-orange-500 cursor-pointer"
                />
                <div className="text-xs text-slate-700 font-medium leading-relaxed">
                  <span className="font-bold text-slate-900">Partner Terms & Declaration:</span> I hereby declare that all submitted documents and experience info are authentic. I agree to provide services within the 7 km radius operating guidelines and follow safety protocol.
                </div>
              </label>
              {errors.terms && <p className="text-[11px] font-bold text-red-500 mt-2">{errors.terms}</p>}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 font-['Space_Grotesk',sans-serif]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Submitting & Verifying KYC...</span>
                </>
              ) : (
                <>
                  <span>Submit Partner Application & Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

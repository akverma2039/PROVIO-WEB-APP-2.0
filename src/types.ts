export type ServiceCategory = 'electrical' | 'plumbing' | 'appliance';

export interface ServiceSubCategory {
  id: string;
  title: string;
  description: string;
  category: ServiceCategory;
  estimatedPrice: number;
  popularFor: string;
}

export interface ServiceOffer {
  id: string;
  category: ServiceCategory;
  title: string;
  subtitle: string;
  description: string;
  iconName: 'electric' | 'plumber' | 'appliance';
  image: string;
  buttonText: string;
  subCategories: ServiceSubCategory[];
}

export interface Technician {
  id: string;
  name: string;
  title: string;
  category: ServiceCategory;
  avatar: string;
  rating: number;
  reviewsCount: number;
  badge: string;
  status: 'available' | 'busy' | 'offline' | 'en_route' | 'in_progress' | 'completed';
  distanceMiles: number;
  etaMinutes: number;
  phone: string;
  vehicle: string;
  lat: number;
  lng: number;
}

export type BookingStatus = 'searching' | 'assigned' | 'en_route' | 'arrived' | 'in_progress' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  userId: string;
  customerName?: string;
  customerPhone?: string;
  serviceCategory: ServiceCategory;
  serviceTitle: string;
  issueDescription: string;
  address: string;
  flatHouseNo?: string;
  landmark?: string;
  customerLat?: number;
  customerLng?: number;
  isFlash30Min: boolean;
  scheduledTime?: string;
  status: BookingStatus;
  technician?: Technician;
  technicianLat?: number;
  technicianLng?: number;
  acceptedByProId?: string;
  skippedByProIds?: string[];
  priceBreakdown: {
    baseLabor: number;
    diagnosticFee: number;
    flashGuaranteeDiscount: number;
    total: number;
  };
  createdAt: string;
  etaSecondsRemaining?: number;
  rating?: number;
  reviewNote?: string;
}

export interface ProProfile {
  id: string;
  role: 'pro';
  name: string;
  phone: string;
  whatsapp?: string;
  flatHouseNo: string;
  landmark?: string;
  streetAddress: string;
  cityAddress: string;
  lat?: number;
  lng?: number;
  services: ServiceCategory[];
  experienceYears: string;
  aadharFrontUrl?: string;
  aadharBackUrl?: string;
  panCardUrl?: string;
  acceptedTerms: boolean;
  isOnboarded: boolean;
  isOnline: boolean;
  completedJobsCount: number;
  skippedJobsCount: number;
  currentActiveBookingId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface SavedAddress {
  id: string;
  label: string; // e.g. "Home", "Rental Property", "Office"
  street: string;
  apt?: string;
  city: string;
  zip: string;
  isDefault: boolean;
}

export interface SavedPayment {
  id: string;
  brand: 'visa' | 'mastercard' | 'amex' | 'apple_pay';
  last4: string;
  exp: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  role: 'customer';
  name: string;
  email: string;
  phone: string;
  avatar: string;
  addresses: SavedAddress[];
  paymentMethods: SavedPayment[];
  flashClaimsCount: number;
  memberSince: string;
}

export interface AIDiagnosisResult {
  diagnosis: string;
  category: ServiceCategory;
  urgency: 'Standard' | 'Urgent' | 'Immediate Safety Danger';
  estimatedCostMin: number;
  estimatedCostMax: number;
  recommendedService: string;
  safetyAdvice: string[];
}

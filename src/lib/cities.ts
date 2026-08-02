export interface CityConfig {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  state: string;
  tagline: string;
  lat: number;
  lng: number;
  boundingRadiusKm: number;
  metaTitle: string;
  metaDescription: string;
  serviceAreas: string[];
  avgArrivalMins: number;
  activeProsCount: number;
  satisfiedCustomers: string;
  heroHeadline: string;
  heroSubheadline: string;
  faqs: { question: string; answer: string }[];
  reviews: { id: string; author: string; rating: number; text: string; location: string; date: string }[];
}

// Master Database of Cities (Scalable - adding a new record automatically enables URLs /noida, /noida/electrician etc.)
export const CITIES_DATABASE: CityConfig[] = [
  {
    id: 'city-delhi',
    name: 'Delhi',
    slug: 'delhi',
    isActive: true,
    state: 'Delhi NCR',
    tagline: 'Fastest 30-Min Doorstep Home Services in Delhi',
    lat: 28.6139,
    lng: 77.2090,
    boundingRadiusKm: 25,
    metaTitle: 'Verified Electrician & Plumbing Services in Delhi | Provio',
    metaDescription: 'Book verified electricians and plumbers in Delhi. Fast 30-min doorstep service, transparent pricing, and trusted background-checked professionals in Delhi NCR.',
    serviceAreas: [
      'Connaught Place',
      'South Delhi',
      'Vasant Kunj',
      'Dwarka',
      'Rohini',
      'Saket',
      'Lajpat Nagar',
      'Karol Bagh',
      'Janakpuri',
      'Hauz Khas',
      'Pitampura',
      'Greater Kailash'
    ],
    avgArrivalMins: 18,
    activeProsCount: 142,
    satisfiedCustomers: '28,400+',
    heroHeadline: 'Verified Electricians & Plumbers in Delhi',
    heroSubheadline: 'Licensed Delhi professionals dispatched to your doorstep within 30 minutes with transparent pricing and warranty.',
    faqs: [
      {
        question: 'How quickly can a Provio technician arrive in Delhi?',
        answer: 'Our average arrival time in Delhi is 18 to 30 minutes. Once you confirm your booking, our nearest GPS-tracked professional is instantly dispatched.'
      },
      {
        question: 'Which areas of Delhi does Provio cover?',
        answer: 'We cover all major Delhi sectors including South Delhi, Dwarka, Connaught Place, Rohini, Vasant Kunj, Saket, Lajpat Nagar, Karol Bagh, Janakpuri, and Hauz Khas.'
      },
      {
        question: 'Are Delhi Provio technicians background checked?',
        answer: 'Yes! Every Provio technician in Delhi undergoes strict identity verification, Aadhaar/PAN check, and background verification before taking service calls.'
      },
      {
        question: 'What is the pricing model for home services in Delhi?',
        answer: 'Our inspection and base labor start at ₹199 with zero hidden charges. You receive an itemized quote before any repair work begins.'
      }
    ],
    reviews: [
      {
        id: 'rev-d1',
        author: 'Rohan Sharma',
        rating: 5,
        text: 'AC leaked water in South Delhi during summer heat. Provio electrician Marcus arrived in 22 mins and fixed the line on the spot!',
        location: 'Saket, Delhi',
        date: '2 days ago'
      },
      {
        id: 'rev-d2',
        author: 'Priya Malhotra',
        rating: 5,
        text: 'Main circuit breaker kept tripping at night in Dwarka. Super professional technician, fixed bad wiring within 30 minutes.',
        location: 'Dwarka Sector 12, Delhi',
        date: '1 week ago'
      },
      {
        id: 'rev-d3',
        author: 'Vikram Sethi',
        rating: 5,
        text: 'Prompt plumbing service in Vasant Kunj for kitchen sink clog. Fair pricing and clean work.',
        location: 'Vasant Kunj, Delhi',
        date: '2 weeks ago'
      }
    ]
  },
  {
    id: 'city-gurugram',
    name: 'Gurugram',
    slug: 'gurugram',
    isActive: true,
    state: 'Haryana',
    tagline: '30-Min On-Demand Home Repair Pros in Gurugram',
    lat: 28.4595,
    lng: 77.0266,
    boundingRadiusKm: 20,
    metaTitle: 'Electrician & Plumbing Services in Gurugram | Provio',
    metaDescription: 'Book verified electricians and plumbers in Gurugram with same-day 30-min doorstep service, transparent fixed pricing, and 30-day service warranty.',
    serviceAreas: [
      'Cyber City',
      'Golf Course Road',
      'Sohna Road',
      'DLF Phase 1-5',
      'Sector 56',
      'Sector 14',
      'MG Road',
      'HUDA City Centre',
      'Nirvana Country',
      'Golf Course Ext',
      'Sector 82-95',
      'Palam Vihar'
    ],
    avgArrivalMins: 15,
    activeProsCount: 118,
    satisfiedCustomers: '21,900+',
    heroHeadline: 'Doorstep Electricians & Plumbers in Gurugram',
    heroSubheadline: 'Top-rated, background-checked technicians in Gurugram arriving at your apartment or office in under 30 minutes.',
    faqs: [
      {
        question: 'Do you serve high-rise apartments and gated societies in Gurugram?',
        answer: 'Yes! Our Gurugram technicians frequently serve gated communities across Golf Course Road, Sohna Road, Cyber City, and DLF Phases 1 through 5.'
      },
      {
        question: 'How fast is the Flash dispatch in Gurugram?',
        answer: 'With over 100+ active pros on the road in Gurugram, our average response time is under 15-20 minutes.'
      },
      {
        question: 'Do Provio pros carry spare parts for electrical and plumbing repairs?',
        answer: 'Yes, our service vans carry standard switches, MCBs, copper pipes, washers, and taps. All parts used carry manufacturer warranties.'
      },
      {
        question: 'What payment options are supported in Gurugram?',
        answer: 'You can pay via UPI (Google Pay, PhonePe, Paytm), credit/debit cards, or Cash on Completion after the service.'
      }
    ],
    reviews: [
      {
        id: 'rev-g1',
        author: 'Ananya Gupta',
        rating: 5,
        text: 'Unclogged our master bathroom drain in DLF Phase 5 within 20 minutes of booking. Best home repair service in Gurgaon!',
        location: 'Golf Course Road, Gurugram',
        date: 'Yesterday'
      },
      {
        id: 'rev-g2',
        author: 'Amitabh Choudhury',
        rating: 5,
        text: 'Washing machine stopped spinning. Technician David diagnosed worn belt immediately and replaced it. Very polite service.',
        location: 'Sohna Road, Gurugram',
        date: '3 days ago'
      },
      {
        id: 'rev-g3',
        author: 'Kavita Roy',
        rating: 5,
        text: 'Used Provio for complete lighting setup in our Cyber City startup office. Fast, professional, and properly invoiced.',
        location: 'DLF Cyber City, Gurugram',
        date: '5 days ago'
      }
    ]
  }
];

// Helper functions for dynamic lookup
export function getAllCities(): CityConfig[] {
  return CITIES_DATABASE;
}

export function getActiveCities(): CityConfig[] {
  return CITIES_DATABASE.filter(c => c.isActive);
}

export function getCityBySlug(slug: string): CityConfig | undefined {
  if (!slug) return undefined;
  const cleanSlug = slug.toLowerCase().trim();
  return CITIES_DATABASE.find(c => c.slug === cleanSlug);
}

// Distance calculation to match coordinates to nearest supported city
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function detectCityFromCoords(lat: number, lng: number): CityConfig | null {
  const activeCities = getActiveCities();
  let closestCity: CityConfig | null = null;
  let minDistance = Infinity;

  for (const city of activeCities) {
    const dist = calculateDistanceKm(lat, lng, city.lat, city.lng);
    if (dist <= city.boundingRadiusKm && dist < minDistance) {
      minDistance = dist;
      closestCity = city;
    }
  }

  return closestCity;
}

export function detectCityFromAddressString(addressStr: string): CityConfig | null {
  if (!addressStr) return null;
  const lower = addressStr.toLowerCase();
  
  if (lower.includes('delhi') || lower.includes('new delhi')) {
    return getCityBySlug('delhi') || null;
  }
  if (lower.includes('gurugram') || lower.includes('gurgaon')) {
    return getCityBySlug('gurugram') || null;
  }

  // Check all active cities dynamically
  for (const city of getActiveCities()) {
    if (lower.includes(city.slug) || lower.includes(city.name.toLowerCase())) {
      return city;
    }
  }
  return null;
}

// Cookie & LocalStorage persistence
const CITY_STORAGE_KEY = 'provio_selected_city';

export function getStoredCitySlug(): string | null {
  try {
    const localVal = localStorage.getItem(CITY_STORAGE_KEY);
    if (localVal && getCityBySlug(localVal)?.isActive) {
      return localVal;
    }
    // Fallback to cookie check
    const match = document.cookie.match(new RegExp('(^| )' + CITY_STORAGE_KEY + '=([^;]+)'));
    if (match && match[2] && getCityBySlug(match[2])?.isActive) {
      return match[2];
    }
  } catch (e) {
    console.warn('Storage read error:', e);
  }
  return null;
}

export function setStoredCitySlug(slug: string): void {
  try {
    const cleanSlug = slug.toLowerCase().trim();
    localStorage.setItem(CITY_STORAGE_KEY, cleanSlug);
    // Set cookie for 365 days
    document.cookie = `${CITY_STORAGE_KEY}=${cleanSlug}; path=/; max-age=31536000; SameSite=Lax`;
  } catch (e) {
    console.warn('Storage write error:', e);
  }
}

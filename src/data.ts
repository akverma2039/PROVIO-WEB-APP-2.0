import { ServiceOffer, Technician, UserProfile, Booking } from './types';

export const INITIAL_SERVICES: ServiceOffer[] = [
  {
    id: 'electrical-service',
    category: 'electrical',
    title: 'Electrical Service',
    subtitle: 'Flash Guarantee • 30 Min Arrival',
    description: 'Rewiring, installations, and repairs by certified professionals.',
    iconName: 'electric',
    image: 'https://res.cloudinary.com/dms5iulca/image/upload/v1785500822/Provio-Electrician_fl64m4.png?auto=format&fit=crop&w=800&q=80',
    buttonText: 'Book Electrician',
    subCategories: [
      { id: 'el-1', title: 'Outlet & Switch Repair', description: 'Fix dead outlets, sparking switches, or flickering lights.', category: 'electrical', estimatedPrice: 79, popularFor: 'Dead outlets, sparking' },
      { id: 'el-2', title: 'Circuit Breaker & Panel Upgrade', description: 'Tripping breakers, panel replacement, and load upgrades.', category: 'electrical', estimatedPrice: 149, popularFor: 'Frequent tripping, buzz sound' },
      { id: 'el-3', title: 'Light Fixture & Fan Installation', description: 'Ceiling fans, chandeliers, recess lights, and smart switches.', category: 'electrical', estimatedPrice: 99, popularFor: 'Ceiling fans, chandeliers' },
      { id: 'el-4', title: 'Emergency Electrical Repair', description: 'Complete power loss, exposed live wires, burning smell.', category: 'electrical', estimatedPrice: 129, popularFor: 'Power outage, burning smell' }
    ]
  },
  {
    id: 'plumber-service',
    category: 'plumbing',
    title: 'Plumber Service',
    subtitle: 'Flash Guarantee • 30 Min Arrival',
    description: 'Leaky pipes, clogs, and full system maintenance.',
    iconName: 'plumber',
    image: 'https://res.cloudinary.com/dms5iulca/image/upload/v1785500815/Provio-Plumber_vfmtnb.png?auto=format&fit=crop&w=800&q=80',
    buttonText: 'Book Plumber',
    subCategories: [
      { id: 'pl-1', title: 'Pipe Leak & Water Line Repair', description: 'Under-sink leaks, copper line patches, water pressure issues.', category: 'plumbing', estimatedPrice: 89, popularFor: 'Under-sink water pools, burst pipe' },
      { id: 'pl-2', title: 'Drain Unclogging & Hydro-Jetting', description: 'Slow sink, backing-up shower, main line sewer clog clearance.', category: 'plumbing', estimatedPrice: 95, popularFor: 'Slow draining, standing water' },
      { id: 'pl-3', title: 'Water Heater Repair & Service', description: 'No hot water, leaking tank, noise or thermostat replacement.', category: 'plumbing', estimatedPrice: 139, popularFor: 'Cold showers, leaking tank' },
      { id: 'pl-4', title: 'Toilet & Faucet Repair/Install', description: 'Running toilets, dripping faucets, garbage disposal installs.', category: 'plumbing', estimatedPrice: 85, popularFor: 'Running toilet, leaky faucet' }
    ]
  },
  {
    id: 'appliance-repair',
    category: 'appliance',
    title: 'Appliance Repair',
    subtitle: 'Flash Guarantee • 30 Min Arrival',
    description: 'Expert repair for AC, washing machines, and refrigerators.',
    iconName: 'appliance',
    image: 'https://res.cloudinary.com/dms5iulca/image/upload/v1785500994/Provio-Appliance_Repair_ylcdvh.png?auto=format&fit=crop&w=800&q=80',
    buttonText: 'Book Appliance Expert',
    subCategories: [
      { id: 'ap-1', title: 'Washing Machine & Dryer Repair', description: 'Won’t spin, leaking water, loud squeaking, no heat.', category: 'appliance', estimatedPrice: 99, popularFor: 'Washing machine won’t drain/spin' },
      { id: 'ap-2', title: 'Refrigerator & Freezer Repair', description: 'Not cooling, ice maker broken, compressor buzzing.', category: 'appliance', estimatedPrice: 119, popularFor: 'Food spoiling, ice leak' },
      { id: 'ap-3', title: 'AC & HVAC Maintenance/Repair', description: 'Warm air blowing, freon recharge, thermostat fix.', category: 'appliance', estimatedPrice: 129, popularFor: 'AC blowing warm, refrigerant leak' },
      { id: 'ap-4', title: 'Dishwasher & Oven Repair', description: 'Dishes coming out dirty, oven not heating, error codes.', category: 'appliance', estimatedPrice: 89, popularFor: 'Dishwasher water standing, oven cold' }
    ]
  }
];

export const MOCK_TECHNICIANS: Technician[] = [
  {
    id: 'tech-1',
    name: 'Marcus Vance',
    title: 'Master Electrician',
    category: 'electrical',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
    rating: 4.95,
    reviewsCount: 342,
    badge: '⚡ Flash Certified Pro',
    status: 'available',
    distanceMiles: 1.4,
    etaMinutes: 12,
    phone: '(555) 321-8890',
    vehicle: 'Provio Service Van #402 (Ford Transit)',
    lat: 37.7749,
    lng: -122.4194
  },
  {
    id: 'tech-2',
    name: 'David Chen',
    title: 'Senior Plumbing Specialist',
    category: 'plumbing',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    rating: 4.98,
    reviewsCount: 512,
    badge: '⚡ Flash Certified Pro',
    status: 'available',
    distanceMiles: 0.9,
    etaMinutes: 8,
    phone: '(555) 890-4411',
    vehicle: 'Provio Plumbing Truck #118',
    lat: 37.7752,
    lng: -122.418
  },
  {
    id: 'tech-3',
    name: 'Sarah Miller',
    title: 'Master Appliance Technician',
    category: 'appliance',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
    rating: 4.92,
    reviewsCount: 289,
    badge: '⚡ Flash Certified Pro',
    status: 'available',
    distanceMiles: 2.1,
    etaMinutes: 15,
    phone: '(555) 762-1092',
    vehicle: 'Provio Tech Van #305',
    lat: 37.774,
    lng: -122.421
  }
];

export const INITIAL_USER: UserProfile = {
  id: 'usr-101',
  role: 'customer',
  name: '',
  email: '',
  phone: '',
  avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
  memberSince: 'March 2024',
  flashClaimsCount: 0,
  addresses: [],
  paymentMethods: []
};

export const INITIAL_BOOKINGS: Booking[] = [];

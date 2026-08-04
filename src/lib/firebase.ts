import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  getDocFromServer,
  query,
  orderBy,
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Booking, UserProfile, Technician, ProProfile, BookingStatus } from '../types';
import { calculateDistanceKm } from './distance';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with auto-detect long polling for web/iframe compatibility & specific database ID
function initFirestoreInstance() {
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    }, firebaseConfig.firestoreDatabaseId);
  } catch (e) {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = initFirestoreInstance();

const BOOKINGS_COLLECTION = 'bookings';
const USER_PROFILES_COLLECTION = 'user_profiles';
const TECHNICIANS_COLLECTION = 'technicians';
const PRO_PROFILES_COLLECTION = 'pro_profiles';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  console.warn(`[Firestore ${operationType} Error at ${path}]:`, errMsg);
}

// Connection test on initialization
async function testFirestoreConnection() {
  try {
    const testDocRef = doc(db, 'system_health', 'connection');
    await getDocFromServer(testDocRef);
  } catch (error) {
    if (error instanceof Error && (error.message.includes('offline') || error.message.includes('unavailable'))) {
      console.warn('Firestore operating in offline fallback mode:', error.message);
    }
  }
}
testFirestoreConnection();

/**
 * Helper to strip out undefined field values before sending to Firestore
 */
function cleanUndefinedFields<T extends Record<string, any>>(obj: T): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        cleaned[key] = cleanUndefinedFields(value);
      } else {
        cleaned[key] = value;
      }
    }
  }
  return cleaned;
}

/**
 * Save a new or updated booking to Firestore
 */
export async function saveBookingToFirebase(booking: Booking): Promise<void> {
  try {
    const bookingRef = doc(db, BOOKINGS_COLLECTION, booking.id);
    await setDoc(bookingRef, cleanUndefinedFields({
      ...booking,
      updatedAt: new Date().toISOString()
    }), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${BOOKINGS_COLLECTION}/${booking.id}`);
  }
}

/**
 * Fetch all bookings from Firestore
 */
export async function fetchBookingsFromFirebase(): Promise<Booking[]> {
  try {
    const bookingsQuery = query(
      collection(db, BOOKINGS_COLLECTION),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(bookingsQuery);
    const bookingsList: Booking[] = [];
    snapshot.forEach((docSnap) => {
      bookingsList.push(docSnap.data() as Booking);
    });
    return bookingsList;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, BOOKINGS_COLLECTION);
    return [];
  }
}

/**
 * Real-time subscription to bookings collection
 */
export function subscribeToBookingsFromFirebase(onBookingsUpdated: (bookings: Booking[]) => void): () => void {
  try {
    const bookingsQuery = query(
      collection(db, BOOKINGS_COLLECTION),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(bookingsQuery, (snapshot) => {
      const bookingsList: Booking[] = [];
      snapshot.forEach((docSnap) => {
        bookingsList.push(docSnap.data() as Booking);
      });
      onBookingsUpdated(bookingsList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, BOOKINGS_COLLECTION);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, BOOKINGS_COLLECTION);
    return () => {};
  }
}

/**
 * Save user profile and saved addresses to Firestore
 */
export async function saveProfileToFirebase(userProfile: UserProfile): Promise<void> {
  try {
    const profileRef = doc(db, USER_PROFILES_COLLECTION, userProfile.id || 'default_user');
    await setDoc(profileRef, cleanUndefinedFields({
      ...userProfile,
      role: 'customer',
      updatedAt: new Date().toISOString()
    }), { merge: true });
  } catch (error) {
    console.error('Error saving profile to Firestore:', error);
  }
}

/**
 * Fetch user profile from Firestore
 */
export async function fetchProfileFromFirebase(userId: string = 'default_user'): Promise<UserProfile | null> {
  try {
    const profileRef = doc(db, USER_PROFILES_COLLECTION, userId);
    const docSnap = await getDoc(profileRef);
    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        role: 'customer'
      } as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Error fetching profile from Firestore:', error);
    return null;
  }
}

/**
 * Fetch technicians from Firestore collection
 */
export async function fetchTechniciansFromFirebase(category?: string): Promise<Technician[]> {
  try {
    const techRef = collection(db, TECHNICIANS_COLLECTION);
    const snapshot = await getDocs(techRef);
    const list: Technician[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Technician);
    });

    if (category) {
      return list.filter(t => t.category === category);
    }
    return list;
  } catch (error) {
    console.error('Error fetching technicians from Firestore:', error);
    return [];
  }
}

/**
 * Seed initial technicians into Firestore if collection is empty
 */
export async function seedInitialTechniciansInFirebase(initialTechs: Technician[]): Promise<void> {
  try {
    const currentTechs = await fetchTechniciansFromFirebase();
    if (currentTechs.length === 0) {
      for (const tech of initialTechs) {
        const techDoc = doc(db, TECHNICIANS_COLLECTION, tech.id);
        await setDoc(techDoc, tech);
      }
    }
  } catch (error) {
    console.error('Error seeding technicians into Firestore:', error);
  }
}

/**
 * Update technician status in Firestore
 */
export async function updateTechnicianStatusInFirebase(techId: string, status: 'available' | 'busy' | 'offline'): Promise<void> {
  try {
    const techRef = doc(db, TECHNICIANS_COLLECTION, techId);
    await setDoc(techRef, { status, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (error) {
    console.error('Error updating technician status in Firestore:', error);
  }
}

/**
 * Save or update Pro Profile in Firestore
 */
export async function saveProProfileToFirebase(proProfile: ProProfile): Promise<void> {
  try {
    const proRef = doc(db, PRO_PROFILES_COLLECTION, proProfile.id);
    await setDoc(proRef, cleanUndefinedFields({
      ...proProfile,
      role: 'pro',
      updatedAt: new Date().toISOString()
    }), { merge: true });
  } catch (error) {
    console.error('Error saving pro profile to Firestore:', error);
  }
}

/**
 * Fetch Pro Profile by phone/ID from Firestore
 */
export async function fetchProProfileFromFirebase(proId: string): Promise<ProProfile | null> {
  try {
    // 1. Try direct doc ID lookup
    const proRef = doc(db, PRO_PROFILES_COLLECTION, proId);
    const docSnap = await getDoc(proRef);
    if (docSnap.exists()) {
      return {
        ...docSnap.data(),
        role: 'pro'
      } as ProProfile;
    }

    // 2. Fallback: Search collection by matching clean phone number digits
    const cleanDigits = proId.replace(/\D/g, '');
    if (cleanDigits.length >= 8) {
      const proSnapshot = await getDocs(collection(db, PRO_PROFILES_COLLECTION));
      let found: ProProfile | null = null;
      proSnapshot.forEach((d) => {
        const data = d.data();
        const pPhone = (data.phone || '').replace(/\D/g, '');
        if (pPhone && (pPhone.endsWith(cleanDigits) || cleanDigits.endsWith(pPhone))) {
          found = {
            ...data,
            role: 'pro'
          } as ProProfile;
        }
      });
      if (found) return found;
    }

    return null;
  } catch (error) {
    console.error('Error fetching pro profile from Firestore:', error);
    return null;
  }
}

/**
 * Search Firestore database for Pros who are ONLINE, serve the requested service category,
 * and are located within the maximum radius (7.0 KM default) of the customer's coordinates.
 */
export async function fetchOnlineProsFromDatabase(
  serviceCategory: string,
  customerLat: number = 28.6139,
  customerLng: number = 77.2090,
  maxRadiusKm: number = 7.0
): Promise<{ matchingPros: ProProfile[]; reason?: string }> {
  try {
    const matchingPros: ProProfile[] = [];

    // 1. Fetch pro_profiles collection from Firestore
    const proRef = collection(db, PRO_PROFILES_COLLECTION);
    const snapshot = await getDocs(proRef);

    snapshot.forEach((docSnap) => {
      const pro = docSnap.data() as ProProfile;
      
      // Filter 1: Must be explicitly online
      if (!pro.isOnline) return;

      // Filter 2: Service category match
      const reqCat = (serviceCategory || '').toLowerCase();
      const proServices = (pro.services || []).map(s => s.toLowerCase());

      const categoryMatches =
        proServices.length === 0 ||
        proServices.some(s =>
          s.includes(reqCat) ||
          reqCat.includes(s) ||
          (reqCat.includes('electric') && (s.includes('electric') || s.includes('wire'))) ||
          (reqCat.includes('plumb') && (s.includes('plumb') || s.includes('pipe'))) ||
          (reqCat.includes('appliance') && (s.includes('appliance') || s.includes('ac')))
        );

      if (!categoryMatches) return;

      // Filter 3: Same Radius constraint (<= 7.0 KM)
      const pLat = pro.lat || 28.6139;
      const pLng = pro.lng || 77.2090;
      const dist = calculateDistanceKm(customerLat, customerLng, pLat, pLng);

      if (dist <= maxRadiusKm) {
        matchingPros.push({
          ...pro,
          lat: pLat,
          lng: pLng
        });
      }
    });

    // 2. Also check technicians collection if pro_profiles has no match
    if (matchingPros.length === 0) {
      const techRef = collection(db, TECHNICIANS_COLLECTION);
      const techSnap = await getDocs(techRef);

      techSnap.forEach((docSnap) => {
        const tech = docSnap.data() as Technician;
        const isOnline = tech.status === 'available';
        if (!isOnline) return;

        const reqCat = (serviceCategory || '').toLowerCase();
        const techCat = (tech.category || '').toLowerCase();
        const categoryMatches = techCat.includes(reqCat) || reqCat.includes(techCat);
        if (!categoryMatches) return;

        const pLat = tech.lat || 28.6139;
        const pLng = tech.lng || 77.2090;
        const dist = calculateDistanceKm(customerLat, customerLng, pLat, pLng);

        if (dist <= maxRadiusKm) {
          matchingPros.push({
            id: tech.id,
            role: 'pro',
            name: tech.name,
            phone: tech.phone || '+91 9876543210',
            flatHouseNo: '101',
            streetAddress: 'Connaught Place',
            cityAddress: 'New Delhi',
            services: [tech.category],
            experienceYears: '5',
            acceptedTerms: true,
            isOnboarded: true,
            isOnline: true,
            completedJobsCount: tech.reviewsCount || 100,
            skippedJobsCount: 0,
            lat: pLat,
            lng: pLng,
            createdAt: new Date().toISOString()
          });
        }
      });
    }

    if (matchingPros.length === 0) {
      return {
        matchingPros: [],
        reason: "Our Pro is busy right now to fix issue at somewhere . Please try after some time."
      };
    }

    // Sort matching online pros by distance (closest first)
    matchingPros.sort((a, b) => {
      const distA = calculateDistanceKm(customerLat, customerLng, a.lat || 28.6139, a.lng || 77.2090);
      const distB = calculateDistanceKm(customerLat, customerLng, b.lat || 28.6139, b.lng || 77.2090);
      return distA - distB;
    });

    return { matchingPros };
  } catch (error) {
    console.error('Error querying online pros from Firestore:', error);
    return { matchingPros: [] };
  }
}

/**
 * Check if a phone number is registered as 'customer' or 'pro' in Firestore
 */
export async function checkPhoneRegistrationRole(phone: string): Promise<{ isRegistered: boolean; role?: 'customer' | 'pro' }> {
  try {
    const cleanDigits = phone.replace(/\D/g, '');
    if (!cleanDigits || cleanDigits.length < 5) {
      return { isRegistered: false };
    }

    // Check user_profiles (customers)
    const userSnapshot = await getDocs(collection(db, USER_PROFILES_COLLECTION));
    let foundRole: 'customer' | 'pro' | undefined = undefined;

    userSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const uPhone = (data.phone || '').replace(/\D/g, '');
      if (uPhone && cleanDigits.length >= 8 && (uPhone.endsWith(cleanDigits) || cleanDigits.endsWith(uPhone))) {
        foundRole = 'customer';
      }
    });

    if (foundRole) {
      return { isRegistered: true, role: foundRole };
    }

    // Check pro_profiles (pros)
    const proSnapshot = await getDocs(collection(db, PRO_PROFILES_COLLECTION));
    proSnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const pPhone = (data.phone || '').replace(/\D/g, '');
      if (pPhone && cleanDigits.length >= 8 && (pPhone.endsWith(cleanDigits) || cleanDigits.endsWith(pPhone))) {
        foundRole = 'pro';
      }
    });

    if (foundRole) {
      return { isRegistered: true, role: foundRole };
    }

    return { isRegistered: false };
  } catch (error) {
    console.error('Error checking phone role in Firestore:', error);
    return { isRegistered: false };
  }
}

/**
 * Subscribe to Pro Profile real-time updates
 */
export function subscribeToProProfile(proId: string, onProUpdated: (pro: ProProfile | null) => void): () => void {
  try {
    const proRef = doc(db, PRO_PROFILES_COLLECTION, proId);
    return onSnapshot(proRef, (docSnap) => {
      if (docSnap.exists()) {
        onProUpdated(docSnap.data() as ProProfile);
      } else {
        onProUpdated(null);
      }
    }, (error) => {
      console.error('Error subscribing to pro profile:', error);
    });
  } catch (error) {
    console.error('Error setting up pro profile listener:', error);
    return () => {};
  }
}

/**
 * Toggle Pro online/offline status and store location in Firestore
 */
export async function updateProOnlineStatusInFirebase(
  proId: string,
  isOnline: boolean,
  location?: { lat: number; lng: number }
): Promise<void> {
  try {
    const proRef = doc(db, PRO_PROFILES_COLLECTION, proId);
    const updateData: any = {
      isOnline,
      updatedAt: new Date().toISOString()
    };
    if (location) {
      updateData.lat = location.lat;
      updateData.lng = location.lng;
    }
    await setDoc(proRef, updateData, { merge: true });
  } catch (error) {
    console.error('Error updating pro online status:', error);
  }
}

/**
 * Pro Accepts a Booking
 */
export async function acceptBookingByPro(bookingId: string, pro: ProProfile): Promise<void> {
  try {
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);
    const technicianObj: Technician = {
      id: pro.id,
      name: pro.name,
      title: `Certified Master ${(pro.services && pro.services[0]) || 'Technician'}`,
      category: (pro.services && pro.services[0]) || 'electrical',
      avatar: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=200&q=80',
      rating: 4.9,
      reviewsCount: 148,
      badge: 'Verified Pro Partner',
      status: 'en_route',
      distanceMiles: 1.8,
      etaMinutes: 15,
      phone: pro.phone,
      vehicle: 'Provio Service Van',
      lat: pro.lat || 28.6139,
      lng: pro.lng || 77.2090
    };

    await setDoc(bookingRef, cleanUndefinedFields({
      status: 'en_route',
      technician: technicianObj,
      technicianLat: pro.lat || 28.6139,
      technicianLng: pro.lng || 77.2090,
      acceptedByProId: pro.id,
      updatedAt: new Date().toISOString()
    }), { merge: true });

    // Update pro currentActiveBookingId
    const proRef = doc(db, PRO_PROFILES_COLLECTION, pro.id);
    await setDoc(proRef, {
      currentActiveBookingId: bookingId,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Error accepting booking:', error);
  }
}

/**
 * Pro Skips a Booking
 */
export async function skipBookingByPro(bookingId: string, proId: string): Promise<void> {
  try {
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);
    const docSnap = await getDoc(bookingRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      const currentSkipped = data.skippedByProIds || [];
      if (!currentSkipped.includes(proId)) {
        await setDoc(bookingRef, {
          skippedByProIds: [...currentSkipped, proId],
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
    }

    // Increment pro skippedJobsCount
    const proRef = doc(db, PRO_PROFILES_COLLECTION, proId);
    const proSnap = await getDoc(proRef);
    if (proSnap.exists()) {
      const proData = proSnap.data() as ProProfile;
      await setDoc(proRef, {
        skippedJobsCount: (proData.skippedJobsCount || 0) + 1,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }
  } catch (error) {
    console.error('Error skipping booking:', error);
  }
}

/**
 * Update Booking status and live technician location by Pro
 */
export async function updateBookingStatusByPro(
  bookingId: string,
  proId: string,
  newStatus: BookingStatus,
  location?: { lat: number; lng: number }
): Promise<void> {
  try {
    const bookingRef = doc(db, BOOKINGS_COLLECTION, bookingId);
    const updateData: any = {
      status: newStatus,
      updatedAt: new Date().toISOString()
    };
    if (location) {
      updateData.technicianLat = location.lat;
      updateData.technicianLng = location.lng;
    }
    await setDoc(bookingRef, updateData, { merge: true });

    // If completed, clear pro active booking and increment completedJobsCount
    if (newStatus === 'completed') {
      const proRef = doc(db, PRO_PROFILES_COLLECTION, proId);
      const proSnap = await getDoc(proRef);
      if (proSnap.exists()) {
        const proData = proSnap.data() as ProProfile;
        await setDoc(proRef, {
          currentActiveBookingId: null,
          completedJobsCount: (proData.completedJobsCount || 0) + 1,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
    }
  } catch (error) {
    console.error('Error updating booking status by pro:', error);
  }
}


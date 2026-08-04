import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { INITIAL_SERVICES, MOCK_TECHNICIANS, INITIAL_USER, INITIAL_BOOKINGS } from './src/data.js';
import { Booking, BookingStatus, UserProfile } from './src/types.js';
import { fetchOnlineProsFromDatabase } from './src/lib/firebase.js';
import { calculateDistanceKm } from './src/lib/distance.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // In-memory persistent state for backend session
  let userProfile: UserProfile = { ...INITIAL_USER };
  let bookings: Booking[] = [...INITIAL_BOOKINGS];
  let technicians = [...MOCK_TECHNICIANS];

  // Initialize Gemini AI client lazily or safely
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return null;
    }
    return new GoogleGenAI({ apiKey });
  };

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'Provio Home Services' });
  });

  // Check Google Maps Key configuration status
  app.get('/api/location/config', (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_PLATFORM_KEY;
    res.json({
      configured: Boolean(apiKey && apiKey !== 'YOUR_API_KEY'),
      hasKey: Boolean(apiKey)
    });
  });

  // Secure Reverse Geocoding Proxy (lat/lng -> address)
  app.get('/api/location/reverse-geocode', async (req, res) => {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng parameters are required' });
    }

    const apiKey = process.env.GOOGLE_MAPS_PLATFORM_KEY;
    if (apiKey && apiKey !== 'YOUR_API_KEY') {
      try {
        const gResponse = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
        );
        if (gResponse.ok) {
          const data = await gResponse.json();
          if (data.status === 'OK' && data.results && data.results.length > 0) {
            const result = data.results[0];
            const components: any[] = result.address_components || [];
            
            const getComp = (types: string[]) => {
              const comp = components.find(c => types.some(t => c.types.includes(t)));
              return comp ? comp.long_name : '';
            };

            const streetNum = getComp(['street_number', 'subpremise', 'premise']);
            const route = getComp(['route']);
            const sublocality = getComp(['sublocality_level_2', 'sublocality_level_1', 'neighborhood', 'sublocality']);
            const city = getComp(['locality', 'administrative_area_level_2']);
            const state = getComp(['administrative_area_level_1']);
            const postalCode = getComp(['postal_code']);

            const streetAddress = [streetNum, route].filter(Boolean).join(' ') || sublocality || 'Building/Street';

            return res.json({
              formattedAddress: result.formatted_address,
              streetAddress,
              sublocality,
              city: city || 'City',
              state,
              postalCode,
              addressComponents: result.address_components,
              location: result.geometry.location,
              placeId: result.place_id,
              provider: 'google'
            });
          }
        }
      } catch (err) {
        console.warn('Google Maps reverse geocode error:', err);
      }
    }

    // Fallback to OpenStreetMap Nominatim if Google key is not set or failed
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { headers: { 'User-Agent': 'ProvioApp/1.0' } }
      );
      if (nomRes.ok) {
        const data = await nomRes.json();
        if (data && data.address) {
          const addr = data.address;
          const buildingNumber = addr.house_number || addr.building || '';
          const road = addr.road || addr.pedestrian || '';
          const sublocality = addr.suburb || addr.neighbourhood || addr.residential || addr.city_district || '';
          const city = addr.city || addr.town || addr.village || addr.county || '';
          const state = addr.state || '';
          const postalCode = addr.postcode || '';

          let streetAddress = [buildingNumber, road].filter(Boolean).join(' ');
          if (!streetAddress) streetAddress = sublocality || 'Building/Street';

          const formattedAddress = [streetAddress, sublocality, city, state, postalCode]
            .filter(Boolean)
            .filter((v, i, a) => a.indexOf(v) === i)
            .join(', ') || data.display_name;

          return res.json({
            formattedAddress,
            streetAddress,
            sublocality,
            city,
            state,
            postalCode,
            addressComponents: data.address,
            location: { lat: parseFloat(lat as string), lng: parseFloat(lng as string) },
            provider: 'nominatim'
          });
        }
      }
    } catch (err) {
      console.warn('Fallback reverse geocode error:', err);
    }

    return res.json({
      formattedAddress: `Location (${lat}, ${lng})`,
      streetAddress: `Lat ${parseFloat(lat as string).toFixed(4)}`,
      city: 'Current Pinpoint Area',
      location: { lat: parseFloat(lat as string), lng: parseFloat(lng as string) },
      provider: 'coords'
    });
  });

  // Secure Places Autocomplete Proxy (input text -> address predictions)
  app.get('/api/location/autocomplete', async (req, res) => {
    const { input } = req.query;
    if (!input || typeof input !== 'string' || !input.trim()) {
      return res.json({ predictions: [] });
    }

    const apiKey = process.env.GOOGLE_MAPS_PLATFORM_KEY;
    if (apiKey && apiKey !== 'YOUR_API_KEY') {
      try {
        const gResponse = await fetch(
          `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${apiKey}`
        );
        if (gResponse.ok) {
          const data = await gResponse.json();
          if (data.status === 'OK' && data.predictions) {
            const predictions = data.predictions.map((p: any) => ({
              description: p.description,
              placeId: p.place_id,
              mainText: p.structured_formatting?.main_text || p.description,
              secondaryText: p.structured_formatting?.secondary_text || '',
              provider: 'google'
            }));
            return res.json({ predictions });
          }
        }
      } catch (err) {
        console.warn('Google Maps Autocomplete error:', err);
      }
    }

    // Fallback to OpenStreetMap Nominatim search for autocomplete suggestions
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(input)}&addressdetails=1&limit=5`,
        { headers: { 'User-Agent': 'ProvioApp/1.0' } }
      );
      if (nomRes.ok) {
        const data = await nomRes.json();
        const predictions = data.map((item: any) => ({
          description: item.display_name,
          placeId: item.place_id ? String(item.place_id) : undefined,
          mainText: item.name || item.display_name.split(',')[0],
          secondaryText: item.display_name.split(',').slice(1).join(',').trim(),
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          provider: 'nominatim'
        }));
        return res.json({ predictions });
      }
    } catch (err) {
      console.warn('Fallback autocomplete error:', err);
    }

    return res.json({ predictions: [] });
  });

  // Secure Geocoding Proxy (address -> lat/lng)
  app.get('/api/location/geocode', async (req, res) => {
    const { address } = req.query;
    if (!address) {
      return res.status(400).json({ error: 'address parameter is required' });
    }

    const apiKey = process.env.GOOGLE_MAPS_PLATFORM_KEY;
    if (apiKey && apiKey !== 'YOUR_API_KEY') {
      try {
        const gResponse = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address as string)}&key=${apiKey}`
        );
        if (gResponse.ok) {
          const data = await gResponse.json();
          if (data.status === 'OK' && data.results && data.results.length > 0) {
            const result = data.results[0];
            return res.json({
              formattedAddress: result.formatted_address,
              location: result.geometry.location,
              placeId: result.place_id,
              provider: 'google'
            });
          }
        }
      } catch (err) {
        console.warn('Google Maps geocode error:', err);
      }
    }

    // Fallback search
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address as string)}&limit=1`,
        { headers: { 'User-Agent': 'ProvioApp/1.0' } }
      );
      if (nomRes.ok) {
        const data = await nomRes.json();
        if (data && data.length > 0) {
          return res.json({
            formattedAddress: data[0].display_name,
            location: { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) },
            provider: 'nominatim'
          });
        }
      }
    } catch (err) {
      console.warn('Fallback geocode error:', err);
    }

    return res.status(404).json({ error: 'Location not found' });
  });

  // Get services catalog
  app.get('/api/services', (req, res) => {
    res.json(INITIAL_SERVICES);
  });

  // Get available pros
  app.get('/api/pros', (req, res) => {
    const { category, status } = req.query;
    let filtered = [...technicians];
    if (category) {
      filtered = filtered.filter(t => t.category === category);
    }
    if (status) {
      filtered = filtered.filter(t => t.status === status);
    }
    res.json(filtered);
  });

  // Toggle or update technician status in database
  app.patch('/api/pros/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const tech = technicians.find(t => t.id === id);
    if (!tech) {
      return res.status(404).json({ error: 'Technician not found' });
    }
    if (status) {
      tech.status = status;
    }
    res.json({ success: true, technician: tech });
  });

  // Get user profile
  app.get('/api/profile', (req, res) => {
    res.json(userProfile);
  });

  // Update user profile or addresses
  app.put('/api/profile', (req, res) => {
    const updates = req.body;
    userProfile = { ...userProfile, ...updates };
    res.json({ success: true, profile: userProfile });
  });

  // Add new address
  app.post('/api/profile/addresses', (req, res) => {
    const newAddress = {
      id: `addr-${Date.now()}`,
      ...req.body
    };
    if (newAddress.isDefault) {
      userProfile.addresses.forEach(a => a.isDefault = false);
    }
    userProfile.addresses.push(newAddress);
    res.json({ success: true, addresses: userProfile.addresses });
  });

  // Get user bookings with optional user filtering for customer isolation
  app.get('/api/bookings', (req, res) => {
    const { userId, phone } = req.query as { userId?: string; phone?: string };
    if (userId || phone) {
      const cleanPhone = (phone || '').replace(/\D/g, '');
      const filtered = bookings.filter(b => {
        const matchId = Boolean(userId && b.userId && b.userId === userId);
        const bPhone = (b.customerPhone || '').replace(/\D/g, '');
        const matchPhone = Boolean(
          cleanPhone && bPhone && cleanPhone.length >= 10 && (cleanPhone.endsWith(bPhone) || bPhone.endsWith(cleanPhone))
        );
        return matchId || matchPhone;
      });
      return res.json(filtered);
    }
    res.json(bookings);
  });

  // Create real-time booking with backend online pro matching
  app.post('/api/bookings', async (req, res) => {
    const {
      userId,
      serviceCategory,
      serviceTitle,
      issueDescription,
      address,
      flatHouseNo,
      landmark,
      customerName,
      customerPhone,
      customerLat,
      customerLng,
      isFlash30Min,
      scheduledTime,
      basePrice
    } = req.body;

    const cLat = typeof customerLat === 'number' ? customerLat : parseFloat(customerLat) || 28.6139;
    const cLng = typeof customerLng === 'number' ? customerLng : parseFloat(customerLng) || 77.2090;
    const reqCategory = serviceCategory || 'electrical';

    // 1. Check database (pro_profiles and technicians collections) for online matching pros in 7 KM radius
    let matchingPros: any[] = [];
    try {
      const dbResult = await fetchOnlineProsFromDatabase(reqCategory, cLat, cLng, 7.0);
      matchingPros = dbResult.matchingPros || [];
    } catch (err) {
      console.warn('Backend API Firestore online pro query error:', err);
    }

    // 2. Fallback check against in-memory server technicians list if Firestore returned 0 matches
    if (matchingPros.length === 0) {
      const lowerReqCat = reqCategory.toLowerCase();
      matchingPros = technicians.filter(t => {
        const isOnline = t.status === 'available';
        if (!isOnline) return false;

        const techCat = (t.category || '').toLowerCase();
        const catMatch = techCat.includes(lowerReqCat) || lowerReqCat.includes(techCat);
        if (!catMatch) return false;

        const dist = calculateDistanceKm(cLat, cLng, t.lat || 28.6139, t.lng || 77.2090);
        return dist <= 7.0;
      });
    }

    // If NO online pro is found within 7 KM serving this category:
    if (matchingPros.length === 0) {
      return res.status(400).json({
        error: "Our Pro is busy right now to fix issue at somewhere . Please try after some time."
      });
    }

    const laborPrice = basePrice || 199;
    const diagnosticFee = 0;
    const flashGuaranteeDiscount = 0;
    const total = laborPrice + diagnosticFee;

    const newBooking: Booking = {
      id: `PRV-${Math.floor(10000 + Math.random() * 90000)}`,
      userId: userId || userProfile.id,
      customerName: customerName || userProfile.name || 'Customer',
      customerPhone: customerPhone || userProfile.phone || '+91 9876543210',
      serviceCategory: reqCategory,
      serviceTitle: serviceTitle || 'Home Service Repair',
      issueDescription: issueDescription || 'General diagnostic & repair',
      address: address || userProfile.addresses[0]?.street || 'Connaught Place, New Delhi',
      flatHouseNo: flatHouseNo || '',
      landmark: landmark || '',
      customerLat: cLat,
      customerLng: cLng,
      isFlash30Min: isFlash30Min !== false,
      scheduledTime: scheduledTime || 'Instant 30-Min Flash Dispatch',
      status: 'searching',
      skippedByProIds: [],
      priceBreakdown: {
        baseLabor: laborPrice,
        diagnosticFee,
        flashGuaranteeDiscount,
        total
      },
      createdAt: new Date().toISOString(),
      etaSecondsRemaining: 1800
    };

    bookings.unshift(newBooking);
    res.status(201).json(newBooking);
  });

  // Update booking status (e.g. simulation or manual update)
  app.patch('/api/bookings/:id/status', (req, res) => {
    const { id } = req.params;
    const { status, rating, reviewNote } = req.body as { status?: BookingStatus; rating?: number; reviewNote?: string };

    const bookingIndex = bookings.findIndex(b => b.id === id);
    if (bookingIndex === -1) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (status) bookings[bookingIndex].status = status;
    if (rating) bookings[bookingIndex].rating = rating;
    if (reviewNote) bookings[bookingIndex].reviewNote = reviewNote;

    res.json(bookings[bookingIndex]);
  });

  // AI Diagnostic endpoint using Gemini
  app.post('/api/ai/diagnose', async (req, res) => {
    try {
      const { userProblemPrompt, serviceContext } = req.body;

      if (!userProblemPrompt || typeof userProblemPrompt !== 'string') {
        return res.status(400).json({ error: 'Please describe the home problem.' });
      }

      const ai = getAiClient();
      if (!ai) {
        // Fallback intelligent diagnostic response if GEMINI_API_KEY is not configured yet
        const promptLower = userProblemPrompt.toLowerCase();
        let cat: 'electrical' | 'plumbing' | 'appliance' = 'electrical';
        let rec = 'Electrical Inspection & Outlet Repair';
        let min = 79, max = 150;

        if (promptLower.includes('leak') || promptLower.includes('sink') || promptLower.includes('pipe') || promptLower.includes('drain') || promptLower.includes('toilet') || promptLower.includes('water')) {
          cat = 'plumbing';
          rec = 'Pipe Leak & Water Line Repair';
          min = 89; max = 180;
        } else if (promptLower.includes('washer') || promptLower.includes('fridge') || promptLower.includes('refrigerator') || promptLower.includes('ac') || promptLower.includes('dryer') || promptLower.includes('oven')) {
          cat = 'appliance';
          rec = 'Appliance Diagnostic & Repair';
          min = 99; max = 210;
        }

        return res.json({
          diagnosis: `Based on your description ("${userProblemPrompt.slice(0, 60)}..."), our diagnostic system detects a potential ${cat} component fault that requires professional attention.`,
          category: cat,
          urgency: promptLower.includes('spark') || promptLower.includes('smoke') || promptLower.includes('burst') ? 'Immediate Safety Danger' : 'Urgent',
          estimatedCostMin: min,
          estimatedCostMax: max,
          recommendedService: rec,
          safetyAdvice: [
            'Turn off the main breaker or shut-off valve if water or sparks are actively present.',
            'Do not attempt to disassemble internal high-voltage or pressurized components yourself.',
            'A Provio 30-minute Flash Pro has been selected to perform a physical diagnostic.'
          ]
        });
      }

      // Query Gemini
      const prompt = `You are Provio AI Master Home Diagnostic Assistant.
The homeowner describes their issue: "${userProblemPrompt}".
Service context context: "${serviceContext || 'General Home Service'}".

Analyze the issue and respond ONLY with a strict JSON object (no markdown formatting or code block backticks) with these exact fields:
{
  "diagnosis": "Short clear 1-2 sentence explanation of probable cause",
  "category": "electrical" OR "plumbing" OR "appliance",
  "urgency": "Standard" OR "Urgent" OR "Immediate Safety Danger",
  "estimatedCostMin": number,
  "estimatedCostMax": number,
  "recommendedService": "Exact service title e.g. Outlet Repair / Pipe Leak Patch / Washing Machine Pump",
  "safetyAdvice": ["Point 1 safety rule", "Point 2 safety rule"]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      let responseText = response.text || '';
      responseText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();

      try {
        const parsed = JSON.parse(responseText);
        res.json(parsed);
      } catch (e) {
        res.json({
          diagnosis: 'General diagnostic generated for ' + userProblemPrompt,
          category: 'electrical',
          urgency: 'Standard',
          estimatedCostMin: 75,
          estimatedCostMax: 150,
          recommendedService: 'General Repair',
          safetyAdvice: ['Keep area clear and dry until Provio technician arrives.']
        });
      }
    } catch (error: any) {
      console.error('Gemini diagnostic error:', error);
      res.status(500).json({ error: 'Failed to process AI diagnosis: ' + error?.message });
    }
  });

  // Fast2SMS Real OTP Generation API
  app.post('/api/send-otp', async (req, res) => {
    try {
      const { phoneNumber, otpCode, apiKey: customApiKey } = req.body;

      if (!phoneNumber) {
        return res.status(400).json({ success: false, error: 'Phone number is required' });
      }

      // Format clean 10-digit Indian phone number
      let cleanNum = phoneNumber.toString().replace(/\D/g, '');
      if (cleanNum.length > 10 && cleanNum.startsWith('91')) {
        cleanNum = cleanNum.slice(-10);
      }

      if (cleanNum.length !== 10) {
        return res.status(400).json({ success: false, error: 'Fast2SMS requires a valid 10-digit Indian mobile number.' });
      }

      const apiKey = customApiKey || process.env.FAST2SMS_API_KEY;

      if (!apiKey) {
        return res.json({
          success: false,
          missingApiKey: true,
          message: 'Fast2SMS API key not found in environment variable (FAST2SMS_API_KEY).',
          otpCode
        });
      }

      // Execute request to Fast2SMS API (route=otp)
      const fast2smsUrl = `https://www.fast2sms.com/dev/bulkV2?authorization=${encodeURIComponent(apiKey.trim())}&route=otp&variables_values=${encodeURIComponent(otpCode)}&flash=0&numbers=${encodeURIComponent(cleanNum)}`;

      const response = await fetch(fast2smsUrl, {
        method: 'GET',
        headers: {
          'cache-control': 'no-cache'
        }
      });

      const data = await response.json();

      if (data && (data.return === true || data.status_code === 200)) {
        return res.json({
          success: true,
          message: `Real SMS OTP dispatched to +91 ${cleanNum} via Fast2SMS!`,
          data
        });
      } else {
        return res.status(400).json({
          success: false,
          error: data.message || (Array.isArray(data.message) ? data.message.join(', ') : 'Fast2SMS gateway rejected request.'),
          details: data
        });
      }
    } catch (error: any) {
      console.error('Fast2SMS dispatch error:', error);
      return res.status(500).json({
        success: false,
        error: error.message || 'Server error while connecting to Fast2SMS'
      });
    }
  });

  // Mount Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Provio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

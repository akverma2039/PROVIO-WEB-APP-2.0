// High-Accuracy Location Utility for Provio

export interface RefinedLocationResult {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  formattedAddress: string;
  streetAddress?: string;
  sublocality?: string;
  city?: string;
  postalCode?: string;
  provider?: string;
}

/**
 * Gets high-accuracy GPS position using progressive refinement (watchPosition).
 * Locks onto satellite/Wi-Fi positioning for up to 5 seconds to achieve sub-15m precision.
 */
export const getHighAccuracyGPS = (
  maxWaitMs = 5000
): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    let bestPosition: GeolocationPosition | null = null;
    let watchId: number | null = null;

    const finish = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (bestPosition) {
        resolve(bestPosition);
      } else {
        // Fallback to single getCurrentPosition attempt
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
    };

    const timer = setTimeout(finish, maxWaitMs);

    try {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
            bestPosition = position;
          }
          // If sub-15m pinpoint accuracy is achieved, resolve immediately!
          if (position.coords.accuracy <= 15) {
            clearTimeout(timer);
            if (watchId !== null) {
              navigator.geolocation.clearWatch(watchId);
            }
            resolve(position);
          }
        },
        (err) => {
          console.warn('GPS watch error, falling back:', err);
        },
        { enableHighAccuracy: true, timeout: maxWaitMs, maximumAge: 0 }
      );
    } catch (e) {
      clearTimeout(timer);
      finish();
    }
  });
};

/**
 * Fetches high-accuracy reverse geocoded address for given lat/lng.
 */
export const fetchAccurateAddress = async (
  lat: number,
  lng: number
): Promise<RefinedLocationResult> => {
  try {
    const response = await fetch(`/api/location/reverse-geocode?lat=${lat}&lng=${lng}`);
    if (response.ok) {
      const data = await response.json();
      if (data.formattedAddress) {
        return {
          latitude: lat,
          longitude: lng,
          accuracyMeters: 10,
          formattedAddress: data.formattedAddress,
          streetAddress: data.streetAddress,
          sublocality: data.sublocality,
          city: data.city,
          postalCode: data.postalCode,
          provider: data.provider || 'google'
        };
      }
    }
  } catch (err) {
    console.warn('Reverse geocode API call error:', err);
  }

  // Fallback string
  return {
    latitude: lat,
    longitude: lng,
    accuracyMeters: 25,
    formattedAddress: `Lat ${lat.toFixed(4)}°, Lng ${lng.toFixed(4)}°`,
    provider: 'coords'
  };
};

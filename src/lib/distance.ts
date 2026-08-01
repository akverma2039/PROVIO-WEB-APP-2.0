/**
 * Haversine formula to calculate the great-circle distance between two points in kilometers.
 */
export function calculateDistanceKm(
  lat1?: number,
  lon1?: number,
  lat2?: number,
  lon2?: number
): number {
  // If coordinates are missing, return default realistic distance within service zone (e.g. 2.5 km)
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) {
    return 2.5;
  }

  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10;
}

/**
 * Checks if distance is within max radius (e.g., 7.0 KM)
 */
export function isWithinRadius(
  lat1?: number,
  lon1?: number,
  lat2?: number,
  lon2?: number,
  maxKm: number = 7.0
): boolean {
  const distance = calculateDistanceKm(lat1, lon1, lat2, lon2);
  return distance <= maxKm;
}

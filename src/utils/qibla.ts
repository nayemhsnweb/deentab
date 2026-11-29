// Kaaba coordinates (Masjid al-Haram, Makkah)
export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes initial great-circle bearing (0..360 deg clockwise from True North)
 * from (latitude, longitude) to the Kaaba.
 */
export function calculateQiblaBearing(latitude: number, longitude: number): number {
  const lat1 = toRadians(latitude);
  const lat2 = toRadians(KAABA_LAT);
  const deltaLng = toRadians(KAABA_LNG - longitude);

  const y = Math.sin(deltaLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(deltaLng);
  const rawDeg = toDegrees(Math.atan2(y, x));
  return ((rawDeg % 360) + 360) % 360;
}

/**
 * Computes great-circle Haversine distance in kilometers to the Kaaba.
 */
export function calculateDistanceToKaabaKm(latitude: number, longitude: number): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(KAABA_LAT - latitude);
  const dLng = toRadians(KAABA_LNG - longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(latitude)) * Math.cos(toRadians(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c);
}

const COMPASS_POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export function bearingToCardinal(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % 8;
  return COMPASS_POINTS[idx] ?? "N";
}

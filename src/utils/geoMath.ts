/**
 * Geodesic Math Utilities for MG Vision AR Mode & Navigation
 */

export interface GeoCoordinate {
  lat: number;
  lng: number;
}

/**
 * Calculates Great-Circle distance between two points on Earth using Haversine formula (in km).
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Formats a distance into human-readable string (e.g. "850 m" or "4.2 km").
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Computes forward azimuth / compass bearing from point 1 to point 2 (0° to 360°).
 * 0° = North, 90° = East, 180° = South, 270° = West.
 */
export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const toDeg = (x: number) => (x * 180) / Math.PI;

  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));

  let brng = toDeg(Math.atan2(y, x));
  brng = (brng + 360) % 360;
  return Math.round(brng);
}

/**
 * Converts a compass bearing degree into 16-wind compass abbreviation and arrow.
 */
export function getCompassDirection(bearingDeg: number): {
  code: string;
  name: string;
  arrow: string;
} {
  const normalized = (bearingDeg + 360) % 360;
  const directions = [
    { code: 'N', name: 'North', arrow: '↑' },
    { code: 'NNE', name: 'North-Northeast', arrow: '↗' },
    { code: 'NE', name: 'Northeast', arrow: '↗' },
    { code: 'ENE', name: 'East-Northeast', arrow: '↗' },
    { code: 'E', name: 'East', arrow: '→' },
    { code: 'ESE', name: 'East-Southeast', arrow: '↘' },
    { code: 'SE', name: 'Southeast', arrow: '↘' },
    { code: 'SSE', name: 'South-Southeast', arrow: '↘' },
    { code: 'S', name: 'South', arrow: '↓' },
    { code: 'SSW', name: 'South-Southwest', arrow: '↙' },
    { code: 'SW', name: 'Southwest', arrow: '↙' },
    { code: 'WSW', name: 'West-Southwest', arrow: '↙' },
    { code: 'W', name: 'West', arrow: '←' },
    { code: 'WNW', name: 'West-Northwest', arrow: '↖' },
    { code: 'NW', name: 'Northwest', arrow: '↖' },
    { code: 'NNW', name: 'North-Northwest', arrow: '↖' },
  ];

  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

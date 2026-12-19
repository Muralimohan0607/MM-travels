import {
  ARLandmarkItem,
  ARNearbyAttraction,
  ARLandmarkRecognitionResult,
} from '../types/visionAR';
import { calculateDistanceKm, calculateBearing, getCompassDirection, formatDistance } from './geoMath';
import { AUTHENTIC_DESTINATION_PLACES } from '../data/authenticPlacesData';
import { REAL_SMART_MAP_PLACES } from '../data/realSmartMapDatabase';
import { INITIAL_DESTINATIONS } from '../data/travelDatabase';

/**
 * Searches the authentic database for real nearby attractions around a geographic coordinate.
 * Never invents fake attractions.
 */
export function getNearbyAttractionsForCoordinates(
  userLat: number,
  userLng: number,
  maxRadiusKm = 40,
  limit = 8
): ARNearbyAttraction[] {
  const map = new Map<string, ARNearbyAttraction>();

  // 1. Scan curated smart map places (attractions)
  REAL_SMART_MAP_PLACES.forEach((p) => {
    if (p.category === 'attraction' && p.coordinates && p.coordinates.lat !== 0) {
      const dist = calculateDistanceKm(userLat, userLng, p.coordinates.lat, p.coordinates.lng);
      if (dist <= maxRadiusKm) {
        const bearing = calculateBearing(userLat, userLng, p.coordinates.lat, p.coordinates.lng);
        const compass = getCompassDirection(bearing);
        map.set(p.id, {
          id: p.id,
          name: p.name,
          category: p.subcategory || 'Attraction',
          photoUrl: p.photoUrl,
          rating: p.rating || 4.6,
          coordinates: p.coordinates,
          distanceKm: dist,
          distanceStr: formatDistance(dist),
          bearingDeg: bearing,
          directionStr: `${compass.code} (${bearing}°)`,
          directionArrow: compass.arrow,
          visitingHours: p.openingHours,
          tagline: p.details?.slice(0, 80),
        });
      }
    }
  });

  // 2. Scan authentic destination places
  Object.values(AUTHENTIC_DESTINATION_PLACES).forEach((places) => {
    places.forEach((p) => {
      if (p.coordinates && p.coordinates.lat !== 0) {
        const dist = calculateDistanceKm(userLat, userLng, p.coordinates.lat, p.coordinates.lng);
        if (dist <= maxRadiusKm && !map.has(p.id)) {
          const bearing = calculateBearing(userLat, userLng, p.coordinates.lat, p.coordinates.lng);
          const compass = getCompassDirection(bearing);
          map.set(p.id, {
            id: p.id,
            name: p.name,
            category: p.category || 'Sight',
            photoUrl: p.imageUrl,
            rating: p.rating || 4.5,
            coordinates: p.coordinates,
            distanceKm: dist,
            distanceStr: formatDistance(dist),
            bearingDeg: bearing,
            directionStr: `${compass.code} (${bearing}°)`,
            directionArrow: compass.arrow,
            visitingHours: p.timings,
            entryFee: p.entryFee,
            tagline: p.description?.slice(0, 80),
          });
        }
      }
    });
  });

  // 3. Scan initial destinations places
  INITIAL_DESTINATIONS.forEach((d) => {
    if (d.places) {
      d.places.forEach((p) => {
        if (p.lat && p.lng && p.lat !== 0 && !map.has(p.id)) {
          const dist = calculateDistanceKm(userLat, userLng, p.lat, p.lng);
          if (dist <= maxRadiusKm) {
            const bearing = calculateBearing(userLat, userLng, p.lat, p.lng);
            const compass = getCompassDirection(bearing);
            map.set(p.id, {
              id: p.id,
              name: p.name,
              category: p.category || 'Monument',
              photoUrl: p.images?.[0] || d.heroImage,
              rating: p.rating || 4.5,
              coordinates: { lat: p.lat, lng: p.lng },
              distanceKm: dist,
              distanceStr: formatDistance(dist),
              bearingDeg: bearing,
              directionStr: `${compass.code} (${bearing}°)`,
              directionArrow: compass.arrow,
              visitingHours: p.visitingHours,
              entryFee: p.entryFee,
              tagline: p.highlight || p.description?.slice(0, 80),
            });
          }
        }
      });
    }
  });

  // Sort by distance ascending
  return Array.from(map.values())
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/**
 * Searches the authentic database for a real landmark match.
 */
export function findAuthenticLandmarkMatch(name: string): {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  rating?: number;
  reviewsCount?: number;
  visitingHours?: string;
  entryFee?: string;
  photoUrl?: string;
  officialAddress?: string;
  description?: string;
} | null {
  const normTarget = name.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Check curated smart map places
  for (const p of REAL_SMART_MAP_PLACES) {
    const norm = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normTarget.includes(norm) || norm.includes(normTarget)) {
      return {
        id: p.id,
        name: p.name,
        coordinates: p.coordinates,
        rating: p.rating,
        reviewsCount: p.reviewsCount,
        visitingHours: p.openingHours,
        entryFee: p.priceLevel,
        photoUrl: p.photoUrl,
        officialAddress: p.address,
        description: p.details,
      };
    }
  }

  // 2. Check authentic places
  for (const places of Object.values(AUTHENTIC_DESTINATION_PLACES)) {
    for (const p of places) {
      const norm = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normTarget.includes(norm) || norm.includes(normTarget)) {
        return {
          id: p.id,
          name: p.name,
          coordinates: p.coordinates,
          rating: p.rating,
          reviewsCount: p.reviewsCount,
          visitingHours: p.timings,
          entryFee: p.entryFee === 0 ? 'Free Entry' : `₹${p.entryFee}`,
          photoUrl: p.imageUrl,
          officialAddress: p.address,
          description: p.description,
        };
      }
    }
  }

  // 3. Check initial destinations places
  for (const d of INITIAL_DESTINATIONS) {
    if (d.places) {
      for (const p of d.places) {
        const norm = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normTarget.includes(norm) || norm.includes(normTarget)) {
          return {
            id: p.id,
            name: p.name,
            coordinates: { lat: p.lat, lng: p.lng },
            rating: p.rating,
            reviewsCount: p.reviewsCount,
            visitingHours: p.visitingHours,
            entryFee: p.entryFee === 0 ? 'Free Entry' : `₹${p.entryFee}`,
            photoUrl: p.images?.[0] || d.heroImage,
            officialAddress: p.address || `${p.name}, ${d.name}`,
            description: p.description,
          };
        }
      }
    }
  }

  return null;
}

/**
 * Client service to identify landmark from camera frame via server-side vision AI
 */
export async function identifyLandmarkFromCameraFrame(
  imageBase64: string,
  userLocation?: { lat: number; lng: number },
  destinationContext?: string
): Promise<ARLandmarkRecognitionResult> {
  const res = await fetch('/api/ar-vision/identify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image: imageBase64,
      userLocation,
      destinationContext,
    }),
  });

  if (!res.ok) {
    throw new Error(`Recognition failed with status: ${res.status}`);
  }

  const data = await res.json();
  return data;
}

/**
 * Curated list of test landmark sample frames for browser testing / demo mode
 * when camera is unavailable or on desktop without a webcam.
 */
export const SAMPLE_AR_LANDMARKS = [
  {
    id: 'sample-mysore-palace',
    name: 'Mysore Palace (Amba Vilas)',
    destination: 'Mysuru',
    previewUrl: 'https://images.unsplash.com/photo-1600100397608-f010f443b745?auto=format&fit=crop&w=800&q=80',
    description: 'Iconic royal Indo-Saracenic palace in Karnataka',
  },
  {
    id: 'sample-abbey-falls',
    name: 'Abbey Falls',
    destination: 'Coorg (Kodagu)',
    previewUrl: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=800&q=80',
    description: 'Cascading 70ft natural waterfall in Coorg coffee estates',
  },
  {
    id: 'sample-hampi-stone-chariot',
    name: 'Stone Chariot (Vittala Temple)',
    destination: 'Hampi',
    previewUrl: 'https://images.unsplash.com/photo-1620766182966-c6eb5ed2b788?auto=format&fit=crop&w=800&q=80',
    description: '16th-century monolithic granite chariot in Vijayanagara',
  },
  {
    id: 'sample-fort-aguada',
    name: 'Fort Aguada & Lighthouse',
    destination: 'Goa (Panaji)',
    previewUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
    description: '17th-century Portuguese coastal sea fortress overlooking Arabian Sea',
  },
  {
    id: 'sample-munnar-tea',
    name: 'Eravikulam National Park & Tea Valleys',
    destination: 'Munnar',
    previewUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    description: 'High-altitude Western Ghats tea valley & Nilgiri Tahr habitat',
  },
];

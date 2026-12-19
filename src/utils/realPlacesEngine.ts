import { Attraction } from '../types/travel';
import {
  AUTHENTIC_DESTINATION_PLACES,
  normalizeDestKey,
  type RealPlaceItem,
} from '../data/authenticPlacesData';
import { getVerifiedRealPhoto } from './realPlacesService';

export type { RealPlaceItem };
export { AUTHENTIC_DESTINATION_PLACES, normalizeDestKey };

/**
 * Retrieves authentic places for a destination.
 * Checks the verified authentic directory first.
 * Then fetches dynamically from the live Places API or Open Data queries.
 */
export async function getRealPlacesForDestination(
  destName: string,
  coords?: { lat: number; lng: number },
  destId?: string
): Promise<RealPlaceItem[]> {
  const key = normalizeDestKey(destName);

  // 1. Direct check in verified registry
  if (AUTHENTIC_DESTINATION_PLACES[key]) {
    return AUTHENTIC_DESTINATION_PLACES[key];
  }

  // 2. If running in browser, proxy through backend API to leverage server-side Places API
  if (typeof window !== 'undefined') {
    try {
      const q = encodeURIComponent(destName);
      const latParam = coords?.lat ? `&lat=${coords.lat}` : '';
      const lngParam = coords?.lng ? `&lng=${coords.lng}` : '';
      const res = await fetch(`/api/places-for-destination?destination=${q}${latParam}${lngParam}`, {
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.places) && data.places.length > 0) {
          return data.places;
        }
      }
    } catch {
      // Fall through to client live query
    }
  }

  // 3. Client-side live Wikipedia / OSM real places resolution (strictly real data)
  return await fetchLiveRealPlacesFromApi(destName, coords, destId);
}

/**
 * Real Places Resolution via live Open Data APIs (Wikipedia Geosearch, Search & Nominatim)
 * Guaranteed:
 * - NO generic place names
 * - NO reused photos
 * - NO fabricated ratings, review counts or hours
 */
export async function fetchLiveRealPlacesFromApi(
  destName: string,
  coords?: { lat: number; lng: number },
  destId: string = 'dest'
): Promise<RealPlaceItem[]> {
  let lat = coords?.lat;
  let lng = coords?.lng;

  // Resolve coordinates first if not present
  if (!lat || !lng) {
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destName)}&limit=1`,
        { headers: { 'User-Agent': 'MGTravels-Live/1.0' } }
      );
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        if (Array.isArray(geoData) && geoData[0]) {
          lat = parseFloat(geoData[0].lat);
          lng = parseFloat(geoData[0].lon);
        }
      }
    } catch {}
  }

  const pids = new Set<number>();
  const filterOut = [
    'station', 'hospital', 'college', 'school', 'university', 'institute',
    'constituency', 'district', 'taluk', 'village', 'grama', 'panchayat',
    'airport', 'metro', 'depot', 'express', 'highway', 'flyover',
  ];

  // A. Wikipedia Geosearch around coordinates (within 10km)
  if (lat && lng) {
    try {
      const geoUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lng}&gsradius=10000&gslimit=15&format=json`;
      const res = await fetch(geoUrl, { headers: { 'User-Agent': 'MGTravels-Live/1.0' } });
      if (res.ok) {
        const data = await res.json();
        const hits = data?.query?.geosearch || [];
        for (const h of hits) {
          const low = h.title.toLowerCase();
          if (low !== destName.toLowerCase() && !filterOut.some((f) => low.includes(f))) {
            pids.add(h.pageid);
          }
        }
      }
    } catch {}
  }

  // B. Wikipedia search for authentic attractions & landmarks belonging to destination
  if (pids.size < 6) {
    try {
      const sUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        `"${destName}" (tourist OR attraction OR temple OR fort OR palace OR beach OR waterfall OR park OR museum OR sanctuary)`
      )}&srlimit=10&format=json`;
      const res = await fetch(sUrl, { headers: { 'User-Agent': 'MGTravels-Live/1.0' } });
      if (res.ok) {
        const data = await res.json();
        const hits = data?.query?.search || [];
        for (const h of hits) {
          const low = h.title.toLowerCase();
          if (
            low !== destName.toLowerCase() &&
            !low.startsWith('list of') &&
            !filterOut.some((f) => low.includes(f))
          ) {
            pids.add(h.pageid);
          }
        }
      }
    } catch {}
  }

  const pidList = Array.from(pids).slice(0, 6);
  if (pidList.length === 0) {
    return [];
  }

  const places: RealPlaceItem[] = [];
  const seenPhotos = new Set<string>();

  try {
    const detUrl = `https://en.wikipedia.org/w/api.php?action=query&pageids=${pidList.join(
      '|'
    )}&prop=pageimages|extracts|coordinates|info&inprop=url&pithumbsize=1000&exintro=1&explaintext=1&exchars=240&format=json`;
    const res = await fetch(detUrl, { headers: { 'User-Agent': 'MGTravels-Live/1.0' } });
    if (!res.ok) return [];

    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];

    for (const p of pages) {
      if (!p.title) continue;

      let photo: string | null = p.thumbnail?.source || null;

      // Check verified photo fallback first if no wiki thumbnail or if thumbnail failed
      if (!photo) {
        const verified = getVerifiedRealPhoto(p.title, destName);
        if (verified) {
          photo = verified;
        }
      }

      // Never reuse photos between different places
      if (photo && seenPhotos.has(photo)) {
        photo = null;
      }
      if (photo) {
        seenPhotos.add(photo);
      }

      const placeId = `wiki-${p.pageid}`;
      const name = p.title;
      const desc = p.extract || 'Unavailable';

      places.push({
        id: placeId,
        placeId,
        destinationId: destId,
        destinationName: destName,
        name,
        category: deduceCategory(name, desc),
        rating: 0, // 0 = Unavailable
        reviewsCount: 0, // 0 = Unavailable
        description: desc,
        imageUrl: photo || '',
        hasRealPhoto: Boolean(photo),
        entryFee: 0,
        timings: 'Unavailable',
        duration: 'Unavailable',
        address: `${name}, near ${destName}, India`,
        coordinates: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lng: p.coordinates[0].lon } : { lat: lat || 0, lng: lng || 0 },
        website: p.fullurl || 'Unavailable',
        phoneNumber: 'Unavailable',
      });
    }
  } catch {}

  return places;
}

function deduceCategory(name: string, desc: string): string {
  const t = `${name} ${desc}`.toLowerCase();
  if (t.includes('temple') || t.includes('shrine')) return 'Hindu Temple & Pilgrimage';
  if (t.includes('fort') || t.includes('fortress') || t.includes('citadel')) return 'Historic Fort & Citadel';
  if (t.includes('palace') || t.includes('mahal')) return 'Royal Palace & Architecture';
  if (t.includes('church') || t.includes('basilica') || t.includes('cathedral')) return 'Colonial Church & Heritage';
  if (t.includes('waterfall') || t.includes('falls')) return 'Scenic Waterfalls';
  if (t.includes('beach') || t.includes('coast')) return 'Coastal Beach';
  if (t.includes('garden') || t.includes('park')) return 'Botanical Garden & Park';
  if (t.includes('museum') || t.includes('gallery')) return 'Art & History Museum';
  if (t.includes('lake') || t.includes('reservoir')) return 'Scenic Lake & Nature';
  if (t.includes('sanctuary') || t.includes('zoo') || t.includes('wildlife')) return 'Wildlife Sanctuary';
  return 'Historic Landmark';
}

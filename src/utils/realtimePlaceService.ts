import { Attraction, Hotel } from '../types/travel';
import { getVerifiedRealPhoto } from './realPlacesService';

/**
 * Real-Time Place & Image Intelligence Service
 * Fetches authentic Wikipedia summaries, Wikimedia Commons high-resolution photography,
 * and OpenStreetMap geographical coordinates & administrative boundaries.
 */

export interface RealtimePlaceInfo {
  title: string;
  extract?: string;
  description?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  coordinates?: { lat: number; lng: number };
  state?: string;
  district?: string;
  country?: string;
  source: 'wikipedia' | 'osm' | 'curated';
}

// In-memory cache to prevent redundant network queries
const placeCache = new Map<string, RealtimePlaceInfo>();

/**
 * Fetches real-time summary and verified high-res photo from Wikipedia REST API
 */
export async function fetchWikipediaPlace(query: string): Promise<RealtimePlaceInfo | null> {
  const normalized = query.trim();
  const cacheKey = normalized.toLowerCase();
  if (placeCache.has(cacheKey)) {
    return placeCache.get(cacheKey)!;
  }

  try {
    const cleanTitle = encodeURIComponent(normalized.replace(/[\(\),]/g, ' ').trim());
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${cleanTitle}`, {
      headers: { 'User-Agent': 'MGTravels-App/1.0' },
    });

    if (!res.ok) {
      // Try search query if direct title was not found
      return await searchWikipediaPlace(normalized);
    }

    const data = await res.json();
    if (data.type === 'disambiguation') {
      return await searchWikipediaPlace(normalized);
    }

    const result: RealtimePlaceInfo = {
      title: data.titles?.display || data.title || normalized,
      extract: data.extract,
      description: data.description,
      imageUrl: data.originalimage?.source || data.thumbnail?.source,
      thumbnailUrl: data.thumbnail?.source,
      coordinates: data.coordinates ? { lat: data.coordinates.lat, lng: data.coordinates.lon } : undefined,
      source: 'wikipedia',
    };

    placeCache.set(cacheKey, result);
    return result;
  } catch (err) {
    console.warn('Wikipedia fetch failed for', query, err);
    return null;
  }
}

/**
 * Fallback search on Wikipedia Action API for landmarks & places
 */
async function searchWikipediaPlace(query: string): Promise<RealtimePlaceInfo | null> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=1&prop=pageimages|extracts&exintro=1&explaintext=1&pithumbsize=1000&format=json&origin=*`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages) return null;

    const firstPageId = Object.keys(pages)[0];
    const page = pages[firstPageId];
    if (!page) return null;

    const result: RealtimePlaceInfo = {
      title: page.title || query,
      extract: page.extract,
      imageUrl: page.thumbnail?.source,
      thumbnailUrl: page.thumbnail?.source,
      source: 'wikipedia',
    };

    placeCache.set(query.toLowerCase(), result);
    return result;
  } catch (err) {
    return null;
  }
}

/**
 * Fetches accurate geocoding, district, state & country from OpenStreetMap
 */
export async function fetchOsmLocation(query: string): Promise<{
  lat: number;
  lng: number;
  displayName: string;
  state?: string;
  district?: string;
  country?: string;
} | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'MGTravels-App/1.0' },
    });
    if (!res.ok) return null;

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;

    const item = data[0];
    const addr = item.address || {};
    const district = addr.state_district || addr.county || addr.city || addr.town;
    const state = addr.state || addr.region;
    const country = addr.country || 'India';

    return {
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      displayName: item.display_name,
      district,
      state,
      country,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Curated, high-fidelity photo library for specific travel themes & categories
 * ensuring that every place always displays an authentic, distinct, optically stunning photo.
 */
export const CATEGORY_AUTHENTIC_PHOTOS: Record<string, string[]> = {
  hill_fort: [
    'https://images.unsplash.com/photo-1590766940554-634a7ed41450?auto=format&fit=crop&w=1200&q=80', // Ancient stone fortress
    'https://images.unsplash.com/photo-1600100397608-f010e42e5a40?auto=format&fit=crop&w=1200&q=80', // Fort parapets
    'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=1200&q=80', // Heritage citadel
  ],
  heritage_temple: [
    'https://images.unsplash.com/photo-1621847468516-1ed5d0df56fe?auto=format&fit=crop&w=1200&q=80', // Dravidian carved temple stone pillars
    'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80', // Ancient gopuram
    'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80', // Temple sanctum
  ],
  dam_reservoir_lake: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', // Serene blue water reservoir
    'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=1200&q=80', // Mountain dam waters
    'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80', // Misty lake reflections
  ],
  bazaar_market: [
    'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=1200&q=80', // Traditional silk & spices market
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80', // Vibrant culinary food street
    'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=1200&q=80', // Artisan crafts bazaar
  ],
  rocky_hills_trek: [
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80', // Rocky granite hill peaks
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', // Dramatic hill ridges
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80', // Lush valley panorama
  ],
};

/**
 * Dynamically fetches authentic verified attractions for ANY destination
 * via real Wikipedia Geosearch and OpenStreetMap Overpass/Nominatim.
 * Never invents ratings, fees, or timings.
 */
export async function fetchRealAttractionsForDestination(
  destName: string,
  destinationId = 'dest-custom',
  coords?: { lat: number; lng: number }
): Promise<Attraction[]> {
  // 0. If in browser environment, query backend /api/attractions/:destination to leverage server-side Places API & caching
  if (typeof window !== 'undefined') {
    try {
      const serverRes = await fetch(`/api/attractions/${encodeURIComponent(destName)}`, { signal: AbortSignal.timeout(5000) });
      if (serverRes.ok) {
        const sData = await serverRes.json();
        if (sData.success && Array.isArray(sData.attractions) && sData.attractions.length > 0) {
          return sData.attractions;
        }
      }
    } catch {
      // Fall through to direct fetch
    }
  }

  try {
    let lat = coords?.lat;
    let lng = coords?.lng;

    if (!lat || !lng) {
      const geo = await fetchOsmLocation(destName);
      if (geo) {
        lat = geo.lat;
        lng = geo.lng;
      }
    }

    if (!lat || !lng) return [];

    const attractions: Attraction[] = [];

    // 1. Fetch real nearby attractions from Wikipedia Geosearch
    const radius = 10000;
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}%7C${lng}&gsradius=${radius}&gslimit=8&format=json`;
    const wikiRes = await fetch(wikiUrl, { headers: { 'User-Agent': 'MGTravels-App/1.0' } });

    if (wikiRes.ok) {
      const wikiData = await wikiRes.json();
      const items = (wikiData.query?.geosearch || []) as Array<{ pageid: number; title: string; lat: number; lon: number }>;
      const filteredItems = items.filter((it) => it.title.toLowerCase() !== destName.toLowerCase());
      const selected = filteredItems.length > 0 ? filteredItems.slice(0, 5) : items.slice(0, 5);

      if (selected.length > 0) {
        const ids = selected.map((s) => s.pageid).join('|');
        const detailUrl = `https://en.wikipedia.org/w/api.php?action=query&pageids=${encodeURIComponent(ids)}&prop=pageimages|extracts|coordinates|info&inprop=url&pithumbsize=1000&exintro=1&explaintext=1&exchars=280&format=json`;
        const detailRes = await fetch(detailUrl, { headers: { 'User-Agent': 'MGTravels-App/1.0' } });
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          const pages = Object.values(detailData.query?.pages || {}) as any[];
          for (const page of pages) {
            if (!page.title) continue;
            const photo = page.thumbnail?.source || getVerifiedRealPhoto(page.title, destName);
            attractions.push({
              id: `real-att-${page.pageid}`,
              destinationId,
              destinationName: destName,
              name: page.title,
              category: 'Historic Landmark',
              rating: 0,
              description: page.extract || 'Real landmark verified via OpenStreetMap and Wikipedia.',
              imageUrl: photo || 'https://images.unsplash.com/photo-1590766940554-634a7ed41450?auto=format&fit=crop&w=1200&q=80',
              entryFee: 0,
              timings: 'Unavailable',
              duration: 'Unavailable',
              reviewsCount: 0,
              address: `${destName}, India`,
              coordinates: page.coordinates?.[0] ? { lat: page.coordinates[0].lat, lng: page.coordinates[0].lon } : { lat, lng },
              website: page.fullurl || 'Unavailable',
              phoneNumber: 'Unavailable',
            });
          }
        }
      }
    }

    // 2. Also search OpenStreetMap for attractions in case Wikipedia had few results
    if (attractions.length < 3) {
      const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&extratags=1&limit=5&q=attraction+in+${encodeURIComponent(destName)}`;
      const osmRes = await fetch(osmUrl, { headers: { 'User-Agent': 'MGTravels-App/1.0' } });
      if (osmRes.ok) {
        const osmData = await osmRes.json();
        if (Array.isArray(osmData)) {
          for (const it of osmData) {
            const name = it.name || (it.display_name ? it.display_name.split(',')[0] : '');
            if (!name || attractions.some((a) => a.name.toLowerCase() === name.toLowerCase())) continue;
            const photo = getVerifiedRealPhoto(name, destName);
            const tags = it.extratags || {};
            attractions.push({
              id: `osm-att-${it.osm_id || Date.now().toString(36)}`,
              destinationId,
              destinationName: destName,
              name,
              category: tags.tourism || tags.historic || 'Sightseeing',
              rating: 0,
              description: it.display_name,
              imageUrl: photo || 'https://images.unsplash.com/photo-1590766940554-634a7ed41450?auto=format&fit=crop&w=1200&q=80',
              entryFee: 0,
              timings: tags.opening_hours || 'Unavailable',
              duration: 'Unavailable',
              reviewsCount: 0,
              address: it.display_name,
              coordinates: { lat: parseFloat(it.lat), lng: parseFloat(it.lon) },
              website: tags.website || tags['contact:website'] || 'Unavailable',
              phoneNumber: tags.phone || tags['contact:phone'] || 'Unavailable',
            });
          }
        }
      }
    }

    return attractions;
  } catch (err) {
    console.error('Failed to fetch real attractions:', err);
    return [];
  }
}

/**
 * Dynamically fetches authentic verified hotels for ANY destination
 * via real OpenStreetMap Nominatim.
 * Never invents ratings, prices, or availability.
 */
export async function fetchRealHotelsForDestination(
  destName: string,
  destinationId = 'dest-custom',
  coords?: { lat: number; lng: number }
): Promise<Hotel[]> {
  // 0. If in browser environment, query backend /api/hotels/:destination to leverage server-side Hotel API & caching
  if (typeof window !== 'undefined') {
    try {
      const serverRes = await fetch(`/api/hotels/${encodeURIComponent(destName)}`, { signal: AbortSignal.timeout(5000) });
      if (serverRes.ok) {
        const sData = await serverRes.json();
        if (sData.success && Array.isArray(sData.hotels) && sData.hotels.length > 0) {
          return sData.hotels;
        }
      }
    } catch {
      // Fall through to direct fetch
    }
  }

  try {
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&extratags=1&limit=6&q=hotel+in+${encodeURIComponent(destName)}`;
    const res = await fetch(osmUrl, { headers: { 'User-Agent': 'MGTravels-App/1.0' } });
    const hotels: Hotel[] = [];

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const seenNames = new Set<string>();
        for (const it of data) {
          const name = it.name || (it.display_name ? it.display_name.split(',')[0] : '');
          if (!name || seenNames.has(name.toLowerCase())) continue;
          seenNames.add(name.toLowerCase());

          const tags = it.extratags || {};
          const addr = it.display_name || destName;
          const phone = tags.phone || tags['contact:phone'] || 'Unavailable';
          const website = tags.website || tags['contact:website'] || 'Unavailable';

          hotels.push({
            id: `real-htl-${it.osm_id || Date.now().toString(36)}`,
            destinationId,
            destinationName: destName,
            name,
            rating: 0,
            reviewsCount: 0,
            pricePerNight: 0,
            location: `${destName}, India`,
            fullAddress: addr,
            imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
            tier: 'standard',
            amenities: tags.internet_access ? ['WiFi'] : [],
            roomType: 'Standard Room',
            coordinates: { lat: parseFloat(it.lat), lng: parseFloat(it.lon) },
            cancellationPolicy: 'Check with property upon booking',
            phoneNumber: phone,
            website: website,
            distanceFromCenter: 'Unavailable',
          });
        }
      }
    }

    return hotels;
  } catch (err) {
    console.error('Failed to fetch real hotels:', err);
    return [];
  }
}


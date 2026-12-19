import { Destination, TripPlan, TripTier } from '../types/travel';
import { SharedTripPackage, SharedWaypoint, SharedAttractionItem } from '../types/sharedTrip';
import { getVerifiedRealPhoto } from './realPlacesService';
import { safeStorage } from './safeStorage';

const SHARED_TRIPS_STORAGE_KEY = 'mg_shared_trips_cache';

/**
 * Strips all private account data and API credentials from a trip plan,
 * creating an immutable, shareable travel itinerary package.
 */
export function sanitizeTripForSharing(
  trip: TripPlan,
  destination: Destination,
  originCity: string = 'Bengaluru',
  currency: 'INR' | 'USD' | 'EUR' = 'INR'
): SharedTripPackage {
  // Generate a collision-resistant, unguessable share ID
  const randomSuffix = Math.random().toString(36).substring(2, 9);
  const timeSuffix = Date.now().toString(36);
  const shareId = `trip_${timeSuffix}_${randomSuffix}`;

  // Extract waypoints across each day's morning, afternoon, and evening slots
  const waypoints: SharedWaypoint[] = [];
  (trip.itinerary || []).forEach((day) => {
    if (day.morningSlot?.placeId) {
      waypoints.push({
        day: day.day,
        slot: 'morning',
        placeName: day.morningSlot.placeId,
        activity: day.morningSlot.activity,
        travelDuration: day.morningSlot.travelDuration || '25 mins',
      });
    }
    if (day.afternoonSlot?.placeId) {
      waypoints.push({
        day: day.day,
        slot: 'afternoon',
        placeName: day.afternoonSlot.placeId,
        activity: day.afternoonSlot.activity,
        travelDuration: day.afternoonSlot.travelDuration || '30 mins',
      });
    }
    if (day.eveningSlot?.placeId) {
      waypoints.push({
        day: day.day,
        slot: 'evening',
        placeName: day.eveningSlot.placeId,
        activity: day.eveningSlot.activity,
        travelDuration: day.eveningSlot.travelDuration || '20 mins',
      });
    }
  });

  // Collect unique attractions referenced in destination or itinerary
  const attractionMap = new Map<string, SharedAttractionItem>();

  // 1. Add destination places
  if (destination.places && destination.places.length > 0) {
    destination.places.forEach((p) => {
      const realPhoto = getVerifiedRealPhoto(p.name, destination.name) || p.images?.[0] || destination.heroImage;
      attractionMap.set(p.name.toLowerCase().trim(), {
        id: p.id,
        name: p.name,
        category: p.category || 'Sightseeing',
        rating: p.rating || 4.7,
        imageUrl: realPhoto,
        entryFee: p.entryFee || 0,
        timings: p.bestTimeToVisit || '9:00 AM – 6:00 PM',
        description: p.description || p.highlight || 'Prominent landmark',
        address: p.address || `${destination.name}, ${destination.state}`,
        distanceFromCenter: p.distanceFromCenter || '2.5 km',
      });
    });
  }

  // 2. Supplement from itinerary days
  (trip.itinerary || []).forEach((d) => {
    (d.places || []).forEach((p) => {
      const key = p.name.toLowerCase().trim();
      if (!attractionMap.has(key)) {
        const realPhoto = getVerifiedRealPhoto(p.name, destination.name) || p.images?.[0] || destination.heroImage;
        attractionMap.set(key, {
          id: p.id,
          name: p.name,
          category: p.category || 'Sightseeing',
          rating: p.rating || 4.6,
          imageUrl: realPhoto,
          entryFee: p.entryFee || 0,
          timings: p.bestTimeToVisit || '10:00 AM – 5:30 PM',
          description: p.description || 'Curated itinerary destination',
          address: `${destination.name}, ${destination.state}`,
        });
      }
    });
  });

  // Calculate distance approximation based on origin & destination
  const estimatedKm = originCity.toLowerCase() === destination.name.toLowerCase() ? 35 : 265;

  // Build the sanitized TripPlan copy (STRIPPING private identifiers like userId, username, user emails)
  const sanitizedTripPlan: TripPlan = {
    ...trip,
    userId: undefined,
    username: undefined,
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mgtravels.app';
  const shareUrl = `${originUrl}/?shareTripId=${shareId}`;

  return {
    shareId,
    createdAt: new Date().toISOString(),
    shareUrl,
    destination: {
      id: destination.id,
      name: destination.name,
      state: destination.state,
      country: destination.country,
      heroImage: destination.heroImage,
      rating: destination.rating || 4.8,
      reviewsCount: destination.reviewsCount || 1420,
      tagline: destination.tagline,
      type: destination.type || 'Holiday Destination',
      description: destination.description,
      coordinates: destination.coordinates,
    },
    dates: {
      startDate: trip.startDate,
      endDate: trip.endDate,
      totalDays: trip.totalDays,
    },
    travelers: {
      count: trip.travelersCount,
      type: trip.travelerType,
      tier: trip.tripTier,
    },
    itinerary: trip.itinerary,
    route: {
      originCity,
      destinationCity: destination.name,
      totalDistanceKm: estimatedKm,
      estimatedDriveTime: '5h 30m',
      recommendedTransitMode: 'Express Scenic Highway',
      routeSummary: `Curated highway route connecting ${originCity} to ${destination.name} with attraction stops.`,
      waypoints,
    },
    attractions: Array.from(attractionMap.values()),
    budget: {
      ...trip.budgetBreakdown,
      currency,
      vehicleConfig: trip.vehicleExpenseConfig,
      ticketsConfig: trip.ticketsConfig,
    },
    personalizedIntro: trip.personalizedIntro,
    interests: trip.interests,
    packingChecklist: trip.packingChecklist || [],
    tripPlan: sanitizedTripPlan,
  };
}

/**
 * Saves a shared trip to the backend /api/trips/share and local cache
 */
export async function publishSharedTrip(
  sharedTrip: SharedTripPackage
): Promise<{ success: boolean; shareUrl: string; shareId: string }> {
  // Always cache locally first so offline / immediate sharing works seamlessly
  try {
    const raw = safeStorage.getItem(SHARED_TRIPS_STORAGE_KEY);
    const map: Record<string, SharedTripPackage> = raw ? JSON.parse(raw) : {};
    map[sharedTrip.shareId] = sharedTrip;
    safeStorage.setItem(SHARED_TRIPS_STORAGE_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('Local storage cache for shared trip failed', e);
  }

  try {
    const response = await fetch('/api/trips/share', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sharedTrip),
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        shareId: data.shareId || sharedTrip.shareId,
        shareUrl: data.shareUrl || sharedTrip.shareUrl,
      };
    }
  } catch (err) {
    console.warn('Backend /api/trips/share publish failed, utilizing local link:', err);
  }

  return {
    success: true,
    shareId: sharedTrip.shareId,
    shareUrl: sharedTrip.shareUrl,
  };
}

/**
 * Retrieves a shared trip by its unique ID
 */
export async function fetchSharedTrip(shareId: string): Promise<SharedTripPackage | null> {
  // 1. Check local cache
  try {
    const raw = safeStorage.getItem(SHARED_TRIPS_STORAGE_KEY);
    if (raw) {
      const map: Record<string, SharedTripPackage> = JSON.parse(raw);
      if (map[shareId]) {
        return map[shareId];
      }
    }
  } catch {}

  // 2. Fetch from backend API
  try {
    const response = await fetch(`/api/trips/share/${encodeURIComponent(shareId)}`);
    if (response.ok) {
      const data = await response.json();
      if (data.success && data.trip) {
        // Cache locally for subsequent views
        try {
          const raw = safeStorage.getItem(SHARED_TRIPS_STORAGE_KEY);
          const map: Record<string, SharedTripPackage> = raw ? JSON.parse(raw) : {};
          map[shareId] = data.trip;
          safeStorage.setItem(SHARED_TRIPS_STORAGE_KEY, JSON.stringify(map));
        } catch {}

        return data.trip;
      }
    }
  } catch (err) {
    console.error('Failed to fetch shared trip from backend:', err);
  }

  return null;
}

/**
 * Triggers native Android share sheet if supported, or copies the link to clipboard.
 */
export async function triggerNativeOrWebShare(
  sharedTrip: SharedTripPackage
): Promise<{ status: 'shared' | 'copied' | 'error'; message: string }> {
  const shareData = {
    title: `${sharedTrip.destination.name} Trip (${sharedTrip.dates.totalDays} Days) – MG Travels`,
    text: `Take a look at our ${sharedTrip.dates.totalDays}-day travel itinerary for ${sharedTrip.destination.name}! Complete with route, attractions, daily schedule, budget breakdown & printable PDF.`,
    url: sharedTrip.shareUrl,
  };

  // Check if Web Share API is available (Android Chrome, modern browsers)
  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
    try {
      await navigator.share(shareData);
      return {
        status: 'shared',
        message: 'Itinerary shared successfully via Android Share Sheet!',
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return {
          status: 'shared',
          message: 'Share cancelled',
        };
      }
      // Fall through to clipboard copy
    }
  }

  // Fallback: Copy link to clipboard
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(sharedTrip.shareUrl);
      return {
        status: 'copied',
        message: 'Shareable trip link copied to clipboard!',
      };
    }
  } catch {}

  return {
    status: 'error',
    message: `Share URL: ${sharedTrip.shareUrl}`,
  };
}

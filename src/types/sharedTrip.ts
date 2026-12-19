import { Destination, TripPlan, ItineraryDay, VehicleExpenseConfig, PlaceTicketConfig, TripTier } from './travel';

export interface SharedWaypoint {
  day: number;
  slot: 'morning' | 'afternoon' | 'evening';
  placeName: string;
  category?: string;
  activity?: string;
  travelDuration?: string;
  lat?: number;
  lng?: number;
}

export interface SharedAttractionItem {
  id: string;
  name: string;
  category: string;
  rating?: number;
  imageUrl?: string;
  entryFee?: number;
  timings?: string;
  description?: string;
  address?: string;
  distanceFromCenter?: string;
}

export interface SharedTripPackage {
  shareId: string;
  createdAt: string;
  shareUrl: string;
  // Destination Details
  destination: {
    id: string;
    name: string;
    state: string;
    country: string;
    heroImage: string;
    rating: number;
    reviewsCount?: number;
    tagline: string;
    type: string;
    description?: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  // Dates & Duration
  dates: {
    startDate: string;
    endDate: string;
    totalDays: number;
  };
  // Group & Experience Tier
  travelers: {
    count: number;
    type: 'solo' | 'couple' | 'family' | 'friends';
    tier: TripTier;
  };
  // Day-by-Day Itinerary
  itinerary: ItineraryDay[];
  // Route Summary & Waypoints
  route: {
    originCity: string;
    destinationCity: string;
    totalDistanceKm: number;
    estimatedDriveTime: string;
    recommendedTransitMode: string;
    routeSummary: string;
    waypoints: SharedWaypoint[];
  };
  // Curated Attractions
  attractions: SharedAttractionItem[];
  // Itemized Budget
  budget: {
    transport: number;
    hotel: number;
    food: number;
    attractions: number;
    activities: number;
    miscellaneous: number;
    total: number;
    perPersonCost: number;
    dailyCost: number;
    currency: 'INR' | 'USD' | 'EUR';
    vehicleConfig?: VehicleExpenseConfig;
    ticketsConfig?: PlaceTicketConfig[];
  };
  personalizedIntro?: string;
  interests?: string[];
  packingChecklist?: string[];
  // Sanitized TripPlan (guaranteed no credentials/userId) for immediate PDF rendering
  tripPlan: TripPlan;
}

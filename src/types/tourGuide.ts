export interface TourGuideNearbyAttraction {
  id: string;
  name: string;
  category: string;
  photoUrl: string;
  rating?: number;
  distanceKm: number;
  distanceStr: string;
  bearingDeg: number;
  directionStr: string;
  directionArrow: string;
  visitingHours?: string;
  tagline?: string;
}

export interface TourGuideExplanation {
  placeId: string;
  placeName: string;
  destinationName: string;
  category: string;
  coordinates: { lat: number; lng: number };
  photoUrl?: string;
  rating?: number;
  reviewsCount?: number;
  officialAddress?: string;

  // Real Attraction Overview
  overview: string;

  // History & Cultural Information (Reliable & Non-Fabricated)
  historyAndCulture: string;
  historicalEra?: string;
  culturalSignificance?: string;

  // Architecture (where applicable)
  architecturalStyle?: string;
  architectureExplanation?: string;

  // Key highlights
  keyHighlights: string[];

  // Estimated visit duration
  estimatedDuration: string;
  visitingHours?: string;
  entryFee?: string;
  bestTimeToVisit?: string;

  // Local stories or folklore (grounded in authentic heritage)
  localLegendsOrStories?: string;
  insiderTips: string[];

  // Conversational audio narration script for voice synthesis
  audioNarrationText: string;

  // Nearby real attractions with distances & directional indicators
  nearbyAttractions: TourGuideNearbyAttraction[];

  generatedAt: string;
  sourceAttribution: string;
}

export interface TourGuideRequestPayload {
  placeId?: string;
  placeName: string;
  destinationName?: string;
  category?: string;
  coordinates?: { lat: number; lng: number };
  address?: string;
  timings?: string;
  duration?: string;
  description?: string;
  imageUrl?: string;
  entryFee?: number | string;
  rating?: number;
}

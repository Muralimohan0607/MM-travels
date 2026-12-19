export interface ARLandmarkItem {
  id: string;
  name: string;
  cityOrRegion: string;
  stateOrCountry: string;
  coordinates?: { lat: number; lng: number };
  rating?: number;
  reviewsCount?: number;
  openingStatus?: string;
  visitingHours?: string;
  entryFee?: string;
  distanceKm?: number;
  distanceStr?: string;
  bearingDeg?: number;
  directionStr?: string;
  directionArrow?: string;
  shortAiGuide: string;
  architecturalStyle?: string;
  historicalEra?: string;
  bestTimeToVisit?: string;
  photoUrl?: string;
  officialAddress?: string;
}

export interface ARNearbyAttraction {
  id: string;
  name: string;
  category: string;
  photoUrl: string;
  rating: number;
  coordinates: { lat: number; lng: number };
  distanceKm: number;
  distanceStr: string;
  bearingDeg: number;
  directionStr: string;
  directionArrow: string;
  visitingHours?: string;
  entryFee?: number;
  tagline?: string;
}

export interface ARLandmarkRecognitionResult {
  identified: boolean;
  confidence: number;
  reason?: string;
  landmark?: ARLandmarkItem;
  nearbyAttractions: ARNearbyAttraction[];
  deviceHeadingDeg?: number;
  scannedAt: string;
}

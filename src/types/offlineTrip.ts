import { Destination, TripPlan, Place } from './travel';

export interface CachedAttractionDetail {
  id: string;
  name: string;
  category: string;
  description: string;
  entryFee: number;
  timings: string;
  duration: string;
  address?: string;
  lat: number;
  lng: number;
  bestTimeToVisit?: string;
  highlight?: string;
  contactNumber?: string;
  etiquetteTips?: string[];
  imageUrl?: string;
}

export interface OfflineCorridorStep {
  stepNumber: number;
  instruction: string;
  distance: string;
  landmark: string;
}

export interface OfflineRouteSummary {
  originCity: string;
  destinationCity: string;
  highwayCorridor: string;
  highwayCode: string;
  distanceKm: number;
  drivingTimeEstimated: string;
  tollPlazasCount: number;
  tollEstimatedCost: number;
  fuelEstimatedCost: number;
  scenicHalts: string;
  corridorSteps: OfflineCorridorStep[];
  originCoordinates: [number, number];
  destinationCoordinates: [number, number];
  waypoints: Array<{ name: string; lat: number; lng: number }>;
}

export interface OfflinePharmacy {
  name: string;
  location: string;
  hours: string;
  phone: string;
}

export interface OfflineEmergencyInfo {
  destinationName: string;
  hospitalName: string;
  hospitalLocation: string;
  hospitalPhone: string;
  policeStation: string;
  policePhone: string;
  nationalHelpline: string;
  ambulanceHelpline: string;
  touristHelpline: string;
  womenHelpline: string;
  roadsideAssistance: string;
  localPharmacies: OfflinePharmacy[];
  travelAdvisoryNotes: string[];
}

export interface OfflinePdfDocument {
  fileName: string;
  dataUrl: string; // Base64 Data URI of the generated PDF
  fileSizeBytes: number;
  fileSizeFormatted: string;
  generatedTimestamp: string;
  pageCount: number;
}

export interface CachedWeatherSnapshot {
  temperature: string;
  condition: string;
  humidity: number;
  windSpeed: number;
  snapshotTimestamp: string;
  isLive: false; // Explicitly marked not live
  disclaimer: string;
}

export interface OfflineTripPackage {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationState: string;
  destinationCountry: string;
  tagline: string;
  cachedAtTimestamp: number;
  cachedAtFormatted: string;
  estimatedStorageBytes: number;
  estimatedStorageFormatted: string;

  // 1. Full Destination Information
  destination: Destination;

  // 2. Day-by-Day Itinerary
  itinerary: TripPlan;

  // 3. Selected Attractions
  selectedAttractions: CachedAttractionDetail[];

  // 4. Route Summary
  routeSummary: OfflineRouteSummary;

  // 5. Emergency Information
  emergencyInfo: OfflineEmergencyInfo;

  // 6. Generated 3-Page PDF Passport
  pdfDocument?: OfflinePdfDocument;

  // Cached Weather Snapshot (explicitly marked not live)
  weatherSnapshot: CachedWeatherSnapshot;

  // Packing Checklist (cached)
  packingChecklist: string[];

  // Status flags
  statusFlags: {
    itineraryCached: boolean;
    destinationCached: boolean;
    attractionsCached: boolean;
    routeSummaryCached: boolean;
    emergencyInfoCached: boolean;
    pdfPassportCached: boolean;
  };
}

export interface FeatureOnlineStatus {
  name: string;
  category: 'itinerary' | 'sights' | 'route' | 'emergency' | 'pdf' | 'weather' | 'traffic' | 'booking' | 'copilot';
  isAvailableOffline: boolean;
  offlineExplanation: string;
  onlineRequirement: string;
}

import { ItineraryDay, VehicleExpenseConfig, PlaceTicketConfig, TripTier } from './travel';

export interface SavedTripDestination {
  id: string;
  name: string;
  state: string;
  country: string;
  heroImage: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  type: string;
  rating: number;
  description?: string;
  idealDays?: number;
}

export interface SavedTripDates {
  startDate: string;
  endDate: string;
  totalDays: number;
  season?: string;
}

export interface SavedTripBudget {
  total: number;
  perPersonCost: number;
  dailyCost: number;
  currency: string;
  tier: TripTier;
  breakdown: {
    transport: number;
    hotel: number;
    food: number;
    attractions: number;
    activities: number;
    miscellaneous: number;
  };
  vehicleExpense?: VehicleExpenseConfig;
  ticketExpenses?: PlaceTicketConfig[];
}

export interface SavedTripRouteWaypoint {
  name: string;
  lat: number;
  lng: number;
  stopType: 'scenic_viewpoint' | 'dining_break' | 'fuel_rest' | 'cultural_stop' | 'waypoint';
  notes?: string;
}

export interface SavedTripRoute {
  originCity: string;
  destinationCity: string;
  totalDistanceKm: number;
  estimatedDriveTime: string;
  transitMode: string; // 'Cab / Taxi' | 'Self-Drive SUV' | 'Express Bus' | 'Scenic Train' | 'Flight'
  routeSummary: string;
  scenicStops?: string[];
  waypoints?: SavedTripRouteWaypoint[];
}

export interface SavedTripSelectedPlace {
  id: string;
  name: string;
  category: string;
  ticketPrice: number;
  cameraFee?: number;
  timings?: string;
  rating?: number;
  image?: string;
  included: boolean;
  visited?: boolean;
  notes?: string;
  dayAssigned?: number;
}

export interface PdfHistoryRecord {
  id: string;
  generatedAt: string;
  title: string;
  fileName: string;
  pageCount: number;
  format: 'A4' | 'mobile_summary';
  fileSizeBytes?: number;
  downloadUrl?: string;
  notes?: string;
}

export interface SavedTrip {
  id: string;
  userId: string;
  userEmail: string;
  title: string;
  destination: SavedTripDestination;
  dates: SavedTripDates;
  itinerary: ItineraryDay[];
  budget: SavedTripBudget;
  route: SavedTripRoute;
  selectedPlaces: SavedTripSelectedPlace[];
  pdfHistory: PdfHistoryRecord[];
  travelers: {
    count: number;
    type: 'solo' | 'couple' | 'family' | 'friends';
  };
  interests: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EditTripPayload {
  title?: string;
  startDate?: string;
  endDate?: string;
  totalDays?: number;
  travelersCount?: number;
  travelerType?: 'solo' | 'couple' | 'family' | 'friends';
  tripTier?: TripTier;
  totalBudget?: number;
  originCity?: string;
  transitMode?: string;
  notes?: string;
  selectedPlaces?: SavedTripSelectedPlace[];
  itinerary?: ItineraryDay[];
}

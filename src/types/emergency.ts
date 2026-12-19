export type EmergencyServiceType =
  | 'hospital'
  | 'police'
  | 'pharmacy'
  | 'fuel'
  | 'rescue'
  | 'tourist_desk'
  | 'breakdown';

export interface VerifiedLocalService {
  id: string;
  name: string;
  type: EmergencyServiceType;
  categoryLabel: string;
  address: string;
  landmark?: string;
  phoneNumber?: string; // Only official verified landline/helpline, never invented
  is24x7: boolean;
  operatingHours?: string;
  serviceHighlights?: string[];
  coordinates?: {
    lat: number;
    lng: number;
  };
  distanceFromCenter?: string;
  directionsQuery: string; // Google Maps search or navigation query
  verifiedSource: string; // e.g. 'Government Health Department', 'State Police Directory', 'NHAI Directory'
}

export interface VerifiedHelpline {
  id: string;
  name: string;
  number: string;
  category: 'All-in-One' | 'Medical' | 'Police' | 'Women Safety' | 'Tourism' | 'Disaster' | 'Highway' | 'Railways';
  description: string;
  tollFree: boolean;
  operatingHours: string;
}

export interface DestinationEmergencyInfo {
  destinationId: string;
  destinationName: string;
  district: string;
  state: string;
  country: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  overviewNote?: string;
  safetyAdvisories: string[];
  generalHelplines: VerifiedHelpline[];
  hospitals: VerifiedLocalService[];
  policeStations: VerifiedLocalService[];
  pharmacies: VerifiedLocalService[];
  fuelStations: VerifiedLocalService[];
  otherServices: VerifiedLocalService[];
  lastVerifiedDate: string;
}

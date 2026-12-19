export type PackingCategory =
  | 'clothing'
  | 'footwear'
  | 'rain_protection'
  | 'documents'
  | 'electronics'
  | 'medicines_essentials'
  | 'activity_specific';

export type TravelerType =
  | 'solo'
  | 'couple'
  | 'family'
  | 'friends'
  | 'business'
  | 'adventure';

export type TravelMode =
  | 'flight'
  | 'car'
  | 'bike'
  | 'train'
  | 'bus';

export type ActivityTag =
  | 'trekking'
  | 'temple_heritage'
  | 'beach_watersports'
  | 'safari_wildlife'
  | 'photography'
  | 'camping_bonfire'
  | 'food_cafes'
  | 'nightlife'
  | 'city_walks';

export interface PackingAssistantItem {
  id: string;
  name: string;
  category: PackingCategory;
  quantity: number;
  unit: string; // e.g. "pcs", "pairs", "sets", "pack", "bottle"
  essential: boolean;
  packed: boolean;
  weightGrams: number;
  reason?: string; // Reason why AI added this item
  isWeatherTriggered?: boolean;
  isCustom?: boolean;
  activitySource?: ActivityTag;
}

export interface WeatherConditionPreset {
  id: string;
  label: string;
  temperature: number;
  condition: string;
  rainProbability: number;
  isRaining: boolean;
  uvIndex: number;
  description: string;
  iconType: 'sun' | 'cloud-sun' | 'cloud' | 'cloud-rain' | 'cloud-fog';
}

export interface PackingPlanParams {
  destination: string;
  durationDays: number;
  weatherCondition: string;
  temperature: number;
  rainProbability: number;
  isRaining: boolean;
  uvIndex: number;
  travelerType: TravelerType;
  travelMode: TravelMode;
  activities: ActivityTag[];
}

export interface LuggageWeightSummary {
  totalKg: number;
  packedKg: number;
  limitKg: number;
  limitLabel: string;
  isOverweight: boolean;
  cabinLimitKg: number;
  checkinLimitKg: number;
  overweightAmountKg: number;
  luggageAdvice: string;
}

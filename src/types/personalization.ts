import { TripTier } from './travel';

export interface CategoryAffinity {
  category: string;
  count: number;
  weight: number; // 0.0 to 1.0 normalized
}

export interface AttractionAffinity {
  category: string;
  count: number;
  weight: number; // 0.0 to 1.0 normalized
  examples: string[];
}

export interface TravelModeAffinity {
  mode: string;
  count: number;
  weight: number;
  avgDistanceKm: number;
}

export interface InterestAffinity {
  interest: string;
  count: number;
  weight: number;
}

export interface BudgetProfile {
  preferredTier: TripTier;
  tierDistribution: {
    budget: number; // percentage
    standard: number;
    luxury: number;
  };
  averageDailyBudget: number;
  minDailyBudget: number;
  maxDailyBudget: number;
  averageTotalBudget: number;
  sampleTripCount: number;
}

export interface LearnedTravelDna {
  travelPace: 'relaxed' | 'moderate' | 'action_packed';
  avgTripDays: number;
  dominantTravelerType: string;
  summary: string;
}

export interface PersonalizationProfile {
  userEmail: string;
  isPersonalizationActive: boolean;
  isReset: boolean;
  tripsAnalyzedCount: number;
  totalPlacesAnalyzedCount: number;
  lastUpdated: string;
  categoriesAffinity: CategoryAffinity[];
  attractionCategoriesAffinity: AttractionAffinity[];
  budgetProfile: BudgetProfile;
  travelModeAffinity: TravelModeAffinity[];
  interestsAffinity: InterestAffinity[];
  climateAffinity: Array<{ climate: string; count: number }>;
  statesExplored: Array<{ state: string; count: number }>;
  learnedTravelDna: LearnedTravelDna;
}

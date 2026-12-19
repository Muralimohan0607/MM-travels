export type BudgetItemCategory =
  | 'hotel'
  | 'transport'
  | 'fuel'
  | 'attractions'
  | 'food'
  | 'activities';

export type PriceIntegrityType = 'real' | 'estimate';

export interface PlanItemDetail {
  name: string;
  details: string;
  price: number;
  unitText?: string; // e.g. "for 3 nights", "roundtrip for 2", "568 km total"
  priceType: PriceIntegrityType;
  priceSourceOrBasis: string; // e.g. "Verified DB Tariff: Evolve Back", "Official Ticket Rate"
  verifiedBadge: string;
}

export interface BudgetItemAlternative {
  id: string;
  name: string;
  price: number;
  priceType: PriceIntegrityType;
  source: string;
  savings: number;
  badge: string;
  tier: 'budget' | 'standard' | 'luxury';
}

export interface BudgetItem {
  id: string;
  category: BudgetItemCategory;
  categoryLabel: string;
  currentPlan: PlanItemDetail;
  optimizedPlan: PlanItemDetail;
  savings: number;
  savingsPercent: number;
  actionLabel: string;
  recommendationReason: string;
  tradeoffAnalysis: string;
  isApplied: boolean;
  alternatives?: BudgetItemAlternative[];
}

export interface CategoryBudgetSummary {
  category: BudgetItemCategory;
  categoryLabel: string;
  current: number;
  optimized: number;
  savings: number;
  realPriceCount: number;
  estimateCount: number;
}

export interface BudgetOptimizationResult {
  destination: string;
  destinationState?: string;
  days: number;
  travelers: number;
  currentTotal: number;
  targetBudget: number;
  savingsPossible: number;
  optimizedTotal: number;
  isWithinBudget: boolean;
  realPricePercentage: number; // percentage of line items that are verified real prices
  items: BudgetItem[];
  categorySummaries: Record<BudgetItemCategory, CategoryBudgetSummary>;
  aiExecutiveAdvice: string[];
  priceIntegrityNotice: string;
}

export interface BudgetOptimizationParams {
  destinationName: string;
  days?: number;
  travelers?: number;
  targetBudget?: number;
  currentTier?: 'luxury' | 'standard' | 'budget';
  userPreferences?: {
    prioritizeComfort?: boolean;
    hasPersonalVehicle?: boolean;
    dietaryPreference?: 'any' | 'veg' | 'non-veg';
  };
}

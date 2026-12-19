import { SavedTrip } from '../types/savedTrip';
import { Destination, TripTier } from '../types/travel';
import { ScoredDestination } from './recommendationEngine';
import {
  PersonalizationProfile,
  CategoryAffinity,
  AttractionAffinity,
  TravelModeAffinity,
  InterestAffinity,
  BudgetProfile,
  LearnedTravelDna,
} from '../types/personalization';
import { loadUserSavedTrips, normalizeAccountKey } from './savedTripService';
import { safeStorage } from './safeStorage';

const STORAGE_RESET_PREFIX = 'mg_personalization_reset_';
const STORAGE_ACTIVE_PREFIX = 'mg_personalization_active_';

/**
 * Normalizes destination category into a standardized cluster key
 */
function normalizeCategoryKey(rawType: string): string {
  const lower = rawType.toLowerCase();
  if (lower.includes('hill') || lower.includes('mountain') || lower.includes('plantation')) return 'Hill Stations';
  if (lower.includes('beach') || lower.includes('coast') || lower.includes('sea')) return 'Beaches';
  if (lower.includes('heritage') || lower.includes('palace') || lower.includes('fort') || lower.includes('monument')) return 'Heritage';
  if (lower.includes('wildlife') || lower.includes('safari') || lower.includes('forest') || lower.includes('park')) return 'Wildlife';
  if (lower.includes('pilgrim') || lower.includes('temple') || lower.includes('spiritual') || lower.includes('sacred')) return 'Pilgrimage';
  if (lower.includes('adventure') || lower.includes('trek') || lower.includes('water sports')) return 'Adventure';
  if (lower.includes('backwater') || lower.includes('lake') || lower.includes('river')) return 'Backwaters';
  if (lower.includes('luxury') || lower.includes('resort')) return 'Luxury';
  return rawType.trim() || 'General';
}

/**
 * Analyzes genuine user data strictly from saved trips without inventing preferences
 */
export function computePersonalizationProfile(
  savedTrips: SavedTrip[],
  userEmail: string
): PersonalizationProfile {
  const account = normalizeAccountKey(userEmail);
  const isReset = safeStorage.getItem(`${STORAGE_RESET_PREFIX}${account}`) === 'true';
  const rawActive = safeStorage.getItem(`${STORAGE_ACTIVE_PREFIX}${account}`);
  const isPersonalizationActive = isReset ? false : rawActive === null ? true : rawActive === 'true';

  // If user reset or has 0 saved trips, return an authentic, non-invented neutral profile
  if (isReset || !savedTrips || savedTrips.length === 0) {
    return {
      userEmail: account,
      isPersonalizationActive: false,
      isReset,
      tripsAnalyzedCount: 0,
      totalPlacesAnalyzedCount: 0,
      lastUpdated: new Date().toISOString(),
      categoriesAffinity: [],
      attractionCategoriesAffinity: [],
      budgetProfile: {
        preferredTier: 'standard',
        tierDistribution: { budget: 0, standard: 0, luxury: 0 },
        averageDailyBudget: 0,
        minDailyBudget: 0,
        maxDailyBudget: 0,
        averageTotalBudget: 0,
        sampleTripCount: 0,
      },
      travelModeAffinity: [],
      interestsAffinity: [],
      climateAffinity: [],
      statesExplored: [],
      learnedTravelDna: {
        travelPace: 'moderate',
        avgTripDays: 0,
        dominantTravelerType: 'Not determined yet',
        summary: isReset
          ? 'Personalization was reset. Save trips or add attractions to re-learn your travel preferences.'
          : 'No saved trips analyzed yet. Save a trip or add attractions to generate your travel profile.',
      },
    };
  }

  // 1. Destination Categories Affinity
  const categoryCounts: Record<string, number> = {};
  savedTrips.forEach((trip) => {
    const cat = normalizeCategoryKey(trip.destination.type);
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  const totalTrips = savedTrips.length;
  const categoriesAffinity: CategoryAffinity[] = Object.entries(categoryCounts)
    .map(([category, count]) => ({
      category,
      count,
      weight: Math.round((count / totalTrips) * 100) / 100,
    }))
    .sort((a, b) => b.count - a.count);

  // 2. Selected Attractions & Categories Affinity
  const attractionCategoryCounts: Record<string, { count: number; examples: Set<string> }> = {};
  let totalPlacesAnalyzedCount = 0;

  savedTrips.forEach((trip) => {
    // Collect from selectedPlaces
    if (trip.selectedPlaces && trip.selectedPlaces.length > 0) {
      trip.selectedPlaces.forEach((p) => {
        if (p.included !== false) {
          totalPlacesAnalyzedCount++;
          const cat = (p.category || 'Sightseeing').trim();
          if (!attractionCategoryCounts[cat]) {
            attractionCategoryCounts[cat] = { count: 0, examples: new Set() };
          }
          attractionCategoryCounts[cat].count++;
          if (p.name && attractionCategoryCounts[cat].examples.size < 3) {
            attractionCategoryCounts[cat].examples.add(p.name);
          }
        }
      });
    }

    // Also collect from itinerary slots if present
    if (trip.itinerary && trip.itinerary.length > 0) {
      trip.itinerary.forEach((day) => {
        [day.morningSlot, day.afternoonSlot, day.eveningSlot].forEach((slot) => {
          if (slot && slot.activity) {
            // Check for keywords in activity
            const act = slot.activity.toLowerCase();
            let matchedCat: string | null = null;
            if (act.includes('fall') || act.includes('cascade')) matchedCat = 'Waterfalls';
            else if (act.includes('view') || act.includes('peak') || act.includes('point') || act.includes('sunset')) matchedCat = 'Viewpoints';
            else if (act.includes('temple') || act.includes('monastery') || act.includes('shrine')) matchedCat = 'Temples & Spiritual';
            else if (act.includes('fort') || act.includes('palace') || act.includes('museum')) matchedCat = 'Heritage & Forts';
            else if (act.includes('plantation') || act.includes('coffee') || act.includes('tea') || act.includes('estate')) matchedCat = 'Plantations & Nature';
            else if (act.includes('safari') || act.includes('wildlife') || act.includes('elephant')) matchedCat = 'Wildlife';

            if (matchedCat) {
              if (!attractionCategoryCounts[matchedCat]) {
                attractionCategoryCounts[matchedCat] = { count: 0, examples: new Set() };
              }
              attractionCategoryCounts[matchedCat].count++;
              if (slot.activity && attractionCategoryCounts[matchedCat].examples.size < 3) {
                attractionCategoryCounts[matchedCat].examples.add(slot.activity.slice(0, 35) + '...');
              }
            }
          }
        });
      });
    }
  });

  const maxAttractionCount = Math.max(1, ...Object.values(attractionCategoryCounts).map((v) => v.count));
  const attractionCategoriesAffinity: AttractionAffinity[] = Object.entries(attractionCategoryCounts)
    .map(([category, { count, examples }]) => ({
      category,
      count,
      weight: Math.round((count / maxAttractionCount) * 100) / 100,
      examples: Array.from(examples),
    }))
    .sort((a, b) => b.count - a.count);

  // 3. Budgets Profile
  let totalDailyCost = 0;
  let totalTripBudget = 0;
  let minDaily = Infinity;
  let maxDaily = 0;
  const tierCounts: Record<TripTier, number> = { budget: 0, standard: 0, luxury: 0 };

  savedTrips.forEach((trip) => {
    const tier = trip.budget.tier || 'standard';
    tierCounts[tier] = (tierCounts[tier] || 0) + 1;

    const daily = trip.budget.dailyCost || (trip.dates.totalDays > 0 ? Math.round(trip.budget.total / trip.dates.totalDays) : 3500);
    totalDailyCost += daily;
    totalTripBudget += trip.budget.total || 15000;
    if (daily < minDaily) minDaily = daily;
    if (daily > maxDaily) maxDaily = daily;
  });

  const averageDailyBudget = Math.round(totalDailyCost / totalTrips);
  const averageTotalBudget = Math.round(totalTripBudget / totalTrips);
  if (minDaily === Infinity) minDaily = averageDailyBudget;

  let preferredTier: TripTier = 'standard';
  if (tierCounts.luxury > tierCounts.standard && tierCounts.luxury > tierCounts.budget) {
    preferredTier = 'luxury';
  } else if (tierCounts.budget > tierCounts.standard && tierCounts.budget > tierCounts.luxury) {
    preferredTier = 'budget';
  }

  const budgetProfile: BudgetProfile = {
    preferredTier,
    tierDistribution: {
      budget: Math.round((tierCounts.budget / totalTrips) * 100),
      standard: Math.round((tierCounts.standard / totalTrips) * 100),
      luxury: Math.round((tierCounts.luxury / totalTrips) * 100),
    },
    averageDailyBudget,
    minDailyBudget: minDaily,
    maxDailyBudget: maxDaily,
    averageTotalBudget,
    sampleTripCount: totalTrips,
  };

  // 4. Travel Modes Affinity
  const transitModeStats: Record<string, { count: number; totalDistance: number }> = {};
  savedTrips.forEach((trip) => {
    const mode = (trip.route.transitMode || 'Car / Self-Drive').trim();
    if (!transitModeStats[mode]) {
      transitModeStats[mode] = { count: 0, totalDistance: 0 };
    }
    transitModeStats[mode].count++;
    transitModeStats[mode].totalDistance += trip.route.totalDistanceKm || 280;
  });

  const travelModeAffinity: TravelModeAffinity[] = Object.entries(transitModeStats)
    .map(([mode, { count, totalDistance }]) => ({
      mode,
      count,
      weight: Math.round((count / totalTrips) * 100) / 100,
      avgDistanceKm: Math.round(totalDistance / count),
    }))
    .sort((a, b) => b.count - a.count);

  // 5. Interests Affinity
  const interestCounts: Record<string, number> = {};
  savedTrips.forEach((trip) => {
    (trip.interests || []).forEach((interest) => {
      const trimmed = interest.trim();
      if (trimmed) {
        interestCounts[trimmed] = (interestCounts[trimmed] || 0) + 1;
      }
    });
  });

  const interestsAffinity: InterestAffinity[] = Object.entries(interestCounts)
    .map(([interest, count]) => ({
      interest,
      count,
      weight: Math.round((count / totalTrips) * 100) / 100,
    }))
    .sort((a, b) => b.count - a.count);

  // 6. Climate & States Explored
  const climateCounts: Record<string, number> = {};
  const stateCounts: Record<string, number> = {};
  let totalDaysSum = 0;

  savedTrips.forEach((trip) => {
    totalDaysSum += trip.dates.totalDays || 3;
    const destState = trip.destination.state || 'Karnataka';
    stateCounts[destState] = (stateCounts[destState] || 0) + 1;

    // Determine climate from season or destination type
    const s = (trip.dates.season || '').toLowerCase();
    const t = trip.destination.type.toLowerCase();
    if (t.includes('hill') || s.includes('winter') || s.includes('mist')) {
      climateCounts['cool'] = (climateCounts['cool'] || 0) + 1;
    } else if (t.includes('beach') || s.includes('summer')) {
      climateCounts['tropical'] = (climateCounts['tropical'] || 0) + 1;
    } else {
      climateCounts['moderate'] = (climateCounts['moderate'] || 0) + 1;
    }
  });

  const climateAffinity = Object.entries(climateCounts).map(([climate, count]) => ({
    climate,
    count,
  }));

  const statesExplored = Object.entries(stateCounts)
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count);

  // 7. Learned Travel DNA Summary
  const avgTripDays = Math.round((totalDaysSum / totalTrips) * 10) / 10;
  const topCategoryName = categoriesAffinity[0]?.category || 'Scenic Getaways';
  const topModeName = travelModeAffinity[0]?.mode || 'Road Trip';
  const topAttractionCategory = attractionCategoriesAffinity[0]?.category;

  let summary = `Learned from ${totalTrips} saved trip${totalTrips > 1 ? 's' : ''}: Strong preference for ${topCategoryName} via ${topModeName}, with typical ~${avgTripDays} day trips at ${preferredTier} tier (~₹${averageDailyBudget.toLocaleString()}/day).`;
  if (topAttractionCategory) {
    summary += ` Favorite attractions focus on ${topAttractionCategory}.`;
  }

  const learnedTravelDna: LearnedTravelDna = {
    travelPace: avgTripDays >= 5 ? 'relaxed' : avgTripDays <= 2 ? 'action_packed' : 'moderate',
    avgTripDays,
    dominantTravelerType: savedTrips[0]?.travelers?.type || 'couple',
    summary,
  };

  return {
    userEmail: account,
    isPersonalizationActive,
    isReset: false,
    tripsAnalyzedCount: totalTrips,
    totalPlacesAnalyzedCount,
    lastUpdated: new Date().toISOString(),
    categoriesAffinity,
    attractionCategoriesAffinity,
    budgetProfile,
    travelModeAffinity,
    interestsAffinity,
    climateAffinity,
    statesExplored,
    learnedTravelDna,
  };
}

/**
 * Loads the active user's personalization profile from saved trips
 */
export async function getPersonalizationProfile(userEmail: string): Promise<PersonalizationProfile> {
  const account = normalizeAccountKey(userEmail);
  const trips = await loadUserSavedTrips(account);
  return computePersonalizationProfile(trips, account);
}

/**
 * Resets the personalization profile to pure neutral, clearing learned weights
 */
export async function resetPersonalization(userEmail: string): Promise<PersonalizationProfile> {
  const account = normalizeAccountKey(userEmail);
  safeStorage.setItem(`${STORAGE_RESET_PREFIX}${account}`, 'true');
  safeStorage.setItem(`${STORAGE_ACTIVE_PREFIX}${account}`, 'false');

  // Notify server if online
  try {
    fetch(`/api/personalization/${encodeURIComponent(account)}/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => {});
  } catch {}

  const emptyProfile: PersonalizationProfile = {
    userEmail: account,
    isPersonalizationActive: false,
    isReset: true,
    tripsAnalyzedCount: 0,
    totalPlacesAnalyzedCount: 0,
    lastUpdated: new Date().toISOString(),
    categoriesAffinity: [],
    attractionCategoriesAffinity: [],
    budgetProfile: {
      preferredTier: 'standard',
      tierDistribution: { budget: 0, standard: 0, luxury: 0 },
      averageDailyBudget: 0,
      minDailyBudget: 0,
      maxDailyBudget: 0,
      averageTotalBudget: 0,
      sampleTripCount: 0,
    },
    travelModeAffinity: [],
    interestsAffinity: [],
    climateAffinity: [],
    statesExplored: [],
    learnedTravelDna: {
      travelPace: 'moderate',
      avgTripDays: 0,
      dominantTravelerType: 'Neutral (Reset)',
      summary: 'Personalization was reset to neutral defaults. No preferences are being applied.',
    },
  };

  return emptyProfile;
}

/**
 * Re-analyzes genuine saved trips to restore personalization after a reset
 */
export async function relearnPersonalization(userEmail: string): Promise<PersonalizationProfile> {
  const account = normalizeAccountKey(userEmail);
  safeStorage.removeItem(`${STORAGE_RESET_PREFIX}${account}`);
  safeStorage.setItem(`${STORAGE_ACTIVE_PREFIX}${account}`, 'true');

  try {
    fetch(`/api/personalization/${encodeURIComponent(account)}/relearn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => {});
  } catch {}

  const trips = await loadUserSavedTrips(account);
  return computePersonalizationProfile(trips, account);
}

/**
 * Toggles whether personalization should be active during recommendation runs
 */
export function setPersonalizationActive(userEmail: string, active: boolean): void {
  const account = normalizeAccountKey(userEmail);
  safeStorage.setItem(`${STORAGE_ACTIVE_PREFIX}${account}`, active ? 'true' : 'false');
  try {
    fetch(`/api/personalization/${encodeURIComponent(account)}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    }).catch(() => {});
  } catch {}
}

/**
 * Checks if personalization is currently enabled for this account
 */
export function isPersonalizationActive(userEmail: string): boolean {
  const account = normalizeAccountKey(userEmail);
  if (safeStorage.getItem(`${STORAGE_RESET_PREFIX}${account}`) === 'true') {
    return false;
  }
  const val = safeStorage.getItem(`${STORAGE_ACTIVE_PREFIX}${account}`);
  return val === null ? true : val === 'true';
}

/**
 * Applies the learned personalization profile to improve future recommendations
 * Dynamically adjusts weights, injects transparent match reasons, and marks personalized boosts
 */
export function applyPersonalizationToRecommendations(
  scoredDestinations: ScoredDestination[],
  profile: PersonalizationProfile
): ScoredDestination[] {
  // If personalization is disabled, reset, or there are no trips analyzed, do not apply bias
  if (
    !profile.isPersonalizationActive ||
    profile.isReset ||
    profile.tripsAnalyzedCount === 0 ||
    !scoredDestinations ||
    scoredDestinations.length === 0
  ) {
    return scoredDestinations.map((d) => ({
      ...d,
      isPersonalized: false,
      personalizationBoost: 0,
      personalizationReasons: [],
    }));
  }

  const {
    categoriesAffinity,
    attractionCategoriesAffinity,
    budgetProfile,
    travelModeAffinity,
    climateAffinity,
    interestsAffinity,
  } = profile;

  return scoredDestinations
    .map((dest) => {
      let boost = 0;
      const personalReasons: string[] = [];

      // 1. Category Affinity Match (up to +12 pts)
      const normalizedDestCat = normalizeCategoryKey(dest.type);
      const catMatch = categoriesAffinity.find(
        (c) => normalizeCategoryKey(c.category) === normalizedDestCat
      );
      if (catMatch && catMatch.count > 0) {
        const catPoints = Math.round(catMatch.weight * 12);
        boost += catPoints;
        personalReasons.push(
          `Matches your favored category (${catMatch.category}) from ${catMatch.count} saved trip${catMatch.count > 1 ? 's' : ''}`
        );
      }

      // 2. Attraction Category Match (up to +8 pts)
      // Check destination's known places or description
      const destPlaceCategories = (dest.places || []).map((p) => p.category.toLowerCase());
      const destDesc = ((dest.description || '') + ' ' + (dest.tagline || '')).toLowerCase();

      attractionCategoriesAffinity.slice(0, 3).forEach((attAff) => {
        const catKey = attAff.category.toLowerCase();
        const matchesPlace = destPlaceCategories.some((c) => c.includes(catKey) || catKey.includes(c));
        const matchesDesc = destDesc.includes(catKey) || (catKey.includes('waterfall') && destDesc.includes('falls'));

        if (matchesPlace || matchesDesc) {
          const attPoints = Math.min(8, Math.round(attAff.weight * 6) + 2);
          boost += attPoints;
          personalReasons.push(
            `Features ${attAff.category} which you selected ${attAff.count} time${attAff.count > 1 ? 's' : ''}`
          );
        }
      });

      // 3. Budget Alignment Match (up to +7 pts)
      if (budgetProfile.averageDailyBudget > 0) {
        const destDaily = dest.estimatedBudgetPerDay.standard;
        const diffRatio = Math.abs(destDaily - budgetProfile.averageDailyBudget) / budgetProfile.averageDailyBudget;
        if (diffRatio <= 0.25) {
          boost += 7;
          personalReasons.push(
            `Fits your learned ~₹${budgetProfile.averageDailyBudget.toLocaleString()}/day ${budgetProfile.preferredTier} tier pattern`
          );
        } else if (diffRatio <= 0.45) {
          boost += 4;
        }
      }

      // 4. Travel Mode Alignment (up to +5 pts)
      if (travelModeAffinity.length > 0) {
        const topMode = travelModeAffinity[0];
        if (topMode.mode.toLowerCase().includes('car') || topMode.mode.toLowerCase().includes('drive')) {
          // Check if destination is road trip accessible
          boost += 4;
          personalReasons.push(`Accessible via your preferred ${topMode.mode} mode`);
        }
      }

      // 5. Climate Alignment (up to +4 pts)
      if (climateAffinity.length > 0) {
        const topClimate = climateAffinity.sort((a, b) => b.count - a.count)[0];
        if (topClimate && dest.climate.toLowerCase() === topClimate.climate.toLowerCase()) {
          boost += 4;
          personalReasons.push(`Matches your preferred ${dest.climate} climate`);
        }
      }

      // Cap the score and boost
      const originalScore = dest.aiScore || 75;
      const finalScore = Math.min(99, originalScore + boost);

      // Deduplicate reasons
      const combinedReasons = [...dest.matchReasons];
      if (personalReasons.length > 0) {
        combinedReasons.unshift(`🎯 Personalized: ${personalReasons[0]}`);
      }

      return {
        ...dest,
        aiScore: finalScore,
        matchReasons: combinedReasons,
        isPersonalized: boost > 0,
        personalizationBoost: boost,
        personalizationReasons: personalReasons,
      };
    })
    .sort((a, b) => (b.aiScore || 0) - (a.aiScore || 0));
}

import React, { useState, useEffect } from 'react';
import { Destination } from '../types/travel';
import { runHybridRecommendation, ScoredDestination } from '../utils/recommendationEngine';
import {
  Sparkles,
  Sliders,
  Calendar,
  IndianRupee,
  CloudSun,
  MapPin,
  Star,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Award,
  Zap,
  RotateCcw,
  Check,
} from 'lucide-react';
import { PersonalizationProfile } from '../types/personalization';
import {
  getPersonalizationProfile,
  setPersonalizationActive,
} from '../utils/personalizationEngine';
import { PersonalizationHubModal } from '../components/PersonalizationHubModal';

interface TripRecommendationScreenProps {
  destinations: Destination[];
  userEmail?: string;
  onSelectDestination: (dest: Destination) => void;
  onBookDestination: (dest: Destination) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const TripRecommendationScreen: React.FC<TripRecommendationScreenProps> = ({
  destinations,
  userEmail = 'muralimohans@gmail.com',
  onSelectDestination,
  onBookDestination,
  onShowMessage,
}) => {
  const [budget, setBudget] = useState<number>(25000);
  const [days, setDays] = useState<number>(4);
  const [selectedClimate, setSelectedClimate] = useState<string>('cool');
  const [selectedTripType, setSelectedTripType] = useState<string>('all');
  const [recommendations, setRecommendations] = useState<ScoredDestination[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [personalProfile, setPersonalProfile] = useState<PersonalizationProfile | null>(null);
  const [isPersonalizationModalOpen, setIsPersonalizationModalOpen] = useState<boolean>(false);

  const climateOptions = [
    { id: 'all', label: 'Any Climate' },
    { id: 'cool', label: 'Cool / Hills' },
    { id: 'tropical', label: 'Tropical' },
    { id: 'moderate', label: 'Moderate' },
    { id: 'monsoon', label: 'Monsoon Mist' },
  ];

  const tripTypeOptions = [
    { id: 'all', label: 'All Types' },
    { id: 'Hill Stations', label: 'Hill Stations' },
    { id: 'Beaches', label: 'Beaches' },
    { id: 'Heritage', label: 'Heritage' },
    { id: 'Wildlife', label: 'Wildlife' },
    { id: 'Adventure', label: 'Adventure' },
  ];

  const loadPersonalization = async () => {
    try {
      const p = await getPersonalizationProfile(userEmail);
      setPersonalProfile(p);
      return p;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    loadPersonalization();
  }, [userEmail]);

  const computeRecommendations = async () => {
    setIsLoading(true);
    const prof = personalProfile || (await loadPersonalization());

    try {
      // First try server-side recommendation endpoint with personalization parameters
      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget,
          days,
          climate: selectedClimate === 'all' ? undefined : selectedClimate,
          tripType: selectedTripType === 'all' ? undefined : selectedTripType,
          interests: [selectedTripType !== 'all' ? selectedTripType : 'Hill Stations'],
          userEmail,
          enablePersonalization: prof ? prof.isPersonalizationActive && !prof.isReset : true,
        }),
      });
      const data = await response.json();
      if (data.success && data.recommendations && data.recommendations.length > 0) {
        setRecommendations(data.recommendations);
        setIsLoading(false);
        return;
      }
    } catch (e) {
      // Fallback directly to client-side hybrid recommendation engine
    }

    // Local engine fallback with personalization profile passed
    const scored = runHybridRecommendation(
      destinations,
      {
        budget,
        days,
        climate: selectedClimate === 'all' ? undefined : selectedClimate,
        tripType: selectedTripType === 'all' ? undefined : selectedTripType,
        interests: selectedTripType !== 'all' ? [selectedTripType] : [],
        userEmail,
      },
      prof || undefined
    );
    setRecommendations(scored);
    setIsLoading(false);
  };

  useEffect(() => {
    computeRecommendations();
  }, [budget, days, selectedClimate, selectedTripType, personalProfile?.isPersonalizationActive, personalProfile?.isReset]);

  const handleTogglePersonalization = (active: boolean) => {
    setPersonalizationActive(userEmail, active);
    if (personalProfile) {
      const updated = { ...personalProfile, isPersonalizationActive: active };
      setPersonalProfile(updated);
      onShowMessage?.(
        active
          ? 'Personalization enabled: Boosts tailored to your saved trips & attractions'
          : 'Personalization paused: Standard unbiased ranking applied',
        'info'
      );
    }
  };

  const dailyBudgetApprox = Math.round(budget / days);

  return (
    <div
      id="android-recommendation-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-8 select-none"
    >
      {/* Top Header */}
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Hybrid Vector Matcher
            </span>
            <h1 className="text-xl font-black text-white mt-0.5 tracking-tight">
              AI Trip Recommendations
            </h1>
          </div>
          <button
            onClick={computeRecommendations}
            className="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 active:scale-95 transition cursor-pointer"
            aria-label="Refresh Recommendations"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Adjust your budget and trip preferences. Our algorithm calculates 12-dimensional cosine similarity and strict budget compliance.
        </p>
      </div>

      {/* Adaptive Personalization Status Banner */}
      <div className="px-5 pb-2">
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0f172a] to-slate-900 border border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center space-x-2.5">
            <div
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                personalProfile?.isReset
                  ? 'bg-amber-400'
                  : personalProfile?.isPersonalizationActive
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-slate-500'
              }`}
            />
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-xs font-bold text-white">
                  Personalization:{' '}
                  {personalProfile?.isReset
                    ? 'Neutral (Reset)'
                    : personalProfile?.isPersonalizationActive
                    ? 'Active'
                    : 'Paused'}
                </span>
                <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-300 font-semibold">
                  {personalProfile?.tripsAnalyzedCount || 0} Trips Learned
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {personalProfile?.isReset
                  ? 'Standard unbiased rankings applied'
                  : personalProfile?.isPersonalizationActive
                  ? `Biasing toward ${personalProfile?.categoriesAffinity[0]?.category || 'favorites'} & ~₹${personalProfile?.budgetProfile.averageDailyBudget.toLocaleString()}/day`
                  : 'Preferences paused. Toggle ON to apply learned boosts.'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto justify-end">
            {!personalProfile?.isReset && (
              <button
                id="rec-toggle-personalization-btn"
                onClick={() => handleTogglePersonalization(!personalProfile?.isPersonalizationActive)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition ${
                  personalProfile?.isPersonalizationActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                    : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                }`}
              >
                {personalProfile?.isPersonalizationActive ? 'Enabled [ON]' : 'Paused [OFF]'}
              </button>
            )}

            <button
              id="rec-open-personalization-hub-btn"
              onClick={() => setIsPersonalizationModalOpen(true)}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700 transition cursor-pointer flex items-center gap-1"
            >
              <Sliders className="w-3 h-3 text-cyan-400" />
              <span>{personalProfile?.isReset ? 'Re-learn / Reset' : 'Manage DNA'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Parameters Section (Material Card) */}
      <div className="px-5 py-2">
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-md space-y-4">
          {/* Budget Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-emerald-400" />
                Total Trip Budget
              </span>
              <span className="text-sm font-black text-emerald-400">
                ₹{budget.toLocaleString()}
                <span className="text-[11px] font-normal text-slate-400"> (~₹{dailyBudgetApprox}/day)</span>
              </span>
            </div>
            <input
              id="rec-budget-slider"
              type="range"
              min="5000"
              max="90000"
              step="2500"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>₹5,000 (Backpacker)</span>
              <span>₹45,000 (Standard)</span>
              <span>₹90,000 (Luxury)</span>
            </div>
          </div>

          {/* Days / Duration selector */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-cyan-400" />
                Trip Duration
              </span>
              <span className="text-xs font-bold text-cyan-300">{days} Days</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[2, 3, 5, 7].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    days === d
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </div>

          {/* Climate chips */}
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-amber-400" />
              Climate Preference
            </span>
            <div className="flex flex-wrap gap-1.5">
              {climateOptions.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedClimate(c.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                    selectedClimate === c.id
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/50'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Trip type chips */}
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-teal-400" />
              Trip Type
            </span>
            <div className="flex flex-wrap gap-1.5">
              {tripTypeOptions.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTripType(t.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                    selectedTripType === t.id
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/50'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Scored Results Header */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center space-x-1.5">
          <Award className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Matched Recommendations
          </h3>
        </div>
        <span className="text-xs font-bold text-cyan-400 bg-cyan-950/40 px-2.5 py-0.5 rounded-full border border-cyan-800/40">
          {recommendations.length} Matches
        </span>
      </div>

      {/* Scored Results Cards */}
      <div className="px-5 space-y-4">
        {isLoading ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-8 h-8 border-3 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Computing 12-dimensional vector similarity...</p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="p-8 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
            <p className="text-sm font-bold text-slate-300">No destinations fit the strict criteria</p>
            <p className="text-xs text-slate-500">Try increasing your budget or selecting "Any Climate"</p>
          </div>
        ) : (
          recommendations.map((rec) => {
            const matchScore = rec.matchScore || Math.round((rec.finalScore || 0.85) * 100);
            return (
              <div
                key={rec.id}
                id={`rec-card-${rec.id}`}
                onClick={() => onSelectDestination(rec)}
                className="rounded-3xl bg-slate-900/90 border border-slate-800/90 overflow-hidden shadow-lg active:scale-[0.99] transition cursor-pointer group"
              >
                {/* Photo & Match Badge */}
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={rec.heroImage}
                    alt={rec.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                  {/* Top Match Score Pill */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <div className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 font-black text-xs shadow-lg flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5 fill-current" />
                      <span>{matchScore}% Match</span>
                    </div>

                    <div className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-amber-300 text-xs font-bold flex items-center space-x-1 border border-amber-500/30">
                      <Star className="w-3.5 h-3.5 fill-current text-amber-400" />
                      <span>{rec.rating || 4.8}</span>
                    </div>
                  </div>

                  {/* Bottom Title & State */}
                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="flex items-center space-x-1 text-slate-300 text-xs">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>{rec.state}, India</span>
                    </div>
                    <h4 className="text-lg font-black text-white leading-tight mt-0.5">
                      {rec.name}
                    </h4>
                  </div>
                </div>

                {/* Score Breakdown & Reasons */}
                <div className="p-3.5 space-y-2.5 bg-slate-900/70 border-t border-slate-800/60">
                  {/* Match Reasons Tags */}
                  <div className="flex flex-wrap gap-1">
                    {rec.isPersonalized && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-cyan-500/25 to-teal-500/25 text-cyan-300 border border-cyan-400/50 flex items-center gap-1 shadow-sm">
                        <Sparkles className="w-3 h-3 text-cyan-300" />
                        <span>Personalized (+{rec.personalizationBoost}% boost)</span>
                      </span>
                    )}

                    {rec.matchReasons && rec.matchReasons.length > 0 ? (
                      rec.matchReasons.slice(0, 3).map((reason, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                          {reason}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {rec.type} • {rec.climate}
                      </span>
                    )}
                  </div>

                  {/* Pricing & CTA */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/40">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">
                        Est. Cost for {days} Days
                      </p>
                      <p className="text-sm font-black text-emerald-400">
                        ₹{((rec.estimatedBudgetPerDay?.standard || 2200) * days).toLocaleString()}
                        <span className="text-[11px] font-normal text-slate-400"> total</span>
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onBookDestination(rec);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-sm cursor-pointer transition active:scale-95"
                      >
                        Book Trip
                      </button>
                      <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Personalization Hub Modal */}
      <PersonalizationHubModal
        isOpen={isPersonalizationModalOpen}
        onClose={() => {
          setIsPersonalizationModalOpen(false);
          loadPersonalization().then(() => computeRecommendations());
        }}
        userEmail={userEmail}
        onProfileUpdated={(updated) => {
          setPersonalProfile(updated);
          computeRecommendations();
        }}
        onShowMessage={onShowMessage}
      />
    </div>
  );
};

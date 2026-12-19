import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Compass,
  IndianRupee,
  Navigation,
  MapPin,
  Flame,
  ShieldCheck,
  X,
  RefreshCw,
  Eye,
  Check,
  Zap,
} from 'lucide-react';
import { PersonalizationProfile } from '../types/personalization';
import {
  getPersonalizationProfile,
  resetPersonalization,
  relearnPersonalization,
  setPersonalizationActive,
} from '../utils/personalizationEngine';

interface PersonalizationHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onProfileUpdated?: (updatedProfile: PersonalizationProfile) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const PersonalizationHubModal: React.FC<PersonalizationHubModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  onProfileUpdated,
  onShowMessage,
}) => {
  const [profile, setProfile] = useState<PersonalizationProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [isRelearning, setIsRelearning] = useState<boolean>(false);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const p = await getPersonalizationProfile(userEmail);
      setProfile(p);
      onProfileUpdated?.(p);
    } catch (err) {
      console.error('Failed to load personalization profile', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadProfile();
      setIsResetConfirmOpen(false);
    }
  }, [isOpen, userEmail]);

  if (!isOpen) return null;

  const handleToggleActive = (active: boolean) => {
    setPersonalizationActive(userEmail, active);
    if (profile) {
      const updated = { ...profile, isPersonalizationActive: active };
      setProfile(updated);
      onProfileUpdated?.(updated);
      onShowMessage?.(
        active
          ? 'Personalization enabled. Recommendations now use your learned travel profile.'
          : 'Personalization paused. Recommendations will use neutral, unbiased rankings.',
        'info'
      );
    }
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const resetProf = await resetPersonalization(userEmail);
      setProfile(resetProf);
      setIsResetConfirmOpen(false);
      onProfileUpdated?.(resetProf);
      onShowMessage?.('Personalization reset to neutral. No preferences are being applied.', 'success');
    } catch (err) {
      onShowMessage?.('Failed to reset personalization', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  const handleRelearn = async () => {
    setIsRelearning(true);
    try {
      const relearned = await relearnPersonalization(userEmail);
      setProfile(relearned);
      onProfileUpdated?.(relearned);
      onShowMessage?.(
        `Learned preferences re-analyzed from ${relearned.tripsAnalyzedCount} saved trips!`,
        'success'
      );
    } catch (err) {
      onShowMessage?.('Failed to re-analyze saved trips', 'error');
    } finally {
      setIsRelearning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div
        id="personalization-hub-modal"
        className="relative w-full max-w-2xl bg-[#0f172a] border border-cyan-500/30 rounded-3xl shadow-2xl overflow-hidden my-6 text-slate-100 flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-[#0f172a] to-slate-900 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-slate-950 shadow-md shadow-cyan-500/20 font-black">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Travel Personalization Engine
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                  Adaptive AI
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Learned strictly from your genuine saved trips, attractions & routes
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Active Status & Controls Bar */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div
                  className={`w-3 h-3 rounded-full ${
                    profile?.isReset
                      ? 'bg-amber-400'
                      : profile?.isPersonalizationActive
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-500'
                  }`}
                />
                <div>
                  <h3 className="font-bold text-white text-sm">
                    {profile?.isReset
                      ? 'Personalization Status: Neutral (Reset)'
                      : profile?.isPersonalizationActive
                      ? 'Personalization Status: Active & Applying'
                      : 'Personalization Status: Paused'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {profile?.isReset
                      ? 'Zero preferences applied. Unbiased standard ranking in effect.'
                      : profile?.isPersonalizationActive
                      ? `Applying insights from ${profile?.tripsAnalyzedCount || 0} saved trips & ${profile?.totalPlacesAnalyzedCount || 0} attractions.`
                      : 'Learned profile retained but recommendations use neutral ranking.'}
                  </p>
                </div>
              </div>

              {!profile?.isReset && (
                <button
                  id="personalization-toggle-active-btn"
                  onClick={() => handleToggleActive(!profile?.isPersonalizationActive)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                    profile?.isPersonalizationActive
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                  }`}
                >
                  {profile?.isPersonalizationActive ? 'Enabled [ON]' : 'Paused [OFF]'}
                </button>
              )}
            </div>

            {/* Authenticity Guarantee Note */}
            <div className="flex items-center space-x-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[10px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                <strong className="text-slate-200">Authenticity Guarantee:</strong> We never invent
                preferences or personal data. Every metric shown below represents actual choices
                from your saved itineraries.
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
              <p className="text-xs">Analyzing your saved trips and travel habits...</p>
            </div>
          ) : profile?.isReset ? (
            /* Reset State View */
            <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center mx-auto">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Personalization is currently Reset</h4>
                <p className="text-xs text-slate-300 max-w-md mx-auto mt-1">
                  All learned affinity weights have been cleared to a clean, neutral baseline.
                  Future destination recommendations will rank purely on your explicit filters
                  without personal weighting.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  id="personalization-relearn-btn"
                  onClick={handleRelearn}
                  disabled={isRelearning}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-md cursor-pointer transition active:scale-95 disabled:opacity-50"
                >
                  {isRelearning ? 'Re-analyzing Trips...' : 'Re-analyze My Saved Trips'}
                </button>
              </div>
            </div>
          ) : (
            /* Active Learned Insights */
            <div className="space-y-4">
              {/* Summary Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-cyan-950/60 border border-cyan-500/30">
                <div className="flex items-center space-x-2 text-cyan-300 font-bold mb-1">
                  <Flame className="w-4 h-4 text-cyan-400" />
                  <span>Learned Travel Profile</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {profile?.learnedTravelDna.summary}
                </p>
              </div>

              {/* 1. Destination Categories Affinity */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-cyan-400" />
                    Top Category Affinities
                  </h4>
                  <span className="text-[10px] text-slate-400">
                    {profile?.tripsAnalyzedCount} trips analyzed
                  </span>
                </div>

                {profile?.categoriesAffinity && profile.categoriesAffinity.length > 0 ? (
                  <div className="space-y-2">
                    {profile.categoriesAffinity.map((cat, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-200">{cat.category}</span>
                          <span className="text-slate-400">
                            {cat.count} trip{cat.count > 1 ? 's' : ''} ({Math.round(cat.weight * 100)}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-teal-400 rounded-full transition-all duration-500"
                            style={{ width: `${Math.round(cat.weight * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic text-[11px]">No category preferences recorded yet.</p>
                )}
              </div>

              {/* 2. Selected Attractions Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    Attraction Preferences ({profile?.totalPlacesAnalyzedCount} places)
                  </h4>
                  <span className="text-[10px] text-slate-400">Selected in itineraries</span>
                </div>

                {profile?.attractionCategoriesAffinity && profile.attractionCategoriesAffinity.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {profile.attractionCategoriesAffinity.map((att, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold text-[11px]">
                          <span className="text-emerald-300 truncate">{att.category}</span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                            {att.count}x
                          </span>
                        </div>
                        {att.examples && att.examples.length > 0 && (
                          <p className="text-[10px] text-slate-400 truncate">
                            e.g. {att.examples.slice(0, 2).join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic text-[11px]">No attraction categories recorded yet.</p>
                )}
              </div>

              {/* 3. Budget Intelligence */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white flex items-center gap-1.5">
                    <IndianRupee className="w-3.5 h-3.5 text-amber-400" />
                    Budget Intelligence
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase">
                    {profile?.budgetProfile.preferredTier} Tier
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase">Avg Daily Spend</span>
                    <p className="text-sm font-bold text-amber-300 mt-0.5">
                      ₹{profile?.budgetProfile.averageDailyBudget.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase">Avg Trip Total</span>
                    <p className="text-sm font-bold text-emerald-300 mt-0.5">
                      ₹{profile?.budgetProfile.averageTotalBudget.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase">Avg Duration</span>
                    <p className="text-sm font-bold text-cyan-300 mt-0.5">
                      {profile?.learnedTravelDna.avgTripDays} Days
                    </p>
                  </div>
                </div>

                {/* Tier Distribution Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Tier distribution:</span>
                    <span>
                      {profile?.budgetProfile.tierDistribution.budget}% Budget •{' '}
                      {profile?.budgetProfile.tierDistribution.standard}% Standard •{' '}
                      {profile?.budgetProfile.tierDistribution.luxury}% Luxury
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full flex overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${profile?.budgetProfile.tierDistribution.budget || 0}%` }}
                    />
                    <div
                      className="bg-cyan-500 h-full"
                      style={{ width: `${profile?.budgetProfile.tierDistribution.standard || 0}%` }}
                    />
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${profile?.budgetProfile.tierDistribution.luxury || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 4. Travel Modes & Routes */}
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
                <h4 className="font-bold text-white flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  Travel Modes & Transit
                </h4>
                {profile?.travelModeAffinity && profile.travelModeAffinity.length > 0 ? (
                  <div className="space-y-1.5">
                    {profile.travelModeAffinity.map((mode, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-[11px]"
                      >
                        <span className="font-semibold text-slate-200">{mode.mode}</span>
                        <div className="flex items-center space-x-2 text-slate-400 text-[10px]">
                          <span>{mode.count} trip{mode.count > 1 ? 's' : ''}</span>
                          <span>•</span>
                          <span className="text-cyan-400 font-semibold">~{mode.avgDistanceKm} km</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic text-[11px]">No travel modes analyzed yet.</p>
                )}
              </div>

              {/* How Personalization Impacts Recommendations */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                <h4 className="font-bold text-slate-300 text-[11px] flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-cyan-400" />
                  How This Improves Recommendations:
                </h4>
                <ul className="space-y-1 text-[10px] text-slate-400 list-disc list-inside">
                  <li>Promotes destinations matching your top categories (+12% match boost)</li>
                  <li>Highlights places with your preferred attraction types (Waterfalls, Viewpoints, etc.)</li>
                  <li>Aligns total cost estimates with your typical ~₹{profile?.budgetProfile.averageDailyBudget.toLocaleString()}/day pace</li>
                  <li>Prioritizes trips reachable via your preferred transit modes</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer & Reset Control */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div>
            {!profile?.isReset && !isResetConfirmOpen && (
              <button
                id="personalization-open-reset-btn"
                onClick={() => setIsResetConfirmOpen(true)}
                className="text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer py-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Personalization Data</span>
              </button>
            )}

            {isResetConfirmOpen && (
              <div className="flex items-center space-x-2 bg-rose-950/80 border border-rose-500/40 p-2 rounded-xl">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="text-[11px] text-rose-200">Clear all learned weights?</span>
                <button
                  id="personalization-confirm-reset-btn"
                  onClick={handleReset}
                  disabled={isResetting}
                  className="px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-[10px] cursor-pointer disabled:opacity-50"
                >
                  {isResetting ? 'Resetting...' : 'Yes, Reset'}
                </button>
                <button
                  onClick={() => setIsResetConfirmOpen(false)}
                  className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

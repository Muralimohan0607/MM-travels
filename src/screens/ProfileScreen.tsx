import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types/travel';
import {
  User,
  Mail,
  Phone,
  Gift,
  Wallet,
  Bookmark,
  Moon,
  Sun,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Download,
  WifiOff,
  Sparkles,
  RotateCcw,
  Compass,
  Sliders,
  AlertTriangle,
  Flame,
  CheckCircle2,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { PersonalizationProfile } from '../types/personalization';
import {
  getPersonalizationProfile,
  resetPersonalization,
  relearnPersonalization,
  setPersonalizationActive,
} from '../utils/personalizationEngine';
import { PersonalizationHubModal } from '../components/PersonalizationHubModal';

interface ProfileScreenProps {
  user: UserProfile | null;
  savedCount: number;
  onLogout: () => void;
  onNavigateToTrips: () => void;
  onNavigateToSaved: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
  onNavigateToAuthDashboard?: () => void;
  onDownloadAndroidProject?: () => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  savedCount,
  onLogout,
  onNavigateToTrips,
  onNavigateToSaved,
  onNavigateToLogin,
  onNavigateToRegister,
  onNavigateToAuthDashboard,
  onDownloadAndroidProject,
  onShowMessage,
}) => {
  const [offlineSync, setOfflineSync] = useState(true);
  const [isPersonalizationModalOpen, setIsPersonalizationModalOpen] = useState(false);
  const [personalProfile, setPersonalProfile] = useState<PersonalizationProfile | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const accountEmail = user?.email || 'muralimohans@gmail.com';

  const fetchProfile = async () => {
    try {
      const p = await getPersonalizationProfile(accountEmail);
      setPersonalProfile(p);
    } catch (err) {
      console.error('Failed to load personalization profile', err);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [accountEmail]);

  const handleResetPersonalization = async () => {
    setIsResetting(true);
    try {
      const p = await resetPersonalization(accountEmail);
      setPersonalProfile(p);
      setIsResetConfirmOpen(false);
      onShowMessage?.('Personalization reset to neutral defaults', 'success');
    } catch {
      onShowMessage?.('Failed to reset personalization', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  const handleRelearn = async () => {
    try {
      const p = await relearnPersonalization(accountEmail);
      setPersonalProfile(p);
      onShowMessage?.(`Personalization re-analyzed from ${p.tripsAnalyzedCount} saved trips`, 'success');
    } catch {
      onShowMessage?.('Failed to re-learn personalization', 'error');
    }
  };

  return (
    <div
      id="android-profile-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-12 select-none"
    >
      {/* Top Banner / Avatar Header */}
      <div className="p-5 bg-gradient-to-b from-slate-900 to-[#0b1120] border-b border-slate-800/80">
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <img
              src={user?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
              alt={user?.fullName || 'Traveler'}
              className="w-16 h-16 rounded-3xl object-cover border-2 border-cyan-400/50 shadow-md shadow-cyan-500/20"
              referrerPolicy="no-referrer"
            />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#0b1120] flex items-center justify-center">
              <ShieldCheck className="w-3 h-3 text-white" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white truncate">
                {user ? user.fullName : 'Guest Traveler'}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                {user ? (user.authProvider === 'google' ? 'Google' : user.authProvider === 'phone' ? 'Mobile' : 'Member') : 'Guest'}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {user ? user.email : 'Browsing without account'}
            </p>
            {user?.phone && (
              <p className="text-[11px] text-cyan-400 mt-0.5">
                {user.phone}
              </p>
            )}
          </div>
        </div>

        {!user ? (
          <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-indigo-950/70 border border-cyan-500/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-white">Join MG Travels Membership</p>
                <p className="text-[10px] text-cyan-300">Earn 1,000 MG Miles & unlock 24/7 AI Local Tour Guide</p>
              </div>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-black border border-amber-500/40">
                +1,000 Pts
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
              <button
                onClick={onNavigateToLogin || onLogout}
                className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 font-bold text-xs border border-slate-700 flex items-center justify-center space-x-1.5 cursor-pointer shadow-sm active:scale-95 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={onNavigateToRegister || onLogout}
                className="py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center space-x-1.5 cursor-pointer shadow-md shadow-cyan-500/20 active:scale-95 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 p-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] text-slate-300 font-medium">Logged in as <strong className="text-white">{user.fullName}</strong></span>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={onNavigateToLogin || onLogout}
                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-bold border border-slate-700 cursor-pointer transition"
              >
                Switch Account
              </button>
              <button
                onClick={onNavigateToRegister || onLogout}
                className="px-2.5 py-1 rounded-xl bg-cyan-950/60 hover:bg-cyan-900 text-cyan-300 text-[10px] font-bold border border-cyan-800/60 cursor-pointer transition"
              >
                Register
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MG Miles & Wallet Card */}
      <div className="px-5 py-3">
        <div className="p-4 rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-indigo-950/80 border border-cyan-500/30 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Gift className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-slate-200">MG Club Rewards</span>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-800/40">
              Tier 2 • Gold Member
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-800/60">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Club Miles</span>
              <p className="text-xl font-black text-amber-300">
                {user?.loyaltyPoints || 1250}
                <span className="text-xs font-normal text-slate-400"> pts</span>
              </p>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Wallet Cash</span>
              <p className="text-xl font-black text-emerald-400">
                ₹{(user?.walletBalance || 3500).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Menu Options */}
      <div className="px-5 space-y-2 py-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          Travel Management
        </h3>

        {/* Trips & Bookings */}
        <button
          onClick={onNavigateToTrips}
          className="w-full p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-bold text-white">My Trips & E-Tickets</h4>
              <p className="text-[10px] text-slate-400">Active passes and past completed travels</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Saved Destinations */}
        <button
          onClick={onNavigateToSaved}
          className="w-full p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-bold text-white">Bookmarked Places</h4>
              <p className="text-[10px] text-slate-400">{savedCount} saved destinations</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Export Android APK / Gradle Project */}
        {onDownloadAndroidProject && (
          <button
            onClick={onDownloadAndroidProject}
            className="w-full p-3.5 rounded-2xl bg-slate-900/80 border border-cyan-500/30 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-emerald-300">Download Android Project (ZIP)</h4>
                <p className="text-[10px] text-slate-400">Full Kotlin & Jetpack Compose Gradle project for Android Studio</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}
      </div>

      {/* AI Personalization & Travel DNA Card */}
      <div className="px-5 space-y-2 py-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            AI Personalization Engine
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              personalProfile?.isReset
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : personalProfile?.isPersonalizationActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {personalProfile?.isReset
              ? 'Reset / Neutral'
              : personalProfile?.isPersonalizationActive
              ? `Active (${personalProfile?.tripsAnalyzedCount || 0} Trips)`
              : 'Paused'}
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-gradient-to-r from-slate-900 via-[#0f172a] to-slate-900 border border-cyan-500/30 shadow-lg space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Adaptive Travel Profile</h4>
                <p className="text-[11px] text-slate-400">
                  {personalProfile?.isReset
                    ? 'Preferences cleared. Unbiased standard recommendations.'
                    : `Learned from ${personalProfile?.tripsAnalyzedCount || 0} saved trips & ${personalProfile?.totalPlacesAnalyzedCount || 0} attractions`}
                </p>
              </div>
            </div>

            <button
              id="profile-open-personalization-hub-btn"
              onClick={() => setIsPersonalizationModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition cursor-pointer shrink-0 shadow-sm"
            >
              Manage DNA
            </button>
          </div>

          {/* Quick Insights Pills */}
          {!personalProfile?.isReset && personalProfile && personalProfile.tripsAnalyzedCount > 0 && (
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-0.5">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Top Category</span>
                <p className="font-bold text-cyan-300 truncate">
                  {personalProfile.categoriesAffinity[0]?.category || 'Scenic Getaways'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-0.5">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Typical Daily Cost</span>
                <p className="font-bold text-emerald-300 truncate">
                  ~₹{personalProfile.budgetProfile.averageDailyBudget.toLocaleString()}/day ({personalProfile.budgetProfile.preferredTier})
                </p>
              </div>
            </div>
          )}

          {/* Reset Action Control */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            {!personalProfile?.isReset ? (
              !isResetConfirmOpen ? (
                <button
                  id="profile-reset-personalization-trigger-btn"
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Personalization</span>
                </button>
              ) : (
                <div className="flex items-center space-x-2 bg-rose-950/80 border border-rose-500/40 p-1.5 rounded-xl w-full justify-between">
                  <span className="text-[11px] text-rose-200">Confirm reset?</span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      id="profile-confirm-reset-personalization-btn"
                      onClick={handleResetPersonalization}
                      disabled={isResetting}
                      className="px-2 py-0.5 rounded bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-[10px] cursor-pointer disabled:opacity-50"
                    >
                      {isResetting ? 'Resetting...' : 'Yes, Reset'}
                    </button>
                    <button
                      onClick={() => setIsResetConfirmOpen(false)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )
            ) : (
              <button
                id="profile-relearn-personalization-btn"
                onClick={handleRelearn}
                className="text-cyan-400 hover:text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Re-analyze My Saved Trips</span>
              </button>
            )}

            <button
              onClick={() => setIsPersonalizationModalOpen(true)}
              className="text-slate-400 hover:text-slate-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer ml-auto"
            >
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Settings & System */}
      <div className="px-5 space-y-2 pt-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          App Settings
        </h3>

        {/* 1. Login Page Direct Action */}
        <button
          onClick={onNavigateToLogin || onLogout}
          className="w-full p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-cyan-500/50 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <LogIn className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-bold text-white">Login Page</h4>
              <p className="text-[10px] text-slate-400">Sign in using Phone OTP, Google One-Tap, or Email</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-500" />
        </button>

        {/* 2. Register Screen Direct Action */}
        <button
          onClick={onNavigateToRegister || onLogout}
          className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-teal-950/30 border border-cyan-500/30 hover:border-cyan-400/60 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="flex items-center space-x-1.5">
                <h4 className="text-xs font-bold text-white">Register Screen</h4>
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                  +1,000 Miles
                </span>
              </div>
              <p className="text-[10px] text-slate-400">Create new account with climate & trip preferences</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-cyan-400" />
        </button>

        {/* Auth & Registration Hub Button */}
        {onNavigateToAuthDashboard && (
          <button
            onClick={onNavigateToAuthDashboard}
            className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/60 to-slate-900 border border-cyan-500/40 flex items-center justify-between active:bg-slate-800 transition cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="flex items-center space-x-2">
                  <h4 className="text-xs font-bold text-white">Auth & Registration Dashboard</h4>
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                    Switch Account
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Manage credentials, demo personas, and member perks</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-cyan-400" />
          </button>
        )}

        {/* Offline Cache Sync */}
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Offline Travel Sync</h4>
              <p className="text-[10px] text-slate-400">Cache destination details & vouchers locally</p>
            </div>
          </div>

          <button
            onClick={() => setOfflineSync(!offlineSync)}
            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
              offlineSync ? 'bg-cyan-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform transform ${
                offlineSync ? 'translate-x-6' : 'translate-x-1'
              } top-1 absolute`}
            />
          </button>
        </div>

        {/* Logout / Sign In Button */}
        <button
          onClick={onLogout}
          className={`w-full p-3.5 rounded-2xl border flex items-center justify-center space-x-2 font-bold text-xs active:scale-98 transition cursor-pointer mt-4 ${
            user
              ? 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-400'
              : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-300'
          }`}
        >
          <LogOut className="w-4 h-4" />
          <span>{user ? 'Sign Out of Account' : 'Sign In / Register New Account'}</span>
        </button>
      </div>

      {/* Personalization Hub Modal */}
      <PersonalizationHubModal
        isOpen={isPersonalizationModalOpen}
        onClose={() => {
          setIsPersonalizationModalOpen(false);
          fetchProfile();
        }}
        userEmail={accountEmail}
        onProfileUpdated={(updated) => setPersonalProfile(updated)}
        onShowMessage={onShowMessage}
      />
    </div>
  );
};

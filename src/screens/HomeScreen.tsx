import React, { useState } from 'react';
import { Destination, UserProfile } from '../types/travel';
import {
  Search,
  Sparkles,
  MapPin,
  Star,
  Compass,
  Building2,
  Landmark,
  Route,
  Bookmark,
  ChevronRight,
  TrendingUp,
  CloudSun,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Navigation,
  Calculator,
  Luggage,
  WifiOff,
  HardDriveDownload,
  Share2,
  Camera,
  LogIn,
  UserPlus,
  User,
} from 'lucide-react';

interface HomeScreenProps {
  user: UserProfile | null;
  destinations: Destination[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectDestination: (dest: Destination) => void;
  onNavigateToTab: (tab: 'recommend' | 'hotels' | 'attractions' | 'trips' | 'profile') => void;
  onOpenRouteMap: (destinationName?: string) => void;
  onStartLiveTrip?: (destinationName?: string, destObj?: Destination | null) => void;
  onOpenOfflineTrip?: (destinationName?: string) => void;
  onOpenBudgetOptimizer?: (destinationName?: string) => void;
  onOpenPackingAssistant?: (destinationName?: string) => void;
  onOpenSharedTrip?: (destinationName?: string) => void;
  onOpenVisionAR?: (destinationName?: string) => void;
  onSearchPlace?: (query: string) => Promise<Destination | null>;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onOpenCopilot?: (initialQuery?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  destinations,
  savedIds,
  onToggleSave,
  onSelectDestination,
  onNavigateToTab,
  onOpenRouteMap,
  onStartLiveTrip,
  onOpenOfflineTrip,
  onOpenBudgetOptimizer,
  onOpenPackingAssistant,
  onOpenSharedTrip,
  onOpenVisionAR,
  onSearchPlace,
  onShowMessage,
  onOpenCopilot,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isSearching, setIsSearching] = useState(false);

  const categories = ['All', 'Hill Stations', 'Beaches', 'Heritage', 'Wildlife', 'Adventure'];

  const filteredDestinations = destinations.filter((d) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) {
      return selectedCategory === 'All' || d.type.toLowerCase() === selectedCategory.toLowerCase();
    }
    const matchesSearch =
      d.name.toLowerCase().includes(q) ||
      d.state.toLowerCase().includes(q) ||
      d.tagline.toLowerCase().includes(q) ||
      (d.places && d.places.some((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
    const matchesCategory =
      selectedCategory === 'All' || d.type.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  // Calculate live matching destination places & their states
  const matchingPlacesInfo = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2) return null;

    // Check if query matches a destination
    const matchedDest = destinations.find(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.state.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q)
    );

    // Also check if query matches specific places in any destination
    const placeMatches: { place: any; destination: Destination }[] = [];
    destinations.forEach((d) => {
      (d.places || []).forEach((p) => {
        if (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        ) {
          placeMatches.push({ place: p, destination: d });
        }
      });
    });

    return {
      matchedDest,
      placeMatches: placeMatches.slice(0, 4),
    };
  }, [searchQuery, destinations]);

  const handleExecuteSearch = async (queryToSearch: string) => {
    const clean = queryToSearch.trim();
    if (!clean) return;

    if (onSearchPlace) {
      setIsSearching(true);
      try {
        await onSearchPlace(clean);
      } catch (err) {
        onShowMessage?.(`Destination "${clean}" could not be found. Please check spelling.`, 'error');
      } finally {
        setIsSearching(false);
      }
    }
  };

  return (
    <div
      id="android-home-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-24 select-none"
    >
      {/* Android Status & Top App Bar Greeting */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => onNavigateToTab('profile')}
            className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-500 p-0.5 shadow-md shadow-cyan-500/20 cursor-pointer active:scale-95 transition"
            title="View Profile & Settings"
          >
            <img
              src={user?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
              alt="Avatar"
              className="w-full h-full rounded-[14px] object-cover"
              referrerPolicy="no-referrer"
            />
          </button>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {user ? 'Welcome back' : 'Guest Explorer'}
            </span>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight leading-none truncate max-w-[130px] sm:max-w-none">
              {user?.fullName || 'Traveler'}
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 sm:space-x-2">
          {/* Direct Sign In & Register Buttons */}
          {!user ? (
            <div className="flex items-center gap-1">
              <button
                id="home-header-login-btn"
                onClick={() => onNavigateToTab('login' as any)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-500/80 text-cyan-300 font-bold text-[11px] cursor-pointer transition shadow-sm active:scale-95 flex items-center gap-1"
                title="Sign in with Email, Phone, or Google"
              >
                <LogIn className="w-3 h-3" />
                <span>Sign In</span>
              </button>
              <button
                id="home-header-register-btn"
                onClick={() => onNavigateToTab('register' as any)}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black text-[11px] cursor-pointer transition shadow-md shadow-cyan-500/20 active:scale-95 flex items-center gap-1"
                title="Create Account (+1,000 MG Miles)"
              >
                <UserPlus className="w-3 h-3" />
                <span>Register</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <button
                id="home-header-login-switch-btn"
                onClick={() => onNavigateToTab('login' as any)}
                className="px-2 py-1 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-cyan-500/60 text-slate-300 hover:text-cyan-300 font-medium text-[10px] cursor-pointer transition shadow-sm"
                title="Switch Account or Re-authenticate"
              >
                Switch
              </button>
              <button
                id="home-header-register-new-btn"
                onClick={() => onNavigateToTab('register' as any)}
                className="px-2 py-1 rounded-lg bg-cyan-950/40 border border-cyan-800/60 hover:bg-cyan-900/50 text-cyan-300 font-bold text-[10px] cursor-pointer transition shadow-sm"
                title="Create Another Account"
              >
                Register
              </button>
            </div>
          )}

          {onOpenVisionAR && (
            <button
              id="home-top-ar-camera-btn"
              onClick={() => onOpenVisionAR('Coorg (Kodagu)')}
              className="p-2 rounded-2xl bg-gradient-to-tr from-violet-600/30 to-cyan-500/30 border border-cyan-500/40 text-cyan-300 hover:text-white shadow-md active:scale-95 transition cursor-pointer flex items-center space-x-1"
              title="Launch MG Vision AR Camera Mode"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
            </button>
          )}

          {/* Member Miles Chip */}
          <button
            onClick={() => onNavigateToTab('profile')}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center space-x-1.5 cursor-pointer shadow-sm active:scale-95 transition"
            title="View Rewards & Loyalty Miles"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-bold text-amber-300">
              {user?.loyaltyPoints || 1250}
            </span>
            <span className="text-[9px] text-slate-400 uppercase hidden sm:inline">Miles</span>
          </button>
        </div>
      </div>

      {/* Android M3 Real-Time Search Bar */}
      <div className="px-5 py-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExecuteSearch(searchQuery);
          }}
          className="relative rounded-2xl bg-slate-900 border border-slate-800 focus-within:border-cyan-500/80 focus-within:ring-2 focus-within:ring-cyan-500/20 transition-all flex items-center px-3.5 py-2.5 shadow-sm"
        >
          <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
          <input
            id="home-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any place (e.g. Ooty, Jaipur, Paris, Coorg...)"
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />

          {searchQuery && (
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded-md"
              >
                Clear
              </button>
              <button
                type="submit"
                className="text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 px-2.5 py-1 rounded-xl shadow-sm transition"
              >
                Search
              </button>
            </div>
          )}
        </form>

        {/* Real-Time Search Prompt Banner when user types */}
        {searchQuery.trim().length > 1 && (
          <div className="mt-2 p-2.5 rounded-2xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-indigo-950/60 border border-cyan-500/40 shadow-md">
            <button
              onClick={() => handleExecuteSearch(searchQuery)}
              className="w-full flex items-center justify-between text-left group cursor-pointer"
            >
              <div className="space-y-0.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-white">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Search <strong>"{searchQuery}"</strong> in Real-Time</span>
                </div>
                <p className="text-[10px] text-slate-300">
                  Shows place details, travel modes (bus/cab/train/flight), famous sights, hotels & real prices.
                </p>
              </div>
              <div className="w-7 h-7 rounded-xl bg-cyan-500 text-slate-950 flex items-center justify-center shrink-0 group-hover:scale-105 transition shadow-sm ml-2">
                <ArrowRight className="w-3.5 h-3.5 font-black" />
              </div>
            </button>
          </div>
        )}

        {/* Dynamic Places & State Intelligence Result Card */}
        {matchingPlacesInfo && (matchingPlacesInfo.matchedDest || matchingPlacesInfo.placeMatches.length > 0) && (
          <div className="mt-2.5 p-3 rounded-2xl bg-slate-900/95 border border-cyan-500/40 shadow-xl space-y-3 animate-in fade-in duration-200">
            {/* Header with State Identification */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block">
                    Territorial State Intelligence
                  </span>
                  <h4 className="text-xs font-black text-white">
                    {matchingPlacesInfo.matchedDest
                      ? `${matchingPlacesInfo.matchedDest.name} belongs to ${matchingPlacesInfo.matchedDest.state} State`
                      : `Found in ${matchingPlacesInfo.placeMatches[0]?.destination.state} State`}
                  </h4>
                </div>
              </div>
              {matchingPlacesInfo.matchedDest && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-extrabold shrink-0">
                  {matchingPlacesInfo.matchedDest.state}
                </span>
              )}
            </div>

            {/* If Destination Matched: List Famous Places & Which State They Belong To */}
            {matchingPlacesInfo.matchedDest && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-300">
                    Places in {matchingPlacesInfo.matchedDest.name} ({matchingPlacesInfo.matchedDest.places?.length || 0} Sights):
                  </span>
                  <button
                    onClick={() => onSelectDestination(matchingPlacesInfo.matchedDest!)}
                    className="text-cyan-400 font-bold hover:underline text-[10px]"
                  >
                    View Destination Details →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(matchingPlacesInfo.matchedDest.places || []).slice(0, 4).map((place) => (
                    <div
                      key={place.id}
                      onClick={() => onSelectDestination(matchingPlacesInfo.matchedDest!)}
                      className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-cyan-500/40 flex items-center justify-between cursor-pointer transition-all text-xs"
                    >
                      <div className="min-w-0 mr-2">
                        <p className="font-bold text-white truncate">{place.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-medium">
                            Belongs to: {matchingPlacesInfo.matchedDest!.state} State
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400 shrink-0">
                        {place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* If Individual Places Matched directly by search keyword */}
            {!matchingPlacesInfo.matchedDest && matchingPlacesInfo.placeMatches.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-300 block">
                  Matched Places & Their States:
                </span>
                <div className="space-y-1.5">
                  {matchingPlacesInfo.placeMatches.map(({ place, destination }, idx) => (
                    <div
                      key={idx}
                      onClick={() => onSelectDestination(destination)}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 flex items-center justify-between cursor-pointer transition-all"
                    >
                      <div>
                        <p className="font-bold text-xs text-white">{place.name}</p>
                        <p className="text-[10px] text-cyan-400 mt-0.5">
                          📍 Located in <strong>{destination.name}</strong> • Belongs to{' '}
                          <strong className="text-amber-400">{destination.state} State</strong>, {destination.country}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Loading State when querying AI / Gazetteer */}
      {isSearching && (
        <div className="px-5 py-2">
          <div className="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 flex items-center space-x-3">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
            <div>
              <p className="text-xs font-bold text-white">
                Fetching Real Place Intelligence for "{searchQuery}"...
              </p>
              <p className="text-[11px] text-slate-400">
                Retrieving multi-modal travel options, verified stays, famous attractions & live prices.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* AI Recommendation Banner Card */}
      <div className="px-5 py-2.5">
        <div
          onClick={() => onNavigateToTab('recommend')}
          className="p-4 rounded-3xl bg-gradient-to-br from-cyan-950/80 via-slate-900 to-indigo-950/70 border border-cyan-500/30 relative overflow-hidden shadow-lg cursor-pointer active:scale-98 transition group"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div className="space-y-1 max-w-[70%]">
              <div className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span>Vector AI Recommendation</span>
              </div>
              <h2 className="text-base font-bold text-white tracking-tight leading-snug">
                Find Your Ideal Trip Under Budget
              </h2>
              <p className="text-[11px] text-slate-300">
                12-factor cosine similarity matching your budget, season & interests.
              </p>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-500 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* AI Travel Copilot Assistant Banner & Quick Triggers */}
      <div className="px-5 py-2">
        <div
          id="home-ai-copilot-banner"
          className="p-3.5 rounded-3xl bg-gradient-to-r from-teal-950/80 via-slate-900 to-cyan-950/90 border border-teal-500/40 shadow-lg"
        >
          <div
            onClick={() => onOpenCopilot?.()}
            className="flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <Sparkles className="w-5 h-5 text-slate-950 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-black text-white tracking-tight">AI Travel Copilot</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    Live Assistant
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Contextual guide for destination, itinerary, weather & budget
                </p>
              </div>
            </div>
            <button
              id="home-open-copilot-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCopilot?.();
              }}
              className="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 text-xs font-bold border border-teal-500/40 transition shrink-0 cursor-pointer"
            >
              Ask AI →
            </button>
          </div>

          {/* Prompt Quick-Action Pills */}
          <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {[
              { label: 'What should I visit now?', query: 'What should I visit now?' },
              { label: "Change today's plan", query: "Change today's plan" },
              { label: 'Find nearby food', query: 'Find nearby food' },
              { label: 'Make it cheaper', query: 'Make it cheaper' },
              { label: '2 extra hours', query: 'I have 2 extra hours' },
              { label: 'It is raining', query: 'It is raining, what can I do?' },
              { label: 'Optimize route', query: 'Optimize my route' },
            ].map((p, idx) => (
              <button
                key={idx}
                onClick={() => onOpenCopilot?.(p.query)}
                className="px-2.5 py-1 rounded-full bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border border-slate-700/70 text-[10px] font-semibold whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AUTHENTICATION & REGISTRATION HUB BANNER */}
      <div className="px-5 py-1.5">
        <div
          id="home-auth-registration-banner"
          className="p-4 rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-indigo-950/80 border border-cyan-500/40 shadow-xl space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-400 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <UserPlus className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-xs font-black text-white tracking-tight uppercase">
                    {user ? 'Member Account & Perks' : 'Sign In or Register'}
                  </h3>
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-black border border-amber-500/40 animate-pulse">
                    +1,000 Miles
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {user
                    ? `Active Account: ${user.fullName} (${user.loyaltyPoints} Miles Credited)`
                    : 'Create your account to unlock instant 1,000 bonus miles, save trips & access AI Tour Guide'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
            <button
              id="home-banner-login-btn"
              onClick={() => onNavigateToTab('login' as any)}
              className="py-2.5 px-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-cyan-300 font-bold text-xs border border-slate-700 hover:border-cyan-500/60 transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-sm active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-400" />
              <span>{user ? 'Switch Account' : 'Login Page'}</span>
            </button>

            <button
              id="home-banner-register-btn"
              onClick={() => onNavigateToTab('register' as any)}
              className="py-2.5 px-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-black text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-md shadow-cyan-500/20 active:scale-95"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{user ? 'Register Another' : 'Register Screen'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Trip Mode GPS HUD Launch Card */}
      {onStartLiveTrip && (
        <div className="px-5 py-1.5">
          <div
            id="home-live-trip-card"
            onClick={() => onStartLiveTrip('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-teal-950/70 border border-emerald-500/30 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-lg group hover:border-emerald-500/50"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <Navigation className="w-5 h-5 fill-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">LIVE TRIP MODE</span>
                  <span className="flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Real GPS
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Route progress, live weather alerts, nearby sights & restaurants
                </p>
              </div>
            </div>
            <button
              id="home-start-live-trip-btn"
              onClick={(e) => {
                e.stopPropagation();
                onStartLiveTrip('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Launch</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* OFFLINE TRIP MODE Launch Card */}
      {onOpenOfflineTrip && (
        <div className="px-5 py-1.5">
          <div
            id="home-offline-trip-mode-card"
            onClick={() => onOpenOfflineTrip('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-sky-950/70 via-slate-900 to-cyan-950/70 border border-sky-500/40 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-lg group hover:border-sky-400"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <WifiOff className="w-5 h-5 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">OFFLINE TRIP MODE</span>
                  <span className="flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-300 text-[9px] font-bold border border-sky-500/30">
                    <HardDriveDownload className="w-2.5 h-2.5 text-sky-400" />
                    Zero Internet Needed
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Saved itinerary, real attractions, route summary & emergency contacts
                </p>
              </div>
            </div>
            <button
              id="home-start-offline-trip-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenOfflineTrip('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black shadow-md shadow-sky-500/20 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Open</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MG VISION AR Travel Mode Launch Card */}
      {onOpenVisionAR && (
        <div className="px-5 py-1.5">
          <div
            id="home-vision-ar-card"
            onClick={() => onOpenVisionAR('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-violet-950/80 via-slate-900 to-cyan-950/80 border border-violet-500/40 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-xl group hover:border-cyan-400"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-400 flex items-center justify-center text-white shadow-lg shrink-0">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">MG VISION AR MODE</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 text-[9px] font-bold border border-cyan-500/30 flex items-center space-x-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    <span>Camera Live</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Point camera at landmarks to identify real names, distance, direction, hours & AI guide
                </p>
              </div>
            </div>
            <button
              id="home-open-vision-ar-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenVisionAR('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/25 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Scan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* AI Budget Optimizer Launch Card */}
      {onOpenBudgetOptimizer && (
        <div className="px-5 py-1.5">
          <div
            id="home-budget-optimizer-card"
            onClick={() => onOpenBudgetOptimizer('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-indigo-950/70 border border-cyan-500/30 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-lg group hover:border-cyan-500/50"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-400 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <Calculator className="w-5 h-5 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">AI BUDGET OPTIMIZER</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 text-[9px] font-bold border border-cyan-500/30">
                    Save up to 45%
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Optimize hotel, transport, fuel, attractions, food & activities with verified rates
                </p>
              </div>
            </div>
            <button
              id="home-open-budget-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenBudgetOptimizer('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Optimize</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* AI Packing Assistant Launch Card */}
      {onOpenPackingAssistant && (
        <div className="px-5 py-1.5">
          <div
            id="home-packing-assistant-card"
            onClick={() => onOpenPackingAssistant('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-emerald-950/70 via-slate-900 to-teal-950/70 border border-emerald-500/30 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-lg group hover:border-emerald-500/50"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-300 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <Luggage className="w-5 h-5 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">AI PACKING ASSISTANT</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                    Climate Synced
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Checklist by duration, weather, activities & travel mode with weight estimator
                </p>
              </div>
            </div>
            <button
              id="home-open-packing-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPackingAssistant('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Smart Pack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* SECURE TRIP SHARING Launch Card */}
      {onOpenSharedTrip && (
        <div className="px-5 py-1.5">
          <div
            id="home-share-trip-card"
            onClick={() => onOpenSharedTrip('Coorg (Kodagu)')}
            className="p-3.5 rounded-3xl bg-gradient-to-r from-blue-950/70 via-slate-900 to-cyan-950/70 border border-blue-500/30 flex items-center justify-between cursor-pointer active:scale-98 transition shadow-lg group hover:border-blue-500/50"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-400 to-blue-500 flex items-center justify-center text-slate-950 shadow-md shrink-0">
                <Share2 className="w-5 h-5 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-black text-white tracking-tight">SECURE TRIP SHARING</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-blue-500/20 text-blue-300 text-[9px] font-bold border border-blue-500/30">
                    Share Link & PDF
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Share route, attractions, day schedule & PDF with companions securely
                </p>
              </div>
            </div>
            <button
              id="home-open-share-trip-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSharedTrip('Coorg (Kodagu)');
              }}
              className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20 transition shrink-0 cursor-pointer flex items-center space-x-1"
            >
              <span>Share Trip</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Quick Services Grid */}
      <div className="px-5 py-2">
        <div className="grid grid-cols-4 gap-2.5">
          <button
            id="quick-action-hotels"
            onClick={() => onNavigateToTab('hotels')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 active:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-1">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-slate-300">Hotels</span>
          </button>

          <button
            id="quick-action-attractions"
            onClick={() => onNavigateToTab('attractions')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 active:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-1">
              <Landmark className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-slate-300">Sights</span>
          </button>

          <button
            id="quick-action-routes"
            onClick={() => onOpenRouteMap('Coorg (Kodagu)')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 active:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mb-1">
              <Route className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-slate-300">Routes</span>
          </button>

          <button
            id="quick-action-trips"
            onClick={() => onNavigateToTab('trips')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 active:bg-slate-800 active:scale-95 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-1">
              <Bookmark className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-slate-300">My Trips</span>
          </button>
        </div>
      </div>

      {/* Category Horizontal Filter Pills */}
      <div className="px-5 py-2">
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-1">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Destinations Section Header */}
      <div className="px-5 pt-2 pb-1 flex items-center justify-between">
        <div className="flex items-center space-x-1.5">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Curated Destinations
          </h3>
        </div>
        <span className="text-xs text-slate-400 font-medium">
          {filteredDestinations.length} Places
        </span>
      </div>

      {/* Destination Cards List */}
      <div className="px-5 space-y-4 pt-2">
        {filteredDestinations.length === 0 ? (
          <div className="p-6 text-center rounded-3xl bg-slate-900/80 border border-cyan-500/30 space-y-3 shadow-lg">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">
                Explore "{searchQuery}" in Real-Time
              </h4>
              <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                Tap below to fetch real place details, multi-modal travel options (bus/cab/train/flight), famous places, verified hotels, and live prices for <strong>"{searchQuery}"</strong>.
              </p>
            </div>

            <button
              onClick={() => handleExecuteSearch(searchQuery)}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-md shadow-cyan-500/25 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-2 mx-auto"
            >
              <Sparkles className="w-4 h-4" />
              <span>Search "{searchQuery}" Now</span>
            </button>
          </div>
        ) : (
          filteredDestinations.map((dest) => {
            const isSaved = savedIds.includes(dest.id);
            const budgetTier = dest.estimatedBudgetPerDay?.budget || 800;
            return (
              <div
                key={dest.id}
                id={`destination-card-${dest.id}`}
                onClick={() => onSelectDestination(dest)}
                className="rounded-3xl bg-slate-900/90 border border-slate-800/90 overflow-hidden shadow-lg active:scale-[0.99] transition cursor-pointer group"
              >
                {/* Hero Photo Container */}
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src={dest.heroImage}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                      {dest.type}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(dest.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-md transition cursor-pointer ${
                        isSaved
                          ? 'bg-rose-500/90 text-white'
                          : 'bg-slate-900/70 text-slate-200 hover:text-white'
                      }`}
                      aria-label="Save"
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Bottom Title & Rating Over Image */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-1 text-slate-300 text-xs">
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>{dest.state}, India</span>
                      </div>
                      <h4 className="text-lg font-black text-white leading-tight">
                        {dest.name}
                      </h4>
                    </div>

                    <div className="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center space-x-1 shadow-md">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{dest.rating || 4.8}</span>
                    </div>
                  </div>
                </div>

                {/* Card Body with Real Pricing highlights */}
                <div className="p-3.5 flex items-center justify-between border-t border-slate-800/60 bg-slate-900/70">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                      Real Budget Starting
                    </p>
                    <p className="text-sm font-black text-emerald-400">
                      ₹{budgetTier.toLocaleString()}
                      <span className="text-[11px] font-normal text-slate-400"> /day</span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-400 font-medium capitalize flex items-center gap-1">
                      <CloudSun className="w-3.5 h-3.5 text-cyan-400" />
                      {dest.climate}
                    </span>
                    <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-500 group-hover:text-slate-950 transition">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

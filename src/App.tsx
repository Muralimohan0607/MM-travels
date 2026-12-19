import React, { useState, useEffect } from 'react';
import { Sparkles, Navigation } from 'lucide-react';
import { Destination, Hotel, BookingRecord, UserProfile, TripPlan } from './types/travel';
import { INITIAL_DESTINATIONS } from './data/travelDatabase';

// Android Components
import { AndroidStatusBar } from './components/android/AndroidStatusBar';
import { AndroidBottomNav, AndroidNavTab } from './components/android/AndroidBottomNav';
import { AndroidSystemNav, AndroidRecentsOverview } from './components/android/AndroidSystemNav';
import { AndroidNotificationShade } from './components/android/AndroidNotificationShade';
import { AndroidSnackbar, SnackbarMessage } from './components/android/AndroidSnackbar';
import { BookingConfirmSheet } from './components/android/BookingConfirmSheet';
import { RealTransitBookingModal } from './components/RealTransitBookingModal';
import { AITravelCopilot } from './components/AITravelCopilot';

// Native Android Screens
import { SplashScreen } from './screens/SplashScreen';
import { LoginScreen } from './screens/LoginScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { AuthDashboardScreen } from './screens/AuthDashboardScreen';
import { HomeScreen } from './screens/HomeScreen';
import { TripRecommendationScreen } from './screens/TripRecommendationScreen';
import { DestinationDetailsScreen } from './screens/DestinationDetailsScreen';
import { HotelsScreen } from './screens/HotelsScreen';
import { AttractionsScreen } from './screens/AttractionsScreen';
import { RouteMapScreen } from './screens/RouteMapScreen';
import { LiveTripScreen } from './screens/LiveTripScreen';
import { BudgetOptimizerScreen } from './screens/BudgetOptimizerScreen';
import { PackingAssistantScreen } from './screens/PackingAssistantScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { TripHistoryScreen } from './screens/TripHistoryScreen';
import { OfflineTripScreen } from './screens/OfflineTripScreen';
import { SharedTripScreen } from './screens/SharedTripScreen';
import { MGVisionARScreen } from './screens/MGVisionARScreen';
import { ShareTripModal } from './components/ShareTripModal';
import { SharedTripPackage } from './types/sharedTrip';
import { fetchSharedTrip } from './utils/tripShareService';
import { safeStorage } from './utils/safeStorage';
import { generateItinerary } from './utils/itineraryPlanner';
import { useOfflineTripMode } from './hooks/useOfflineTripMode';

export type ScreenState =
  | 'splash'
  | 'login'
  | 'register'
  | 'auth_dashboard'
  | 'home'
  | 'recommend'
  | 'destination_detail'
  | 'hotels'
  | 'attractions'
  | 'route_map'
  | 'live_trip'
  | 'offline_trip'
  | 'budget_optimizer'
  | 'packing_assistant'
  | 'profile'
  | 'trips'
  | 'shared_trip'
  | 'vision_ar';

export default function App() {
  // Current screen state: starts on 'login' so the Login & Register page appears FIRST before opening the app,
  // matching standard platforms (Uber, Airbnb, Instagram, etc.).
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('login');
  const [previousScreen, setPreviousScreen] = useState<ScreenState>('login');
  const [screenHistory, setScreenHistory] = useState<ScreenState[]>(['login']);
  const [isShadeOpen, setIsShadeOpen] = useState(false);
  const [isRecentsOpen, setIsRecentsOpen] = useState(false);

  // User session: unauthenticated by default until user logs in or registers
  const [user, setUser] = useState<UserProfile | null>(() => {
    const cached = safeStorage.getItem('mg_travels_user');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }
    return null;
  });

  // Sync user profile state with local storage
  useEffect(() => {
    if (user) {
      safeStorage.setItem('mg_travels_user', JSON.stringify(user));
    } else {
      safeStorage.removeItem('mg_travels_user');
    }
  }, [user]);

  // Destinations & saved
  const [destinations, setDestinations] = useState<Destination[]>(INITIAL_DESTINATIONS);
  const [savedDestinationIds, setSavedDestinationIds] = useState<string[]>(() => {
    const cached = safeStorage.getItem('mg_saved_destinations');
    return cached ? JSON.parse(cached) : ['coorg', 'munnar', 'kerala-backwaters'];
  });

  // Selected destination for detail view
  const [selectedDestination, setSelectedDestination] = useState<Destination>(INITIAL_DESTINATIONS[0]);

  // Route map target destination & optimization tab
  const [routeDestination, setRouteDestination] = useState<string>('Coorg (Kodagu)');
  const [routeInitialTab, setRouteInitialTab] = useState<'transit' | 'optimizer'>('transit');
  const [routePreselectedAttractions, setRoutePreselectedAttractions] = useState<any[]>([]);

  // Live Trip Mode state
  const [liveTripDestination, setLiveTripDestination] = useState<string>('Coorg (Kodagu)');
  const [liveTripDestinationObj, setLiveTripDestinationObj] = useState<Destination | null>(INITIAL_DESTINATIONS[0]);
  const [isLiveTripActive, setIsLiveTripActive] = useState<boolean>(false);

  // AI Budget Optimizer state
  const [budgetOptimizerDestination, setBudgetOptimizerDestination] = useState<Destination | string>(INITIAL_DESTINATIONS[0]);

  // AI Packing Assistant state
  const [packingAssistantDestination, setPackingAssistantDestination] = useState<Destination | string>(INITIAL_DESTINATIONS[0]);

  // Bookings list
  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    const cached = safeStorage.getItem('mg_bookings');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }
    return [
      {
        id: 'bk-101',
        bookingRef: 'MGT-89421',
        username: 'muralimohans@gmail.com',
        type: 'hotel',
        title: 'Evolve Back Plantation Villa',
        destination: 'Coorg (Kodagu)',
        dates: 'Oct 14 - Oct 18, 2026',
        guests: 2,
        amountPaid: 56000,
        status: 'Confirmed',
        createdAt: '2026-08-20T10:15:00.000Z',
        details: 'Heritage Pool Villa with breakfast included and complimentary spice estate walk.',
      },
      {
        id: 'bk-102',
        bookingRef: 'MGT-94512',
        username: 'muralimohans@gmail.com',
        type: 'package',
        title: 'Vembanad Lake Houseboat Overnight',
        destination: 'Alleppey (Backwaters)',
        dates: 'Nov 02 - Nov 04, 2026',
        guests: 2,
        amountPaid: 17000,
        status: 'Voucher Issued',
        createdAt: '2026-08-22T14:30:00.000Z',
        details: 'Deluxe A/C 1-Bedroom Kettuvallam with all meals prepared onboard.',
      },
    ];
  });

  // Booking Sheet config
  const [bookingSheetConfig, setBookingSheetConfig] = useState<{
    item: Destination | Hotel;
    type: 'destination' | 'hotel';
  } | null>(null);

  // Real Booking Modal config (Direct connect to IRCTC, ConfirmTkt, Google Flights, RedBus, Booking.com)
  const [realBookingModalConfig, setRealBookingModalConfig] = useState<{
    isOpen: boolean;
    mode: 'train' | 'flight' | 'bus' | 'cab' | 'hotel';
    origin?: string;
    destination: string;
    cost?: number;
    hotelItem?: Hotel | null;
  } | null>(null);

  // Android Snackbar message
  const [snackbarMessage, setSnackbarMessage] = useState<SnackbarMessage | null>(null);

  // AI Travel Copilot state
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [copilotInitialQuery, setCopilotInitialQuery] = useState<string | undefined>(undefined);

  // Offline Trip Mode Engine
  const offlineTripEngine = useOfflineTripMode();

  // Secure Trip Sharing State
  const [sharedTripData, setSharedTripData] = useState<SharedTripPackage | null>(null);
  const [shareModalConfig, setShareModalConfig] = useState<{ trip: TripPlan; destination: Destination } | null>(null);

  // Idle detection for floating AI Copilot FAB subtle breath animation
  const [isAppIdle, setIsAppIdle] = useState<boolean>(true);

  useEffect(() => {
    let idleTimer: NodeJS.Timeout | number;

    const resetIdleTimer = () => {
      setIsAppIdle(false);
      clearTimeout(idleTimer);
      // Resume subtle breathing when idle for 2.8s of inactivity
      idleTimer = setTimeout(() => {
        setIsAppIdle(true);
      }, 2800);
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, resetIdleTimer, { passive: true });
    });

    idleTimer = setTimeout(() => {
      setIsAppIdle(true);
    }, 1500);

    return () => {
      clearTimeout(idleTimer);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, resetIdleTimer);
      });
    };
  }, []);

  // Check URL parameters for shareTripId on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareTripId = params.get('shareTripId');
    if (shareTripId) {
      fetchSharedTrip(shareTripId).then((trip) => {
        if (trip) {
          setSharedTripData(trip);
          setCurrentScreen('shared_trip');
          showSnackbar(`Loaded shared itinerary: ${trip.destination.name}!`, 'success');
        } else {
          showSnackbar('Shared trip link is invalid or expired', 'error');
        }
      });
    }
  }, []);

  const handleOpenOfflineTrip = (destName?: string, destObj?: Destination | null) => {
    if (destName) {
      const found = offlineTripEngine.offlineTrips.find(
        (t) =>
          t.destinationName.toLowerCase() === destName.toLowerCase() ||
          t.destinationId.toLowerCase() === destName.toLowerCase()
      );
      if (found) {
        offlineTripEngine.setActiveTrip(found);
      }
    }
    navigateTo('offline_trip');
  };

  const openCopilot = (query?: string) => {
    setCopilotInitialQuery(query);
    setIsCopilotOpen(true);
  };

  // Sync to safeStorage
  useEffect(() => {
    if (user) {
      safeStorage.setItem('mg_travels_user', JSON.stringify(user));
    }
  }, [user]);

  useEffect(() => {
    safeStorage.setItem('mg_saved_destinations', JSON.stringify(savedDestinationIds));
  }, [savedDestinationIds]);

  useEffect(() => {
    safeStorage.setItem('mg_bookings', JSON.stringify(bookings));
  }, [bookings]);

  // Fetch backend destinations on launch
  useEffect(() => {
    fetch('/api/destinations')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.destinations && data.destinations.length > 0) {
          setDestinations(data.destinations);
        }
      })
      .catch(() => {});
  }, []);

  const showSnackbar = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setSnackbarMessage({
      id: String(Date.now()),
      text,
      type,
    });
    setTimeout(() => {
      setSnackbarMessage(null);
    }, 3500);
  };

  const navigateTo = (screen: ScreenState) => {
    // Gatekeeper: Require authentication before entering internal application screens
    if (!user && screen !== 'login' && screen !== 'register' && screen !== 'splash' && screen !== 'auth_dashboard') {
      showSnackbar('Please sign in or create an account to open the app', 'info');
      if (currentScreen !== 'login' && currentScreen !== 'register') {
        setCurrentScreen('login');
      }
      return;
    }
    if (screen !== currentScreen) {
      setPreviousScreen(currentScreen);
      setCurrentScreen(screen);
      setScreenHistory((prev) => [...prev, screen]);
    }
  };

  const handleAndroidBack = () => {
    if (isShadeOpen) {
      setIsShadeOpen(false);
      return;
    }
    if (isRecentsOpen) {
      setIsRecentsOpen(false);
      return;
    }
    if (bookingSheetConfig) {
      setBookingSheetConfig(null);
      return;
    }
    if (realBookingModalConfig) {
      setRealBookingModalConfig(null);
      return;
    }
    // Prevent unauthenticated back from escaping login/register
    if (!user) {
      if (currentScreen === 'register') {
        setCurrentScreen('login');
      } else {
        showSnackbar('Please sign in or create an account to open the app', 'info');
      }
      return;
    }
    if (screenHistory.length > 1) {
      const nextHistory = [...screenHistory];
      nextHistory.pop();
      const prev = nextHistory[nextHistory.length - 1];
      setScreenHistory(nextHistory);
      setCurrentScreen(prev);
    } else if (currentScreen !== 'home') {
      setCurrentScreen('home');
    } else {
      showSnackbar('Press Home or explore another destination', 'info');
    }
  };

  const handleAndroidHome = () => {
    setIsShadeOpen(false);
    setIsRecentsOpen(false);
    setBookingSheetConfig(null);
    setRealBookingModalConfig(null);
    if (!user) {
      showSnackbar('Please sign in or create an account to open the app', 'info');
      if (currentScreen !== 'login' && currentScreen !== 'register') {
        setCurrentScreen('login');
      }
      return;
    }
    if (currentScreen !== 'home') {
      navigateTo('home');
    }
  };

  const handleToggleSave = (destId: string) => {
    if (savedDestinationIds.includes(destId)) {
      setSavedDestinationIds((prev) => prev.filter((id) => id !== destId));
      showSnackbar('Removed from bookmarks', 'info');
    } else {
      setSavedDestinationIds((prev) => [...prev, destId]);
      showSnackbar('Saved to your bookmarks ❤️', 'success');
    }
  };

  const handleSelectDestination = (dest: Destination) => {
    setSelectedDestination(dest);
    navigateTo('destination_detail');
  };

  const handleOpenRouteMap = (
    destName?: string,
    modeTab: 'transit' | 'optimizer' = 'transit',
    preselected: any[] = []
  ) => {
    if (destName) {
      setRouteDestination(destName);
    }
    setRouteInitialTab(modeTab);
    setRoutePreselectedAttractions(preselected);
    navigateTo('route_map');
  };

  const handleStartLiveTrip = (destName?: string, destObj?: Destination | null) => {
    const targetName = destName || selectedDestination.name || 'Coorg (Kodagu)';
    setLiveTripDestination(targetName);
    if (destObj) {
      setLiveTripDestinationObj(destObj);
    } else {
      const found = destinations.find(
        (d) => d.name.toLowerCase() === targetName.toLowerCase() || d.id.toLowerCase() === targetName.toLowerCase()
      );
      setLiveTripDestinationObj(found || selectedDestination || null);
    }
    setIsLiveTripActive(true);
    navigateTo('live_trip');
  };

  const handleOpenBudgetOptimizer = (dest?: Destination | string) => {
    if (dest) {
      setBudgetOptimizerDestination(dest);
    } else if (selectedDestination) {
      setBudgetOptimizerDestination(selectedDestination);
    }
    navigateTo('budget_optimizer');
  };

  const handleOpenPackingAssistant = (dest?: Destination | string) => {
    if (dest) {
      setPackingAssistantDestination(dest);
    } else if (selectedDestination) {
      setPackingAssistantDestination(selectedDestination);
    }
    navigateTo('packing_assistant');
  };

  const handleBookDestination = (dest: Destination, travelMode?: 'flight' | 'train' | 'car' | 'bus') => {
    if (travelMode === 'train') {
      handleBookTransit('Train', 'Bengaluru', dest.name, 450);
      return;
    }
    if (travelMode === 'flight') {
      handleBookTransit('Flight', 'Bengaluru', dest.name, 2800);
      return;
    }
    setBookingSheetConfig({ item: dest, type: 'destination' });
  };

  const handleBookHotel = (hotel: Hotel) => {
    setRealBookingModalConfig({
      isOpen: true,
      mode: 'hotel',
      origin: 'Bengaluru',
      destination: hotel.destinationName || selectedDestination?.name || 'Destination',
      cost: hotel.pricePerNight,
      hotelItem: hotel,
    });
  };

  const handleBookTransit = (mode: string, orig: string, dest: string, cost: number) => {
    const raw = (mode || '').toLowerCase();
    const normMode: 'train' | 'flight' | 'bus' | 'cab' =
      raw.includes('train')
        ? 'train'
        : raw.includes('flight') || raw.includes('air')
        ? 'flight'
        : raw.includes('bus')
        ? 'bus'
        : 'cab';

    setRealBookingModalConfig({
      isOpen: true,
      mode: normMode,
      origin: orig || 'Bengaluru',
      destination: dest || selectedDestination?.name || 'Destination',
      cost,
    });
  };

  const handleSearchPlace = async (query: string): Promise<Destination | null> => {
    const cleanQuery = query.trim();
    if (!cleanQuery) return null;

    try {
      const res = await fetch('/api/search-place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: cleanQuery }),
      });
      const data = await res.json();
      if (data.success && data.destination) {
        setDestinations((prev) => {
          const exists = prev.some((d) => d.id === data.destination.id);
          return exists ? prev : [data.destination, ...prev];
        });
        setSelectedDestination(data.destination);
        navigateTo('destination_detail');
        showSnackbar(`Found: ${data.destination.name} • ${data.destination.state || data.destination.country}`, 'success');
        return data.destination;
      } else {
        const errorMsg = data.error || `Destination "${cleanQuery}" could not be found. Please check the spelling or try another location.`;
        showSnackbar(errorMsg, 'error');
        return null;
      }
    } catch (err) {
      // Dynamic client-side geocoding fallback if backend connection interrupted
      try {
        const { geocodeDestination, buildDestinationFromGeocodedPlace } = await import('./utils/geocodingService');
        const geocoded = await geocodeDestination(cleanQuery);
        if (geocoded) {
          const dynamicDest = buildDestinationFromGeocodedPlace(geocoded);
          setDestinations((prev) => {
            const exists = prev.some((d) => d.id === dynamicDest.id);
            return exists ? prev : [dynamicDest, ...prev];
          });
          setSelectedDestination(dynamicDest);
          navigateTo('destination_detail');
          showSnackbar(`Found: ${dynamicDest.name} • ${dynamicDest.state || dynamicDest.country}`, 'success');
          return dynamicDest;
        } else {
          showSnackbar(`Destination "${cleanQuery}" could not be found. Please check the spelling or try another location.`, 'error');
          return null;
        }
      } catch (clientErr) {
        showSnackbar(`Destination "${cleanQuery}" could not be found. Please check the spelling.`, 'error');
        return null;
      }
    }
  };

  const handleBookingSuccess = (newBooking: BookingRecord) => {
    setBookings((prev) => [newBooking, ...prev]);
    setBookingSheetConfig(null);
    showSnackbar(`Booking confirmed! Pass #${newBooking.bookingRef} issued.`, 'success');
    navigateTo('trips');
  };

  const handleDownloadAndroidProject = () => {
    const link = document.createElement('a');
    link.href = '/api/download-android-project';
    link.download = 'mg-travels-android-native.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSnackbar('Android Studio project downloaded (ZIP). Open in Android Studio to build APK!', 'success');
  };

  // Check if current screen should display the Android Bottom Navigation bar
  const showBottomNav =
    user !== null &&
    (currentScreen === 'home' ||
      currentScreen === 'recommend' ||
      currentScreen === 'hotels' ||
      currentScreen === 'attractions' ||
      currentScreen === 'trips' ||
      currentScreen === 'profile');

  // Map current screen to bottom nav tab
  const getNavTab = (): AndroidNavTab => {
    if (currentScreen === 'recommend') return 'recommend';
    if (currentScreen === 'hotels') return 'hotels';
    if (currentScreen === 'attractions') return 'attractions';
    if (currentScreen === 'trips') return 'trips';
    if (currentScreen === 'profile') return 'profile';
    return 'home';
  };

  return (
    <div className="w-full h-full min-h-screen bg-[#060913] flex flex-col items-center justify-center sm:py-3 p-0 select-none">
      {/* Desktop Quick Nav Bar - Reflects Authentication State */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-md px-3.5 py-1.5 mb-2 rounded-2xl bg-slate-900/90 border border-slate-800/90 backdrop-blur-md text-xs shadow-lg">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-cyan-500 to-teal-400 flex items-center justify-center font-black text-slate-950 text-[10px] shadow-sm">
            MG
          </div>
          <span className="font-bold text-white tracking-tight text-[11px]">MG Travels</span>
          <a
            href="/api/download-project"
            download="mg-travels-complete-project.zip"
            className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
            title="Download Complete Project Source Code as ZIP"
          >
            <span>📦 ZIP</span>
          </a>
          {!user && (
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/50 font-medium">
              🔒 Sign In
            </span>
          )}
        </div>

        <div className="flex items-center space-x-1">
          {!user ? (
            <>
              <button
                id="desktop-quick-login-btn"
                onClick={() => setCurrentScreen('login')}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  currentScreen === 'login'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-sm'
                    : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <span>Login</span>
              </button>
              <button
                id="desktop-quick-register-btn"
                onClick={() => setCurrentScreen('register')}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  currentScreen === 'register'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-sm'
                    : 'bg-teal-950/60 text-teal-300 border border-teal-800/60 hover:bg-teal-900/60'
                }`}
              >
                <span>Register</span>
                <span className="text-[8px] bg-amber-500 text-slate-950 font-black px-1 rounded-full">+1K</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigateTo('home')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  currentScreen === 'home'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => navigateTo('trips')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  currentScreen === 'trips'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Trips
              </button>
              <button
                onClick={() => navigateTo('profile')}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  currentScreen === 'profile'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {user.avatarUrl && (
                  <img src={user.avatarUrl} alt="" className="w-3.5 h-3.5 rounded-full object-cover" />
                )}
                <span>{user.fullName.split(' ')[0]}</span>
              </button>
              <button
                onClick={() => {
                  setUser(null);
                  safeStorage.removeItem('mg_travels_user');
                  showSnackbar('Signed out of MG Travels', 'info');
                  setCurrentScreen('login');
                }}
                className="px-2 py-0.5 rounded-lg text-[10px] font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition cursor-pointer"
                title="Sign Out"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>

      {/* Native Android Viewport Container (Edge-to-Edge Responsive Android Frame) */}
      <div
        id="native-android-container"
        className="w-full max-w-md h-screen max-h-[100dvh] sm:max-h-[890px] sm:rounded-[44px] sm:border-[8px] sm:border-slate-800/90 sm:shadow-[0_0_50px_rgba(0,0,0,0.8)] bg-[#0b1120] text-slate-100 flex flex-col overflow-hidden relative shadow-2xl"
      >
        {/* Android Status Bar with Pull-down Trigger */}
        <AndroidStatusBar
          dark={true}
          isOffline={offlineTripEngine.isEffectiveOffline}
          onOpenShade={() => setIsShadeOpen((prev) => !prev)}
          onOpenOfflineHub={() => navigateTo('offline_trip')}
        />

        {/* Screen Router */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {/* 1. Splash Screen */}
          {currentScreen === 'splash' && (
            <SplashScreen
              isLoggedIn={!!user}
              onComplete={() => navigateTo(user ? 'home' : 'login')}
              onLoginRequest={() => navigateTo('login')}
            />
          )}

          {/* 2. Login Screen with Smooth Transitions & Animations */}
          {currentScreen === 'login' && (
            <LoginScreen
              onLoginSuccess={(loggedUser) => {
                setUser(loggedUser);
                showSnackbar(`Welcome back, ${loggedUser.fullName}! Entering MG Travels...`, 'success');
                navigateTo('home');
              }}
              onNavigateToRegister={() => navigateTo('register')}
              onSkipToHome={() => {
                const guestUser: UserProfile = {
                  id: `usr-guest-${Date.now()}`,
                  username: 'guest@mgtravels.ai',
                  fullName: 'Guest Explorer',
                  email: 'guest@mgtravels.ai',
                  phone: '',
                  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
                  authProvider: 'local',
                  loyaltyPoints: 500,
                  walletBalance: 1000,
                  preferredClimate: ['cool', 'moderate'],
                  preferredTripTypes: ['Hill Stations', 'Heritage'],
                  budgetRange: [15000, 50000],
                  savedDestinationIds: ['coorg', 'munnar'],
                  totalTripsCompleted: 0,
                };
                setUser(guestUser);
                showSnackbar('Welcome, Guest Explorer! Entering MG Travels...', 'success');
                navigateTo('home');
              }}
              onError={(err) => showSnackbar(err, 'error')}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 3. Register Screen with Interactive Preferences & Welcome Bonus */}
          {currentScreen === 'register' && (
            <RegisterScreen
              onRegisterSuccess={(newUser) => {
                setUser(newUser);
                showSnackbar(`Welcome to MG Travels, ${newUser.fullName}! ${newUser.loyaltyPoints} MG Miles credited!`, 'success');
                navigateTo('home');
              }}
              onNavigateToLogin={() => navigateTo('login')}
              onSkipToHome={() => {
                const guestUser: UserProfile = {
                  id: `usr-guest-${Date.now()}`,
                  username: 'guest@mgtravels.ai',
                  fullName: 'Guest Explorer',
                  email: 'guest@mgtravels.ai',
                  phone: '',
                  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
                  authProvider: 'local',
                  loyaltyPoints: 500,
                  walletBalance: 1000,
                  preferredClimate: ['cool', 'moderate'],
                  preferredTripTypes: ['Hill Stations', 'Heritage'],
                  budgetRange: [15000, 50000],
                  savedDestinationIds: ['coorg', 'munnar'],
                  totalTripsCompleted: 0,
                };
                setUser(guestUser);
                showSnackbar('Welcome, Guest Explorer! Entering MG Travels...', 'success');
                navigateTo('home');
              }}
              onError={(err) => showSnackbar(err, 'error')}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 3b. Dedicated Fast Pass & Auth Dashboard */}
          {currentScreen === 'auth_dashboard' && (
            <AuthDashboardScreen
              initialMode="fastpass"
              onAuthSuccess={(targetUser) => {
                setUser(targetUser);
                showSnackbar(`Account switched to ${targetUser.fullName}!`, 'success');
                navigateTo('home');
              }}
              onSkipToHome={() => navigateTo('home')}
              onError={(err) => showSnackbar(err, 'error')}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 4. Home Dashboard Screen */}
          {currentScreen === 'home' && (
            <HomeScreen
              user={user}
              destinations={destinations}
              savedIds={savedDestinationIds}
              onToggleSave={handleToggleSave}
              onSelectDestination={handleSelectDestination}
              onNavigateToTab={(tab) => navigateTo(tab)}
              onOpenRouteMap={handleOpenRouteMap}
              onStartLiveTrip={handleStartLiveTrip}
              onOpenOfflineTrip={(name) => handleOpenOfflineTrip(name)}
              onOpenBudgetOptimizer={handleOpenBudgetOptimizer}
              onOpenPackingAssistant={handleOpenPackingAssistant}
              onOpenVisionAR={() => navigateTo('vision_ar')}
              onOpenSharedTrip={(name) => {
                const targetDest =
                  destinations.find((d) => d.name.toLowerCase().includes((name || '').toLowerCase())) ||
                  selectedDestination ||
                  destinations[0];
                const plan = generateItinerary({
                  destination: targetDest,
                  days: targetDest.idealDays || 4,
                  tripTier: 'standard',
                  travelersCount: 2,
                  travelerType: 'couple',
                  interests: ['Sightseeing', 'Nature', 'Local Food'],
                });
                setShareModalConfig({
                  trip: plan,
                  destination: targetDest,
                });
              }}
              onSearchPlace={handleSearchPlace}
              onShowMessage={showSnackbar}
              onOpenCopilot={openCopilot}
            />
          )}

          {/* 5. Trip Recommendation Screen */}
          {currentScreen === 'recommend' && (
            <TripRecommendationScreen
              destinations={destinations}
              userEmail={user?.email || user?.username || 'muralimohans@gmail.com'}
              onSelectDestination={handleSelectDestination}
              onBookDestination={handleBookDestination}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 6. Destination Details Screen */}
          {currentScreen === 'destination_detail' && (
            <DestinationDetailsScreen
              destination={selectedDestination}
              isFavorite={savedDestinationIds.includes(selectedDestination.id)}
              onToggleFavorite={() => handleToggleSave(selectedDestination.id)}
              onBack={() => navigateTo(previousScreen || 'home')}
              onBookNow={handleBookDestination}
              onBookHotel={handleBookHotel}
              onBookTransit={handleBookTransit}
              onPlanRoute={(name) => handleOpenRouteMap(name, 'transit')}
              onOptimizeRoute={(name, atts) => handleOpenRouteMap(name, 'optimizer', atts || [])}
              onStartLiveTrip={handleStartLiveTrip}
              onSaveForOffline={async (dest) => {
                try {
                  showSnackbar(`Saving ${dest.name} for offline trip access...`, 'info');
                  await offlineTripEngine.saveTrip(dest);
                  showSnackbar(`${dest.name} saved! Accessible 100% offline without internet.`, 'success');
                  navigateTo('offline_trip');
                } catch (err) {
                  showSnackbar('Failed to cache trip for offline use', 'error');
                }
              }}
              onOpenBudgetOptimizer={handleOpenBudgetOptimizer}
              onOpenPackingAssistant={handleOpenPackingAssistant}
              onShowMessage={showSnackbar}
              onOpenCopilot={openCopilot}
              userEmail={user?.email || user?.username || 'muralimohans@gmail.com'}
            />
          )}

          {/* 7. Hotels Screen */}
          {currentScreen === 'hotels' && (
            <HotelsScreen
              initialDestinationId="all"
              onBookHotel={handleBookHotel}
            />
          )}

          {/* 8. Attractions Screen */}
          {currentScreen === 'attractions' && (
            <AttractionsScreen
              onPlanRouteToAttraction={(name) => handleOpenRouteMap(name, 'optimizer')}
              onAddToTrip={(attraction) => {
                showSnackbar(`Added "${attraction.name}" to trip itinerary`, 'success');
              }}
              onOpenVisionAR={() => navigateTo('vision_ar')}
            />
          )}

          {/* 9. Maps/Route Screen */}
          {currentScreen === 'route_map' && (
            <RouteMapScreen
              initialDestination={routeDestination}
              destinationObject={selectedDestination}
              initialTab={routeInitialTab}
              preselectedAttractions={routePreselectedAttractions}
              onBack={() => navigateTo(previousScreen || 'home')}
              onStartLiveTrip={handleStartLiveTrip}
              onOpenBudgetOptimizer={(name) => handleOpenBudgetOptimizer(name)}
              onShowMessage={showSnackbar}
              onBookTransit={(mode, orig, dest, cost) => {
                const newBooking: BookingRecord = {
                  id: `bk-transit-${Date.now()}`,
                  bookingRef: `MGT-T${Date.now().toString().slice(-4)}`,
                  username: user?.username || 'traveler',
                  type: 'transit',
                  title: `${mode.toUpperCase()} Transit: ${orig} to ${dest}`,
                  destination: dest,
                  dates: 'Oct 24, 2026',
                  guests: 1,
                  amountPaid: cost,
                  status: 'Confirmed',
                  createdAt: new Date().toISOString(),
                  details: `Confirmed express transit booking with instant digital boarding pass.`,
                };
                setBookings((prev) => [newBooking, ...prev]);
                showSnackbar(`${mode.toUpperCase()} pass issued! Saved in My Trips.`, 'success');
                navigateTo('trips');
              }}
            />
          )}

          {/* 10. LIVE TRIP MODE (Active GPS Navigation Dashboard) */}
          {currentScreen === 'live_trip' && (
            <LiveTripScreen
              destinationName={liveTripDestination}
              destinationObject={liveTripDestinationObj}
              onBack={() => navigateTo(previousScreen || 'home')}
              onEndTrip={() => {
                setIsLiveTripActive(false);
                showSnackbar('Live trip ended! Your travel summary was recorded.', 'success');
                navigateTo('trips');
              }}
              onShowMessage={showSnackbar}
              onOpenRouteMap={() => handleOpenRouteMap(liveTripDestination, 'optimizer')}
            />
          )}

          {/* 11. Profile Screen */}
          {currentScreen === 'profile' && (
            <ProfileScreen
              user={user}
              savedCount={savedDestinationIds.length}
              onLogout={() => {
                setUser(null);
                safeStorage.removeItem('mg_travels_user');
                showSnackbar('Logged out successfully', 'info');
                navigateTo('login');
              }}
              onNavigateToTrips={() => navigateTo('trips')}
              onNavigateToSaved={() => {
                showSnackbar(`Viewing ${savedDestinationIds.length} saved destinations`, 'info');
                navigateTo('home');
              }}
              onNavigateToLogin={() => navigateTo('login')}
              onNavigateToRegister={() => navigateTo('register')}
              onNavigateToAuthDashboard={() => navigateTo('auth_dashboard')}
              onDownloadAndroidProject={handleDownloadAndroidProject}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 12. Trip History Screen */}
          {currentScreen === 'trips' && (
            <TripHistoryScreen
              bookings={bookings}
              userEmail={user?.email || user?.username || 'muralimohans@gmail.com'}
              onNavigateToExplore={() => navigateTo('home')}
              onStartLiveTrip={handleStartLiveTrip}
              onReopenTrip={(trip) => {
                const targetDest =
                  destinations.find(
                    (d) =>
                      d.id === trip.destination.id ||
                      d.name.toLowerCase().includes(trip.destination.name.toLowerCase())
                  ) || {
                    id: trip.destination.id,
                    name: trip.destination.name,
                    state: trip.destination.state,
                    country: trip.destination.country,
                    heroImage: trip.destination.heroImage,
                    coordinates: trip.destination.coordinates,
                    type: trip.destination.type,
                    rating: trip.destination.rating,
                    description: trip.destination.description,
                    idealDays: trip.dates.totalDays,
                    gallery: [trip.destination.heroImage],
                    highlights: trip.interests || ['Sightseeing', 'Culture'],
                    bestTimeToVisit: trip.dates.season || 'Year Round',
                    priceLevel: trip.budget.tier === 'luxury' ? '$$$' : '$$',
                    quickFacts: {
                      idealDuration: `${trip.dates.totalDays} Days`,
                      airport: 'Nearest Airport',
                      railway: 'Central Junction',
                      language: 'English & Regional',
                    },
                  };
                setSelectedDestination(targetDest);
                showSnackbar(`Reopened saved trip: ${trip.title}`, 'success');
                navigateTo('destination_detail');
              }}
              onShareBooking={(booking) => {
                const targetDest =
                  destinations.find((d) =>
                    d.name.toLowerCase().includes(booking.destination.toLowerCase())
                  ) ||
                  selectedDestination ||
                  destinations[0];
                const plan = generateItinerary({
                  destination: targetDest,
                  days: targetDest.idealDays || 4,
                  tripTier: 'standard',
                  travelersCount: booking.guests || 2,
                  travelerType: 'couple',
                  interests: ['Sightseeing', 'Nature', 'Local Food'],
                });
                setShareModalConfig({
                  trip: plan,
                  destination: targetDest,
                });
              }}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 13. AI Budget Optimizer Screen */}
          {currentScreen === 'budget_optimizer' && (
            <BudgetOptimizerScreen
              initialDestination={budgetOptimizerDestination}
              onBack={() => navigateTo(previousScreen || 'home')}
              onNavigateTo={(screen) => navigateTo(screen as ScreenState)}
              onApplyPlanToTrip={(plan) => {
                showSnackbar(`Saved ${plan.destination} optimized budget (₹${plan.totalCost.toLocaleString()}) to My Trips!`, 'success');
                const newBooking: BookingRecord = {
                  id: `bk-budget-${Date.now()}`,
                  bookingRef: `MGT-B${Date.now().toString().slice(-4)}`,
                  username: user?.username || 'traveler',
                  type: 'package',
                  title: `Optimized Trip: ${plan.destination}`,
                  destination: plan.destination,
                  dates: 'Custom Selected Dates',
                  guests: 2,
                  amountPaid: plan.totalCost,
                  status: 'Confirmed',
                  createdAt: new Date().toISOString(),
                  details: `AI Budget-Optimized itinerary saving ₹${plan.savings.toLocaleString()} across hotel, transit, fuel, attractions & meals.`,
                };
                setBookings((prev) => [newBooking, ...prev]);
                navigateTo('trips');
              }}
            />
          )}

          {/* 14. AI Packing Assistant Screen */}
          {currentScreen === 'packing_assistant' && (
            <PackingAssistantScreen
              initialDestination={packingAssistantDestination}
              onBack={() => navigateTo(previousScreen || 'home')}
              onNavigateTo={(screen) => navigateTo(screen as ScreenState)}
              onShowMessage={showSnackbar}
              onSaveChecklistToTrip={(dest, packed, total) => {
                showSnackbar(`Saved packing checklist (${packed}/${total} packed) to My Trips!`, 'success');
                const newBooking: BookingRecord = {
                  id: `bk-pack-${Date.now()}`,
                  bookingRef: `MGT-P${Date.now().toString().slice(-4)}`,
                  username: user?.username || 'traveler',
                  type: 'package',
                  title: `Packing Checklist: ${dest}`,
                  destination: dest,
                  dates: 'Trip Preparation',
                  guests: 1,
                  amountPaid: 0,
                  status: 'Confirmed',
                  createdAt: new Date().toISOString(),
                  details: `AI-generated destination packing checklist: ${packed} of ${total} items packed with climate-synced rain & gear protection.`,
                };
                setBookings((prev) => [newBooking, ...prev]);
                navigateTo('trips');
              }}
            />
          )}

          {/* 15. OFFLINE TRIP MODE Screen */}
          {currentScreen === 'offline_trip' && (
            <OfflineTripScreen
              destinations={destinations}
              activeTrip={offlineTripEngine.activeTrip}
              offlineTrips={offlineTripEngine.offlineTrips}
              isEffectiveOffline={offlineTripEngine.isEffectiveOffline}
              isSimulatedOffline={offlineTripEngine.isSimulatedOffline}
              isOnline={offlineTripEngine.isOnline}
              isSaving={offlineTripEngine.isSaving}
              saveProgress={offlineTripEngine.saveProgress}
              onToggleSimulatedOffline={offlineTripEngine.toggleSimulatedOffline}
              onSelectTrip={offlineTripEngine.setActiveTrip}
              onSaveDestinationForOffline={async (dest, plan) => {
                await offlineTripEngine.saveTrip(dest, plan);
                showSnackbar(`Cached ${dest.name} offline package with authentic sights, route & PDF!`, 'success');
              }}
              onDeleteOfflineTrip={async (id) => {
                await offlineTripEngine.removeTrip(id);
                showSnackbar('Offline trip removed from local cache', 'info');
              }}
              onBack={() => navigateTo(previousScreen || 'home')}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 16. SECURE SHARED TRIP SCREEN */}
          {currentScreen === 'shared_trip' && sharedTripData && (
            <SharedTripScreen
              sharedTrip={sharedTripData}
              onBack={() => navigateTo(previousScreen || 'home')}
              onSaveToMyTrips={(tripPkg) => {
                const newBooking: BookingRecord = {
                  id: `bk-shared-${Date.now()}`,
                  bookingRef: `MGT-S${Date.now().toString().slice(-4)}`,
                  username: user?.email || 'traveler',
                  type: 'package',
                  title: `Shared Trip: ${tripPkg.destination.name}`,
                  destination: tripPkg.destination.name,
                  dates: `${tripPkg.dates.startDate} – ${tripPkg.dates.endDate}`,
                  guests: tripPkg.travelers.count,
                  amountPaid: tripPkg.budget.total,
                  status: 'Confirmed',
                  createdAt: new Date().toISOString(),
                  details: `Shared ${tripPkg.dates.totalDays}-day travel itinerary with ${tripPkg.attractions.length} attractions, route navigation and printable PDF.`,
                };
                setBookings((prev) => [newBooking, ...prev]);
                showSnackbar(`Saved ${tripPkg.destination.name} to My Trips!`, 'success');
                navigateTo('trips');
              }}
              onStartLiveTrip={handleStartLiveTrip}
              onShowMessage={showSnackbar}
            />
          )}

          {/* 17. MG VISION AR TRAVEL MODE SCREEN */}
          {currentScreen === 'vision_ar' && (
            <MGVisionARScreen
              initialDestination={selectedDestination?.name || 'Coorg (Kodagu)'}
              onBack={() => navigateTo(previousScreen || 'home')}
              onNavigateTo3DMap={(dest) => handleOpenRouteMap(dest, 'transit')}
              onShowMessage={showSnackbar}
            />
          )}
        </main>

        {/* Persistent Floating Live Trip Mini-HUD Banner (When navigating around app while trip is in progress) */}
        {isLiveTripActive && currentScreen !== 'live_trip' && currentScreen !== 'login' && currentScreen !== 'register' && currentScreen !== 'splash' && (
          <div className="absolute bottom-20 left-3 right-3 z-30 animate-in slide-in-from-bottom-2 duration-200">
            <div
              onClick={() => navigateTo('live_trip')}
              className="p-2.5 px-3 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border border-emerald-500/50 shadow-2xl flex items-center justify-between cursor-pointer hover:border-emerald-400 active:scale-98 transition backdrop-blur-md"
            >
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/40">
                  <Navigation className="w-3.5 h-3.5 fill-current animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-black text-white">Live Trip in Progress</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                  <p className="text-[10px] text-emerald-300 truncate">
                    Navigating to {liveTripDestination} • Tap to view HUD
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-emerald-400 text-slate-950 text-[10px] font-black shrink-0 shadow-md">
                Resume HUD →
              </span>
            </div>
          </div>
        )}

        {/* Android Material 3 Bottom Navigation Bar */}
        {showBottomNav && (
          <AndroidBottomNav
            currentTab={getNavTab()}
            onSelectTab={(tab) => navigateTo(tab)}
            bookingCount={bookings.filter((b) => b.status !== 'Completed').length}
          />
        )}

        {/* Android Native System Navigation Bar (3-Button / Gesture with Back, Home & Recents) */}
        <AndroidSystemNav
          dark={true}
          onBack={handleAndroidBack}
          onHome={handleAndroidHome}
          onToggleRecents={() => setIsRecentsOpen((prev) => !prev)}
          canGoBack={screenHistory.length > 1 || currentScreen !== 'home'}
        />

        {/* Android Notification & Quick Settings Shade */}
        <AndroidNotificationShade
          isOpen={isShadeOpen}
          onClose={() => setIsShadeOpen(false)}
          onNavigateTo={(screen) => navigateTo(screen as ScreenState)}
          isOffline={offlineTripEngine.isEffectiveOffline}
          onToggleOffline={offlineTripEngine.toggleSimulatedOffline}
        />

        {/* Android Recents / Multitasking Overview */}
        <AndroidRecentsOverview
          isOpen={isRecentsOpen}
          onClose={() => setIsRecentsOpen(false)}
          onSelectScreen={(screen) => navigateTo(screen as ScreenState)}
          currentScreen={currentScreen}
        />

        {/* Floating Android Snackbar */}
        <AndroidSnackbar
          message={snackbarMessage}
          onDismiss={() => setSnackbarMessage(null)}
        />

        {/* Floating AI Travel Copilot FAB with subtle breath animation when idle */}
        {currentScreen !== 'splash' && currentScreen !== 'login' && currentScreen !== 'register' && currentScreen !== 'auth_dashboard' && (
          <button
            id="floating-ai-copilot-fab"
            onClick={() => openCopilot()}
            className={`absolute bottom-20 right-4 z-40 px-3.5 py-2.5 rounded-full bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-600 text-slate-950 font-black text-xs shadow-xl shadow-cyan-500/30 flex items-center space-x-2 border border-cyan-300/50 hover:scale-105 active:scale-95 transition-all cursor-pointer group ${
              isAppIdle ? 'animate-copilot-breathe animate-breath' : ''
            }`}
            title="Open AI Travel Copilot"
            aria-label="Open AI Travel Copilot"
            data-idle={isAppIdle ? 'true' : 'false'}
          >
            <Sparkles className="w-4 h-4 text-slate-950 animate-pulse" />
            <span className="tracking-tight">AI Copilot</span>
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
          </button>
        )}

        {/* AI Travel Copilot Drawer Modal */}
        <AITravelCopilot
          isOpen={isCopilotOpen}
          onClose={() => setIsCopilotOpen(false)}
          activeDestination={selectedDestination}
          allDestinations={destinations}
          onSelectDestination={(dest) => setSelectedDestination(dest)}
          onOpenRouteMap={(destName, modeTab) => {
            handleOpenRouteMap(destName, modeTab || 'optimizer');
          }}
          onStartLiveTrip={handleStartLiveTrip}
          onOpenBudgetOptimizer={(destName) => handleOpenBudgetOptimizer(destName)}
          onOpenPackingAssistant={(destName) => handleOpenPackingAssistant(destName)}
          onNavigateToTab={(tab) => navigateTo(tab)}
          onShowMessage={(msg, type) => showSnackbar(msg, type || 'info')}
          initialQuery={copilotInitialQuery}
        />

        {/* Booking Confirmation Sheet */}
        {bookingSheetConfig && (
          <BookingConfirmSheet
            item={bookingSheetConfig.item}
            type={bookingSheetConfig.type}
            onClose={() => setBookingSheetConfig(null)}
            onSuccess={handleBookingSuccess}
          />
        )}

        {/* Real Transit & Railway / Flight / Bus / Hotel Booking Modal */}
        {realBookingModalConfig && realBookingModalConfig.isOpen && (
          <RealTransitBookingModal
            isOpen={realBookingModalConfig.isOpen}
            onClose={() => setRealBookingModalConfig(null)}
            mode={realBookingModalConfig.mode}
            origin={realBookingModalConfig.origin}
            destination={realBookingModalConfig.destination}
            cost={realBookingModalConfig.cost}
            hotelItem={realBookingModalConfig.hotelItem}
            onConfirmPass={handleBookingSuccess}
            onShowMessage={showSnackbar}
            userEmail={user?.email || 'muralimohans@gmail.com'}
          />
        )}

        {/* Global Share Trip Modal */}
        {shareModalConfig && (
          <ShareTripModal
            isOpen={Boolean(shareModalConfig)}
            onClose={() => setShareModalConfig(null)}
            trip={shareModalConfig.trip}
            destination={shareModalConfig.destination}
            onShowMessage={showSnackbar}
          />
        )}
      </div>
    </div>
  );
}

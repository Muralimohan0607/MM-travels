import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wifi,
  Battery,
  Signal,
  Compass,
  MapPin,
  Heart,
  Luggage,
  MessageSquare,
  User,
  Sparkles,
  Hotel as HotelIcon,
  Navigation,
  Activity,
  Code,
  CheckCircle2,
  Download,
  ArrowLeft,
  Calendar,
  DollarSign,
  CloudSun,
  Camera,
  Layers,
  Send,
  Search,
  Eye,
  EyeOff,
  ChevronRight,
  Shield,
  Star,
  Settings,
  Flame,
  Award,
  LogOut,
  Sliders,
  Plane,
  Clock,
  Compass as CompassIcon,
  Sun,
  Droplets,
  Wind,
  CloudRain,
  ExternalLink,
  Copy,
  Check,
  X,
  RotateCcw,
  History,
  Square,
  Circle,
  Volume2,
  VolumeX,
  Share2,
  Package,
  Train,
  Bus,
  ShieldAlert,
  Radio,
  Video,
  Music,
  FileDown,
} from 'lucide-react';
import type { Destination, UserProfile, Place, HolidayPackage, Hotel, Attraction } from '../types/travel';
import { INITIAL_DESTINATIONS, HOTELS_DATABASE, ATTRACTIONS_DATABASE, PACKAGES_DATABASE } from '../data/travelDatabase';
import { ANDROID_SOURCE_FILES } from '../data/androidSourceCode';
import { resolveDestination, getDestinationHotels, getDestinationAttractions } from '../utils/destinationResolver';
import { AndroidCuratedPackageCard } from './android/AndroidCuratedPackageCard';
import { AndroidCustomPlacesBuilder } from './android/AndroidCustomPlacesBuilder';
import { AndroidDestinationSuggestions } from './android/AndroidDestinationSuggestions';
import { FamousPlacesPDFModal } from './FamousPlacesPDFModal';
import { PDFGeneratorModal } from './PDFGeneratorModal';
import { RouteMapScreen } from '../screens/RouteMapScreen';
import { getVerifiedRealPhoto, generatePlaceSuggestions } from '../utils/realPlacesService';
import { AndroidPackagesView,
  AndroidTransitView,
  AndroidExperiencesView,
  AndroidPackingView,
  AndroidSOSView,
  AndroidReelsView,
} from './android/AndroidWebFeaturesViews';
import { MGVisionARScreen } from '../screens/MGVisionARScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';

export type AndroidScreenId =
  | 'splash'
  | 'login'
  | 'register'
  | 'home'
  | 'ai_recommendations'
  | 'destination_details'
  | 'trip_planner'
  | 'budget_planner'
  | 'weather'
  | 'hotels'
  | 'attractions'
  | 'route_map'
  | 'ai_assistant'
  | 'saved_trips'
  | 'profile'
  | 'packages'
  | 'transit'
  | 'experiences'
  | 'packing'
  | 'sos'
  | 'reels'
  | 'vision_ar';

interface AndroidMobileFrameProps {
  destinations: Destination[];
  user: UserProfile | null;
  activeDestination: Destination | null;
  onSelectDestination: (dest: Destination) => void;
  onPlanTrip: (dest: Destination) => void;
  onOpenAssistant: () => void;
  onOpenRecommender: () => void;
  onOpenExportToMobile?: () => void;
}

export const AndroidMobileFrame: React.FC<AndroidMobileFrameProps> = ({
  destinations,
  user,
  activeDestination,
  onSelectDestination,
  onPlanTrip,
  onOpenAssistant,
  onOpenRecommender,
  onOpenExportToMobile,
}) => {
  // Navigation & View Mode
  const [currentScreen, setCurrentScreen] = useState<AndroidScreenId>('home');
  const [screenHistory, setScreenHistory] = useState<AndroidScreenId[]>([]);
  const [forwardHistory, setForwardHistory] = useState<AndroidScreenId[]>([]);
  const [navBarType, setNavBarType] = useState<'buttons' | 'gesture'>('buttons');
  const [isRecentAppsOpen, setIsRecentAppsOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'interactive' | 'poster' | 'code'>('interactive');

  // Multi-level Navigation Stack Management
  const navigateTo = (screen: AndroidScreenId) => {
    if (isRecentAppsOpen) setIsRecentAppsOpen(false);
    if (screen === currentScreen) return;
    setScreenHistory((prev) => [...prev, currentScreen]);
    setForwardHistory([]);
    setCurrentScreen(screen);
  };

  const goBack = () => {
    if (isRecentAppsOpen) {
      setIsRecentAppsOpen(false);
      return;
    }
    if (screenHistory.length > 0) {
      const prev = screenHistory[screenHistory.length - 1];
      setScreenHistory((hist) => hist.slice(0, -1));
      setForwardHistory((fwd) => [currentScreen, ...fwd]);
      setCurrentScreen(prev);
    } else if (currentScreen !== 'home') {
      setForwardHistory((fwd) => [currentScreen, ...fwd]);
      setCurrentScreen('home');
    }
  };

  const goForward = () => {
    if (forwardHistory.length > 0) {
      const next = forwardHistory[0];
      setForwardHistory((fwd) => fwd.slice(1));
      setScreenHistory((hist) => [...hist, currentScreen]);
      setCurrentScreen(next);
    }
  };

  const goToHome = () => {
    if (isRecentAppsOpen) setIsRecentAppsOpen(false);
    if (currentScreen === 'home') return;
    setScreenHistory((prev) => [...prev, currentScreen]);
    setForwardHistory([]);
    setCurrentScreen('home');
  };
  const [selectedCodeIndex, setSelectedCodeIndex] = useState<number>(0);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [showNetworkLogs, setShowNetworkLogs] = useState<boolean>(false);
  const [showFamousPlacesPdf, setShowFamousPlacesPdf] = useState<boolean>(false);
  const [showSchedulePdfModal, setShowSchedulePdfModal] = useState<boolean>(false);

  // Screen-specific state
  const [loginEmail, setLoginEmail] = useState('mokshag@gmail.com');
  const [loginPassword, setLoginPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register form state
  const [regName, setRegName] = useState('Muralimohans');
  const [regEmail, setRegEmail] = useState('mokshag@gmail.com');
  const [regPhone, setRegPhone] = useState('+91 98765 43210');
  const [regPassword, setRegPassword] = useState('••••••••');

  // Destinations & Active Selected Destination Management
  const baseDestinations: Destination[] =
    destinations && destinations.length > 0 ? destinations : INITIAL_DESTINATIONS;
  const [extraDestinations, setExtraDestinations] = useState<Destination[]>([]);
  const allDestinations: Destination[] = [...extraDestinations, ...baseDestinations];

  const [selectedDestinationItem, setSelectedDestinationItem] = useState<Destination>(() => {
    if (activeDestination) return activeDestination;
    const coorg = baseDestinations.find((d) => d.id === 'coorg');
    return coorg || baseDestinations[0] || INITIAL_DESTINATIONS[0];
  });

  const selectAndOpenDestination = (
    dest: Destination,
    targetScreen: AndroidScreenId = 'destination_details'
  ) => {
    setSelectedDestinationItem(dest);
    onSelectDestination(dest);
    navigateTo(targetScreen);
  };

  // Search & Filters in Home / Recommendations
  const [homeSearch, setHomeSearch] = useState('');
  const [selectedCategoryChip, setSelectedCategoryChip] = useState<string>('All');
  const [selectedClimateFilter, setSelectedClimateFilter] = useState('Cool');
  const [selectedTripTypeFilter, setSelectedTripTypeFilter] = useState('All');
  const [selectedDayTab, setSelectedDayTab] = useState<'Day 1' | 'Day 2' | 'Day 3' | 'Day 4'>('Day 1');
  const [attractionFilter, setAttractionFilter] = useState<'All' | 'Nature' | 'Adventure' | 'Culture'>('All');
  const [hotelFilter, setHotelFilter] = useState<'all' | 'luxury' | 'budget'>('all');
  const [savedTab, setSavedTab] = useState<'destinations' | 'trips'>('destinations');

  // App Features and Tools registry for full search matching
  const APP_FEATURES: Array<{
    id: AndroidScreenId;
    name: string;
    description: string;
    icon: any;
    color: string;
    keywords: string[];
    actionName: string;
  }> = [
    {
      id: 'ai_recommendations',
      name: 'AI Recommendations',
      description: 'Personalized smart picks & match scores',
      icon: Sparkles,
      color: 'from-cyan-500 to-blue-500',
      keywords: ['recs', 'recommendation', 'recommendations', 'ai', 'suggest', 'smart', 'picks', 'match', 'places'],
      actionName: 'View Recs',
    },
    {
      id: 'trip_planner',
      name: 'AI Trip Planner',
      description: 'Day-by-day customized itinerary with routes & timing',
      icon: Luggage,
      color: 'from-blue-600 to-indigo-600',
      keywords: ['planner', 'plan', 'plans', 'trip', 'trips', 'itinerary', 'schedule', 'days', 'tour', 'timeline'],
      actionName: 'Open Planner',
    },
    {
      id: 'budget_planner',
      name: 'Budget Optimizer',
      description: 'Calculate trip expenses, currency converter & splits',
      icon: DollarSign,
      color: 'from-emerald-500 to-teal-600',
      keywords: ['budget', 'cost', 'costs', 'price', 'pricing', 'expense', 'expenses', 'money', 'cheap', 'luxury', 'inr', 'calc', 'calculator'],
      actionName: 'Open Budget',
    },
    {
      id: 'weather',
      name: 'Live Weather & Radar',
      description: 'Current temp, rainfall probability & climate packing list',
      icon: CloudSun,
      color: 'from-purple-500 to-pink-500',
      keywords: ['weather', 'climate', 'temp', 'temperature', 'rain', 'radar', 'monsoon', 'winter', 'summer', 'season', 'pack', 'packing', 'forecast'],
      actionName: 'View Weather',
    },
    {
      id: 'hotels',
      name: 'Hotels & Stays',
      description: 'Verified resorts, boutique stays, homestays & luxury villas',
      icon: HotelIcon,
      color: 'from-amber-500 to-orange-600',
      keywords: ['hotel', 'hotels', 'stay', 'stays', 'resort', 'resorts', 'room', 'rooms', 'homestay', 'homestays', 'villa', 'villas', 'lodge', 'lodging', 'booking'],
      actionName: 'Explore Stays',
    },
    {
      id: 'attractions',
      name: 'Attractions & Sights',
      description: 'Waterfalls, viewpoints, heritage temples, wildlife & lakes',
      icon: Camera,
      color: 'from-rose-500 to-red-600',
      keywords: ['attraction', 'attractions', 'places', 'place', 'spots', 'spot', 'sightseeing', 'sights', 'waterfall', 'falls', 'lake', 'temple', 'monastery', 'viewpoint', 'trek', 'trekking', 'nature', 'culture', 'heritage', 'wildlife', 'beach'],
      actionName: 'View Sights',
    },
    {
      id: 'route_map',
      name: 'Route & Navigation',
      description: 'Turn-by-turn road trip route, drive times & scenic stops',
      icon: Navigation,
      color: 'from-lime-500 to-emerald-600',
      keywords: ['route', 'map', 'navigation', 'directions', 'drive', 'driving', 'distance', 'gps', 'stops', 'waypoint', 'turn', 'travel'],
      actionName: 'Open Map',
    },
    {
      id: 'ai_assistant',
      name: 'AI Travel Assistant',
      description: '24/7 intelligent travel companion for quick queries',
      icon: MessageSquare,
      color: 'from-cyan-400 to-teal-500',
      keywords: ['assistant', 'ai', 'chat', 'ask', 'bot', 'guide', 'help', 'tips', 'advisor', 'agent'],
      actionName: 'Chat with AI',
    },
    {
      id: 'packages',
      name: 'Holiday Packages',
      description: 'Curated all-inclusive vacations with resort & private cab',
      icon: Package,
      color: 'from-blue-600 to-cyan-500',
      keywords: ['package', 'packages', 'deal', 'deals', 'holiday', 'all-inclusive', 'tour', 'curated'],
      actionName: 'View Packages',
    },
    {
      id: 'transit',
      name: 'Flights & Transit',
      description: 'Vande Bharat Express, air routes, Volvo buses & private cabs',
      icon: Plane,
      color: 'from-emerald-600 to-teal-500',
      keywords: ['transit', 'flight', 'flights', 'train', 'trains', 'bus', 'buses', 'cab', 'cabs', 'vande bharat', 'rail'],
      actionName: 'Check Transit',
    },
    {
      id: 'experiences',
      name: 'Curated Experiences',
      description: 'Scuba diving, plantation walks, sunset sailing & treks',
      icon: Camera,
      color: 'from-amber-500 to-rose-600',
      keywords: ['experience', 'experiences', 'adventure', 'activity', 'activities', 'scuba', 'trek', 'water sports'],
      actionName: 'Book Activity',
    },
    {
      id: 'packing',
      name: 'Smart Packing',
      description: 'Climate-tailored packing checklist with real-time tracker',
      icon: Luggage,
      color: 'from-purple-500 to-indigo-600',
      keywords: ['pack', 'packing', 'luggage', 'checklist', 'bag', 'clothes', 'items'],
      actionName: 'Open Packing',
    },
    {
      id: 'sos',
      name: 'Travel SOS & Safety',
      description: '1-tap emergency dialer, SOS siren & hospital locator',
      icon: ShieldAlert,
      color: 'from-rose-600 to-red-700',
      keywords: ['sos', 'emergency', 'help', 'police', 'ambulance', 'hospital', 'safe', 'safety', 'siren'],
      actionName: 'Open SOS',
    },
    {
      id: 'reels',
      name: 'Creator Reels Studio',
      description: 'Viral Instagram spots, golden hour guide & trending audio',
      icon: Video,
      color: 'from-pink-500 to-purple-600',
      keywords: ['reels', 'instagram', 'tiktok', 'photo', 'camera', 'creator', 'shots', 'angles', 'spots'],
      actionName: 'Open Reels',
    },
    {
      id: 'vision_ar',
      name: 'MG Vision AR Mode',
      description: 'Camera-based landmark recognition, distance, bearing & AI guide',
      icon: Camera,
      color: 'from-cyan-500 to-indigo-600',
      keywords: ['ar', 'vision', 'camera', 'landmark', 'monument', 'scan', 'recognize', 'direction', 'compass'],
      actionName: 'Launch AR',
    },
  ];

  // Live Normalized Search Calculations
  const normalizedSearch = homeSearch.trim().toLowerCase();
  const isSearching = normalizedSearch.length > 0;

  // Matched features if search query is present
  const matchedFeatures = isSearching
    ? APP_FEATURES.filter(
        (f) =>
          f.name.toLowerCase().includes(normalizedSearch) ||
          f.description.toLowerCase().includes(normalizedSearch) ||
          f.keywords.some((k) => normalizedSearch.includes(k) || k.includes(normalizedSearch))
      )
    : [];

  // Matched destinations with high-precision word-boundary scoring to prioritize exact matches (e.g. Goa before Munnar)
  const matchedDestinations = isSearching
    ? allDestinations
        .map((d) => {
          let score = 0;
          const dName = d.name.toLowerCase();
          const dState = d.state.toLowerCase();
          const dCountry = d.country.toLowerCase();

          if (dName === normalizedSearch) score += 300;
          else if (dName.startsWith(normalizedSearch)) score += 180;
          else if (new RegExp(`\\b${normalizedSearch}`, 'i').test(dName)) score += 140;
          else if (dName.includes(normalizedSearch)) score += 70;

          if (dState === normalizedSearch) score += 110;
          else if (dState.includes(normalizedSearch)) score += 40;

          if (dCountry.includes(normalizedSearch)) score += 20;
          if (d.type?.toLowerCase().includes(normalizedSearch)) score += 30;

          const matchingPlaces = (d.places || []).filter((p) =>
            p.name.toLowerCase().includes(normalizedSearch) ||
            p.category.toLowerCase().includes(normalizedSearch)
          );
          score += matchingPlaces.length * 20;

          // Whole word match in description (avoids random substrings)
          if (new RegExp(`\\b${normalizedSearch}\\b`, 'i').test(d.description || '')) {
            score += 15;
          }

          return { destination: d, score };
        })
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((item) => item.destination)
    : allDestinations;

  // Matched specific places to visit / attractions across all destinations
  const matchedPlaces: Array<{ place: Place; destination: Destination }> = isSearching
    ? allDestinations.flatMap((dest) =>
        (dest.places || [])
          .filter((p) => {
            const placeMatches =
              p.name.toLowerCase().includes(normalizedSearch) ||
              p.category.toLowerCase().includes(normalizedSearch) ||
              p.description.toLowerCase().includes(normalizedSearch) ||
              p.highlight?.toLowerCase().includes(normalizedSearch);
            const destMatches =
              dest.state.toLowerCase().includes(normalizedSearch) ||
              dest.name.toLowerCase().includes(normalizedSearch);
            return placeMatches || destMatches;
          })
          .map((p) => ({ place: p, destination: dest }))
      )
    : [];

  // =========================================================================
  // DUAL-FORMAT RECOMMENDATION & CUSTOM PLACES STATE (User Request)
  // Format 1: 'package' (curated, verified, all-inclusive)
  // Format 2: 'custom' (add & remove places of that destination)
  // =========================================================================
  const [destinationMode, setDestinationMode] = useState<'package' | 'custom'>('package');

  // Custom places state for each destination (persists additions & removals)
  const [customDestinationPlaces, setCustomDestinationPlaces] = useState<
    Record<string, { includedIds: string[]; customAddedPlaces: Place[] }>
  >({});

  // Helper to get active included IDs for selected destination
  const getDestinationIncludedIds = (dest: Destination): string[] => {
    if (customDestinationPlaces[dest.id]) {
      return customDestinationPlaces[dest.id].includedIds;
    }
    return (dest.places || []).map((p) => p.id);
  };

  // Helper to get active custom added places for selected destination
  const getDestinationCustomAddedPlaces = (dest: Destination): Place[] => {
    if (customDestinationPlaces[dest.id]) {
      return customDestinationPlaces[dest.id].customAddedPlaces;
    }
    return [];
  };

  const handleTogglePlace = (destId: string, placeId: string) => {
    setCustomDestinationPlaces((prev) => {
      const current = prev[destId] || {
        includedIds: (selectedDestinationItem.places || []).map((p) => p.id),
        customAddedPlaces: [],
      };
      const isIncluded = current.includedIds.includes(placeId);
      const updatedIncluded = isIncluded
        ? current.includedIds.filter((id) => id !== placeId)
        : [...current.includedIds, placeId];
      return {
        ...prev,
        [destId]: {
          ...current,
          includedIds: updatedIncluded,
        },
      };
    });
  };

  const handleRemovePlace = (destId: string, placeId: string) => {
    setCustomDestinationPlaces((prev) => {
      const current = prev[destId] || {
        includedIds: (selectedDestinationItem.places || []).map((p) => p.id),
        customAddedPlaces: [],
      };
      return {
        ...prev,
        [destId]: {
          ...current,
          includedIds: current.includedIds.filter((id) => id !== placeId),
        },
      };
    });
  };

  const handleAddPlace = (destId: string, placeId: string) => {
    setCustomDestinationPlaces((prev) => {
      const current = prev[destId] || {
        includedIds: (selectedDestinationItem.places || []).map((p) => p.id),
        customAddedPlaces: [],
      };
      if (current.includedIds.includes(placeId)) return prev;
      return {
        ...prev,
        [destId]: {
          ...current,
          includedIds: [...current.includedIds, placeId],
        },
      };
    });
  };

  const handleAddNewCustomPlace = (destId: string, place: Partial<Place>) => {
    const newPlaceObj: Place = {
      id: place.id || `custom-${Date.now()}`,
      name: place.name || 'Custom Sights Spot',
      category: place.category || 'Scenic & Nature',
      description: place.description || 'Custom traveler sight added to itinerary.',
      images: place.images || ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80'],
      lat: place.lat || 12.4244,
      lng: place.lng || 75.7382,
      entryFee: place.entryFee || 0,
      timeNeeded: place.timeNeeded || '2 hours',
      bestTimeToVisit: place.bestTimeToVisit || 'Morning / Sunset',
      rating: place.rating || 4.8,
      reviewsCount: 1,
      highlight: place.highlight || 'Personally added must-visit spot.',
      recommendedTimeSlot: place.recommendedTimeSlot || 'morning',
    };

    setCustomDestinationPlaces((prev) => {
      const current = prev[destId] || {
        includedIds: (selectedDestinationItem.places || []).map((p) => p.id),
        customAddedPlaces: [],
      };
      return {
        ...prev,
        [destId]: {
          includedIds: [...current.includedIds, newPlaceObj.id],
          customAddedPlaces: [...current.customAddedPlaces, newPlaceObj],
        },
      };
    });
  };

  // Hotel Booking confirmation state for interactive modal
  const [bookedHotelConfirmation, setBookedHotelConfirmation] = useState<Hotel | null>(null);
  const [bookingSuccessToast, setBookingSuccessToast] = useState<string | null>(null);

  // Active searched destination for rich suggestions
  const [activeSearchDestination, setActiveSearchDestination] = useState<Destination | null>(null);

  const handleExecuteSearch = (queryOverride?: string) => {
    const query = (queryOverride !== undefined ? queryOverride : homeSearch).trim();
    if (!query) return;
    setHomeSearch(query);

    const cleanQuery = query.toLowerCase();
    const existing = allDestinations.find(
      (d) =>
        d.name.toLowerCase() === cleanQuery ||
        d.id.toLowerCase() === cleanQuery ||
        d.name.toLowerCase().includes(cleanQuery) ||
        cleanQuery.includes(d.name.toLowerCase()) ||
        d.state.toLowerCase() === cleanQuery
    );

    let targetDest: Destination;
    if (existing) {
      targetDest = existing;
    } else {
      targetDest = resolveDestination(query);
      setExtraDestinations((prev) => [targetDest, ...prev]);
    }
    setSelectedDestinationItem(targetDest);
    setActiveSearchDestination(targetDest);
    onSelectDestination(targetDest);
  };

  // Dynamically resolve ANY destination typed by user and open it immediately
  const resolveAndOpenDestination = (query: string, targetScreen: AndroidScreenId = 'destination_details') => {
    const cleanQuery = query.trim();
    if (!cleanQuery) return;

    // Check if destination exists in current state
    const existing = allDestinations.find(
      (d) =>
        d.name.toLowerCase() === cleanQuery.toLowerCase() ||
        d.id.toLowerCase() === cleanQuery.toLowerCase() ||
        d.name.toLowerCase().includes(cleanQuery.toLowerCase())
    );

    if (existing) {
      setActiveSearchDestination(existing);
      selectAndOpenDestination(existing, targetScreen);
    } else {
      const resolved = resolveDestination(cleanQuery);
      setExtraDestinations((prev) => [resolved, ...prev]);
      setActiveSearchDestination(resolved);
      selectAndOpenDestination(resolved, targetScreen);
    }
  };

  // Interactive AI Assistant Chat
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string; time: string }>>([
    {
      sender: 'user',
      text: 'Plan a 4-day trip to Coorg under ₹15,000.',
      time: '10:31 AM',
    },
    {
      sender: 'assistant',
      text: "Here's a 4-day Coorg trip plan under ₹15,000:\n\nDay 1: Arrive & local sightseeing\nDay 2: Abbey Falls, Raja's Seat\nDay 3: Dubare, coffee plantation\nDay 4: Shopping & departure.\n\nTotal Estimated Cost: ₹14,500.\nWould you like me to include hotel suggestions and route details?",
      time: '10:31 AM',
    },
  ]);
  const [isSendingChat, setIsSendingChat] = useState(false);

  // Advanced Interactive Features State
  const [budgetTotal, setBudgetTotal] = useState<number>(20000);
  const [budgetCurrency, setBudgetCurrency] = useState<'INR' | 'USD' | 'EUR'>('INR');
  const [budgetStyle, setBudgetStyle] = useState<'backpacker' | 'balanced' | 'luxury'>('balanced');
  const [weatherTab, setWeatherTab] = useState<'overview' | 'hourly' | 'packing'>('overview');
  const [isPlayingAudioGuide, setIsPlayingAudioGuide] = useState<boolean>(false);
  const [tripStylePreset, setTripStylePreset] = useState<'Adventure' | 'Romantic' | 'Family' | 'Relaxation'>('Adventure');
  const [routeTrafficMode, setRouteTrafficMode] = useState<boolean>(false);
  const [copiedShareAlert, setCopiedShareAlert] = useState<boolean>(false);

  const toggleAudioGuide = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (isPlayingAudioGuide) {
        window.speechSynthesis.cancel();
        setIsPlayingAudioGuide(false);
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.onend = () => setIsPlayingAudioGuide(false);
        utterance.onerror = () => setIsPlayingAudioGuide(false);
        window.speechSynthesis.speak(utterance);
        setIsPlayingAudioGuide(true);
      }
    } else {
      setIsPlayingAudioGuide(!isPlayingAudioGuide);
    }
  };

  // Retrofit simulation logs
  const mockLogs = [
    { method: 'POST', endpoint: '/api/recommend', status: 200, latency: '42ms' },
    { method: 'GET', endpoint: '/api/destinations', status: 200, latency: '28ms' },
    { method: 'POST', endpoint: '/api/route/optimize', status: 200, latency: '65ms' },
    { method: 'POST', endpoint: '/api/assistant/chat', status: 200, latency: '120ms' },
    { method: 'GET', endpoint: '/api/weather/coorg', status: 200, latency: '35ms' },
  ];

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userText = chatInput;
    setChatInput('');
    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text: userText, time: 'Just now' },
    ]);
    setIsSendingChat(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: userText,
          selectedDestination: 'Coorg',
          budget: 20000,
        }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: data.reply || "I've tailored a custom travel plan for you based on our real-time destination data!",
          time: 'Just now',
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: `Here is the optimized itinerary for ${userText}. Total estimated budget fits comfortably within ₹15,000 - ₹20,000 with scenic nature trails & top-rated homestays included!`,
          time: 'Just now',
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(ANDROID_SOURCE_FILES[selectedCodeIndex].code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Screen meta definitions for quick-select chip buttons
  const screenList: Array<{ id: AndroidScreenId; number: number; name: string; tag: string }> = [
    { id: 'splash', number: 1, name: 'Splash Screen', tag: 'Launch Animation' },
    { id: 'login', number: 2, name: 'Login Screen', tag: 'Auth & Google Sign-In' },
    { id: 'register', number: 3, name: 'Register Screen', tag: 'User Onboarding' },
    { id: 'home', number: 4, name: 'Home Dashboard', tag: 'Feature Overview' },
    { id: 'ai_recommendations', number: 5, name: 'AI Recommendations', tag: 'Hybrid ML Match' },
    { id: 'destination_details', number: 6, name: 'Destination Details', tag: 'Coorg Complete Info' },
    { id: 'trip_planner', number: 7, name: 'Trip Planner', tag: 'Day-Wise Itinerary' },
    { id: 'budget_planner', number: 8, name: 'Budget Planner', tag: 'Cost Breakdown' },
    { id: 'weather', number: 9, name: 'Weather', tag: 'Live Forecast & Metrics' },
    { id: 'hotels', number: 10, name: 'Hotels', tag: 'Verified Stays & Booking' },
    { id: 'attractions', number: 11, name: 'Attractions', tag: 'Points of Interest' },
    { id: 'route_map', number: 12, name: 'Route Map', tag: 'TSP Graph Optimization' },
    { id: 'ai_assistant', number: 13, name: 'AI Assistant', tag: 'RAG Conversational Bot' },
    { id: 'saved_trips', number: 14, name: 'Saved Trips', tag: 'Favorites & Wishlist' },
    { id: 'profile', number: 15, name: 'Profile & Settings', tag: 'Account & Preferences' },
    { id: 'packages', number: 16, name: 'Tour Packages', tag: 'Curated Holidays' },
    { id: 'transit', number: 17, name: 'Flights & Transit', tag: 'Multi-Modal Transit' },
    { id: 'experiences', number: 18, name: 'Experiences', tag: 'Adventure & Culture' },
    { id: 'packing', number: 19, name: 'Packing Checklist', tag: 'Smart Luggage' },
    { id: 'sos', number: 20, name: 'Emergency SOS', tag: '24/7 Safety Hub' },
    { id: 'reels', number: 21, name: 'Creator Studio', tag: 'Instagram Reel Spots' },
    { id: 'vision_ar', number: 22, name: 'MG Vision AR', tag: 'AR Landmark Recognition' },
  ];

  // Helper renderers for individual screens
  const renderScreen = (screenId: AndroidScreenId, isPosterItem = false) => {
    switch (screenId) {
      // -------------------------------------------------------------
      // 1. SPLASH SCREEN
      // -------------------------------------------------------------
      case 'splash':
        return (
          <div className="relative h-full flex flex-col justify-between items-center text-center p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white select-none">
            {/* Ambient background glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.15),transparent_70%)] pointer-events-none" />

            <div className="pt-8 space-y-1 z-10">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-400">
                Explore Beyond Boundaries
              </span>
            </div>

            {/* Glowing Logo Circle */}
            <div className="relative my-auto flex flex-col items-center justify-center z-10">
              <div className="relative w-36 h-36 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-600/30 to-indigo-600/20 border-2 border-cyan-400/40 flex items-center justify-center shadow-2xl shadow-cyan-500/30">
                <div className="absolute inset-2 rounded-full border border-cyan-400/20 animate-spin-slow" />
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/50">
                  <Plane className="w-12 h-12 text-white transform -rotate-45 animate-pulse" />
                </div>
              </div>

              <div className="mt-6 space-y-1">
                <h1 className="text-2xl font-black tracking-tight text-white">
                  MG <span className="text-cyan-400">TRAVELS</span>
                </h1>
                <p className="text-xs text-slate-300 font-medium">
                  Explore Beyond Boundaries
                </p>
              </div>
            </div>

            {/* Loading / Progress section */}
            <div className="w-full space-y-4 pb-6 z-10">
              <div className="w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden border border-slate-700/50">
                <div className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full w-3/4 rounded-full animate-pulse" />
              </div>
              <p className="text-[11px] text-cyan-300 font-semibold tracking-wide">
                AI Powered Travel Recommendation System
              </p>

              {!isPosterItem && (
                <button
                  onClick={() => navigateTo('home')}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/30 cursor-pointer transition-all"
                >
                  Enter Application →
                </button>
              )}
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 2. LOGIN SCREEN
      // -------------------------------------------------------------
      case 'login':
        return (
          <div className="h-full flex flex-col overflow-hidden bg-[#0b1120]">
            <LoginScreen
              onLoginSuccess={(_user) => {
                navigateTo('home');
              }}
              onNavigateToRegister={() => navigateTo('register')}
              onSkipToHome={() => navigateTo('home')}
              onError={(msg) => console.warn(msg)}
            />
          </div>
        );

      // -------------------------------------------------------------
      // 3. REGISTER SCREEN
      // -------------------------------------------------------------
      case 'register':
        return (
          <div className="h-full flex flex-col overflow-hidden bg-[#0b1120]">
            <RegisterScreen
              onRegisterSuccess={(_user) => {
                navigateTo('home');
              }}
              onNavigateToLogin={() => navigateTo('login')}
              onSkipToHome={() => navigateTo('home')}
              onError={(msg) => console.warn(msg)}
            />
          </div>
        );

      // -------------------------------------------------------------
      // 4. HOME DASHBOARD
      // -------------------------------------------------------------
      case 'home':
        return (
          <div className="h-full flex flex-col justify-between bg-slate-950 text-white">
            <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {/* Header with greeting */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <span>Hello, Traveler</span>
                    <span>👋</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">Let's explore places & plan your journey!</p>
                </div>
                <button
                  onClick={() => navigateTo('profile')}
                  className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center text-cyan-300 font-bold text-xs cursor-pointer overflow-hidden ring-2 ring-cyan-500/30"
                >
                  <img
                    referrerPolicy="no-referrer"
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </button>
              </div>

              {/* Reactive Search bar with Explicit Search / Enter Option */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={homeSearch}
                      onChange={(e) => setHomeSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleExecuteSearch();
                        }
                      }}
                      placeholder="Search any place in India (e.g. Goa, Manali, Jaipur)..."
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all shadow-inner"
                    />
                    {homeSearch && (
                      <button
                        onClick={() => {
                          setHomeSearch('');
                          setActiveSearchDestination(null);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
                        title="Clear search"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => handleExecuteSearch()}
                    className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer shadow-md active:scale-95 transition-all border border-cyan-400/40"
                    title="Search or press Enter"
                  >
                    <span>Search</span>
                    <span className="text-[10px] opacity-80">↵</span>
                  </button>
                </div>

                {/* Quick Search Chips for Popular Indian Destinations */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-[10px]">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider shrink-0 mr-0.5">
                    Explore India:
                  </span>
                  {[
                    { name: 'Goa', emoji: '🌴' },
                    { name: 'Coorg', emoji: '☕' },
                    { name: 'Manali', emoji: '🏔️' },
                    { name: 'Jaipur', emoji: '🏰' },
                    { name: 'Ooty', emoji: '🚂' },
                    { name: 'Munnar', emoji: '🍃' },
                    { name: 'Varanasi', emoji: '🪔' },
                    { name: 'Delhi', emoji: '🕌' },
                    { name: 'Shimla', emoji: '❄️' },
                    { name: 'Kerala', emoji: '🛶' },
                    { name: 'Nagwara', emoji: '🏙️' },
                  ].map((chip) => (
                    <button
                      key={chip.name}
                      onClick={() => handleExecuteSearch(chip.name)}
                      className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 hover:bg-cyan-500/10 text-slate-300 hover:text-cyan-300 text-[10px] font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                    >
                      <span>{chip.emoji}</span>
                      <span>{chip.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* ACTIVE SEARCH RESULTS & DESTINATION SUGGESTIONS VIEW */}
              {isSearching ? (
                <div className="space-y-3.5">
                  {/* Search Query Status & Clear bar */}
                  <div className="p-2.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-cyan-500/40 flex items-center justify-between shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-[11px] font-bold text-white truncate">
                          Suggestions for "{homeSearch}"
                        </span>
                      </div>
                      <p className="text-[9px] text-cyan-300/80 mt-0.5 font-medium">
                        Places • Verified Hotels • Attractions • Local Food • Transit • Dual Formats
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setHomeSearch('');
                        setActiveSearchDestination(null);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] font-bold border border-slate-700 cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      <X className="w-2.5 h-2.5" />
                      <span>Clear</span>
                    </button>
                  </div>

                  {/* HIGH-FIDELITY DESTINATION SUGGESTIONS HUB (PLACES, HOTELS, ATTRACTIONS, FOOD, TRANSIT, DUAL FORMATS) */}
                  {(() => {
                    const searchedQuery = homeSearch.trim();
                    const targetDestination: Destination =
                      activeSearchDestination ||
                      matchedDestinations[0] ||
                      resolveDestination(searchedQuery);

                    return (
                      <AndroidDestinationSuggestions
                        destination={targetDestination}
                        onBookHotel={(hotel) => setBookedHotelConfirmation(hotel)}
                        onOpenDetails={(tab) => {
                          selectAndOpenDestination(targetDestination, 'destination_details');
                        }}
                        onOpenAttractions={() => {
                          selectAndOpenDestination(targetDestination, 'attractions');
                        }}
                        onOpenHotels={() => {
                          selectAndOpenDestination(targetDestination, 'hotels');
                        }}
                        onOpenWeather={() => {
                          selectAndOpenDestination(targetDestination, 'weather');
                        }}
                        onOpenRoute={() => {
                          selectAndOpenDestination(targetDestination, 'route_map');
                        }}
                        onOpenTripPlanner={() => {
                          selectAndOpenDestination(targetDestination, 'trip_planner');
                        }}
                        onOpenTransit={() => navigateTo('transit')}
                        onOpenPacking={() => navigateTo('packing')}
                        onOpenSOS={() => navigateTo('sos')}
                        onOpenReels={() => navigateTo('reels')}
                        destinationMode={destinationMode}
                        setDestinationMode={setDestinationMode}
                        includedPlaceIds={getDestinationIncludedIds(targetDestination)}
                        customAddedPlaces={getDestinationCustomAddedPlaces(targetDestination)}
                        onTogglePlace={(placeId) => handleTogglePlace(targetDestination.id, placeId)}
                        onRemovePlace={(placeId) => handleRemovePlace(targetDestination.id, placeId)}
                        onAddPlace={(placeId) => handleAddPlace(targetDestination.id, placeId)}
                        onAddNewCustomPlace={(newPlace) => handleAddNewCustomPlace(targetDestination.id, newPlace)}
                      />
                    );
                  })()}

                  {/* 1. MATCHED & CONTEXTUAL TRAVEL FEATURES FOR SEARCH QUERY */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>Features & Tools for "{homeSearch}"</span>
                      </span>
                      <span className="text-[9px] text-cyan-400 font-medium">1-Tap Access</span>
                    </div>

                    {/* Quick Action Feature Chips Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          if (matchedDestinations.length > 0) {
                            selectAndOpenDestination(matchedDestinations[0], 'attractions');
                          } else {
                            navigateTo('attractions');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-rose-950/40 border border-rose-500/30 hover:border-rose-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                            <Camera className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-rose-300 truncate">
                              Explore Attractions
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              {matchedPlaces.length > 0 ? `${matchedPlaces.length} spots in ${homeSearch}` : `Sights in ${homeSearch}`}
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          if (matchedDestinations.length > 0) {
                            selectAndOpenDestination(matchedDestinations[0], 'hotels');
                          } else {
                            navigateTo('hotels');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-amber-950/40 border border-amber-500/30 hover:border-amber-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                            <HotelIcon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-amber-300 truncate">
                              Verified Hotels
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              Stays in {homeSearch}
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          if (matchedDestinations.length > 0) {
                            selectAndOpenDestination(matchedDestinations[0], 'weather');
                          } else {
                            navigateTo('weather');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-purple-950/40 border border-purple-500/30 hover:border-purple-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                            <CloudSun className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-purple-300 truncate">
                              Live Weather
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              Climate & radar for {homeSearch}
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          if (matchedDestinations.length > 0) {
                            selectAndOpenDestination(matchedDestinations[0], 'route_map');
                          } else {
                            navigateTo('route_map');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-emerald-950/40 border border-emerald-500/30 hover:border-emerald-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                            <Navigation className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-emerald-300 truncate">
                              Navigation Route
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              Road map to {homeSearch}
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          if (matchedDestinations.length > 0) {
                            selectAndOpenDestination(matchedDestinations[0], 'trip_planner');
                          } else {
                            navigateTo('trip_planner');
                          }
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-blue-950/40 border border-blue-500/30 hover:border-blue-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                            <Luggage className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-blue-300 truncate">
                              AI Trip Planner
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              Custom {homeSearch} itinerary
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setChatInput(`Tell me the top attractions, local food, and best time to visit ${homeSearch}.`);
                          navigateTo('ai_assistant');
                        }}
                        className="p-2.5 rounded-xl bg-gradient-to-r from-slate-900 to-cyan-950/40 border border-cyan-500/30 hover:border-cyan-400 text-left transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0">
                            <MessageSquare className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-white group-hover:text-cyan-300 truncate">
                              Ask AI Assistant
                            </p>
                            <p className="text-[8px] text-slate-400 truncate">
                              Instant travel guide
                            </p>
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Specific Matched Features Highlight if user typed a tool name */}
                    {matchedFeatures.length > 0 && (
                      <div className="p-2 rounded-xl bg-cyan-950/30 border border-cyan-500/40 space-y-1.5">
                        <p className="text-[10px] font-bold text-cyan-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                          <span>Matched Feature Tool</span>
                        </p>
                        {matchedFeatures.map((feat) => (
                          <div
                            key={feat.id}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className={`w-6 h-6 rounded bg-gradient-to-tr ${feat.color} flex items-center justify-center text-white shrink-0`}>
                                <feat.icon className="w-3 h-3" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-white truncate">{feat.name}</p>
                                <p className="text-[9px] text-slate-400 truncate">{feat.description}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => navigateTo(feat.id)}
                              className="px-2.5 py-1 rounded bg-cyan-500 text-slate-950 font-bold text-[10px] shrink-0 cursor-pointer shadow-sm active:scale-95"
                            >
                              {feat.actionName}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2. MATCHED PLACES & DESTINATIONS */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span>Matching Places & Destinations ({matchedDestinations.length})</span>
                      <span className="text-[9px] text-slate-400">Tap to explore</span>
                    </div>

                    {matchedDestinations.length > 0 ? (
                      <div className="space-y-2.5">
                        {matchedDestinations.map((dest) => (
                          <div
                            key={dest.id}
                            className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-2.5 shadow-sm"
                          >
                            <div
                              onClick={() => selectAndOpenDestination(dest, 'destination_details')}
                              className="flex gap-3 cursor-pointer group"
                            >
                              <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                                <img
                                  src={dest.heroImage}
                                  alt={dest.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-full bg-black/75 text-[8px] font-bold text-cyan-300 backdrop-blur-xs">
                                  {dest.idealDays || 4}D
                                </span>
                              </div>

                              <div className="flex-1 min-w-0 space-y-0.5">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-xs font-bold text-white group-hover:text-cyan-400 transition-colors truncate">
                                    {dest.name}
                                  </h4>
                                  <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[9px] font-extrabold border border-cyan-500/30 shrink-0">
                                    {dest.aiScore || 92}% Match
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-300 font-medium">
                                  {dest.state}, {dest.country}
                                </p>
                                <div className="flex items-center gap-1.5 text-[9px] text-amber-400">
                                  <Star className="w-2.5 h-2.5 fill-amber-400" />
                                  <span className="font-bold">{dest.rating}</span>
                                  <span className="text-slate-500">•</span>
                                  <span className="text-emerald-400 font-semibold">
                                    Est. ₹{((dest.estimatedBudgetPerDay?.standard || 3000) * (dest.idealDays || 4)).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-[9px] text-slate-400 line-clamp-1 mt-1">
                                  {dest.tagline || dest.description}
                                </p>
                              </div>
                            </div>

                            {/* Key Spots Preview in Destination */}
                            {dest.places && dest.places.length > 0 && (
                              <div className="pt-1 border-t border-slate-800/80">
                                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[9px]">
                                  <span className="text-slate-500 shrink-0">Spots:</span>
                                  {dest.places.slice(0, 4).map((p) => (
                                    <span
                                      key={p.id}
                                      className="px-1.5 py-0.5 rounded-md bg-slate-800/80 text-slate-300 border border-slate-700/60 whitespace-nowrap"
                                    >
                                      {p.name}
                                    </span>
                                  ))}
                                  {dest.places.length > 4 && (
                                    <span className="text-cyan-400 shrink-0">+{dest.places.length - 4} more</span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Quick Action Buttons on Destination Card */}
                            <div className="grid grid-cols-4 gap-1.5 pt-1 text-[9px] font-bold">
                              <button
                                onClick={() => selectAndOpenDestination(dest, 'destination_details')}
                                className="py-1 rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 text-center cursor-pointer font-bold shadow-xs active:scale-95"
                              >
                                View Details
                              </button>
                              <button
                                onClick={() => selectAndOpenDestination(dest, 'attractions')}
                                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-center border border-slate-700 cursor-pointer active:scale-95"
                              >
                                Attractions
                              </button>
                              <button
                                onClick={() => selectAndOpenDestination(dest, 'hotels')}
                                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-center border border-slate-700 cursor-pointer active:scale-95"
                              >
                                Hotels
                              </button>
                              <button
                                onClick={() => selectAndOpenDestination(dest, 'weather')}
                                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 text-center border border-slate-700 cursor-pointer active:scale-95"
                              >
                                Weather
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                        No direct destination title matching "{homeSearch}". Check the matching attractions below.
                      </div>
                    )}
                  </div>

                  {/* 3. SPECIFIC SIGHTS & PLACES TO VISIT */}
                  {matchedPlaces.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-cyan-400" />
                          <span>Specific Attractions in "{homeSearch}" ({matchedPlaces.length})</span>
                        </span>
                        <span className="text-[9px] text-cyan-400 font-medium">Top Rated</span>
                      </div>

                      <div className="space-y-2">
                        {matchedPlaces.map(({ place, destination }, idx) => (
                          <div
                            key={`${place.id}-${idx}`}
                            onClick={() => selectAndOpenDestination(destination, 'destination_details')}
                            className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 flex items-center gap-2.5 cursor-pointer transition-all active:scale-98"
                          >
                            <img
                              src={place.images && place.images[0] ? place.images[0] : destination.heroImage}
                              alt={place.name}
                              className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-800"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h4 className="text-[11px] font-bold text-white truncate">{place.name}</h4>
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[8px] font-semibold shrink-0">
                                  {place.category}
                                </span>
                              </div>
                              <p className="text-[9px] text-cyan-300 font-medium truncate">
                                {destination.name} • {destination.state}
                              </p>
                              <div className="flex items-center gap-2 text-[9px] text-slate-400 mt-0.5">
                                <div className="flex items-center gap-0.5 text-amber-400 font-bold">
                                  <Star className="w-2.5 h-2.5 fill-amber-400" />
                                  <span>{place.rating}</span>
                                </div>
                                <span>•</span>
                                <span>{place.timeNeeded || '2-3 hrs'}</span>
                                <span>•</span>
                                <span className="text-emerald-400">{place.entryFee ? `₹${place.entryFee}` : 'Free'}</span>
                              </div>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state or custom on-demand destination resolution */}
                  {matchedDestinations.length === 0 && matchedPlaces.length === 0 && (
                    <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-white">Generate "{homeSearch}" Dynamic Itinerary</h4>
                        <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                          Our recommendation engine can synthesize a custom holiday package and dynamic attractions for any destination!
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => {
                            setDestinationMode('package');
                            resolveAndOpenDestination(homeSearch);
                          }}
                          className="py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-extrabold text-[10px] flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>Generate Package</span>
                        </button>
                        <button
                          onClick={() => {
                            setDestinationMode('custom');
                            resolveAndOpenDestination(homeSearch);
                          }}
                          className="py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-extrabold text-[10px] flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Custom Builder</span>
                        </button>
                      </div>
                      <div className="pt-2 border-t border-slate-800">
                        <p className="text-[9px] text-slate-500 mb-1.5">Or explore trending spots:</p>
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {['Goa', 'Coorg', 'Bengaluru', 'Munnar', 'Hampi', 'Manali'].map((term) => (
                            <button
                              key={term}
                              onClick={() => setHomeSearch(term)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-semibold border border-slate-700 cursor-pointer"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* DEFAULT HOME VIEW WHEN NOT SEARCHING */
                <>
                  {/* Category Discovery Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-[10px]">
                    {[
                      { id: 'All', label: '🌟 All Places' },
                      { id: 'Karnataka', label: '🌿 Karnataka' },
                      { id: 'Hill Stations', label: '🏔️ Hill Stations' },
                      { id: 'Beaches', label: '🏖️ Beaches' },
                      { id: 'Heritage', label: '🏛️ Heritage' },
                      { id: 'Hotels', label: '🏨 Hotels' },
                      { id: 'Weather', label: '🌤️ Weather' },
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        onClick={() => {
                          if (chip.id === 'All') {
                            setHomeSearch('');
                          } else if (chip.id === 'Hotels') {
                            navigateTo('hotels');
                          } else if (chip.id === 'Weather') {
                            navigateTo('weather');
                          } else {
                            setHomeSearch(chip.id);
                          }
                        }}
                        className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-cyan-500/40 whitespace-nowrap transition-colors cursor-pointer font-semibold"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {/* 8 Quick Access Cards Grid (2 rows x 4 cols) */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'ai_recommendations', name: 'AI Recs', icon: Sparkles, color: 'from-cyan-500 to-blue-500' },
                      { id: 'trip_planner', name: 'Planner', icon: Luggage, color: 'from-blue-600 to-indigo-600' },
                      { id: 'budget_planner', name: 'Budget', icon: DollarSign, color: 'from-emerald-500 to-teal-600' },
                      { id: 'weather', name: 'Weather', icon: CloudSun, color: 'from-purple-500 to-pink-500' },
                      { id: 'hotels', name: 'Hotels', icon: HotelIcon, color: 'from-amber-500 to-orange-600' },
                      { id: 'attractions', name: 'Attractions', icon: Camera, color: 'from-rose-500 to-red-600' },
                      { id: 'route_map', name: 'Route Map', icon: Navigation, color: 'from-lime-500 to-emerald-600' },
                      { id: 'ai_assistant', name: 'Assistant', icon: MessageSquare, color: 'from-cyan-400 to-teal-500' },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => navigateTo(item.id as AndroidScreenId)}
                          className="p-2 rounded-xl bg-slate-900/80 border border-slate-800/80 flex flex-col items-center justify-center gap-1 hover:border-cyan-500/40 active:scale-95 transition-all cursor-pointer group"
                        >
                          <div className={`w-7 h-7 rounded-lg bg-gradient-to-tr ${item.color} flex items-center justify-center shadow-md`}>
                            <Icon className="w-3.5 h-3.5 text-white" />
                          </div>
                          <span className="text-[9px] font-semibold text-slate-300 group-hover:text-white truncate max-w-full">
                            {item.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Web-Integrated Travel Suites (Glassy Card Carousel) */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>Advanced Travel Suites</span>
                      </span>
                      <span className="text-[9px] text-cyan-400 font-semibold">Web Integrated</span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                      {[
                        {
                          id: 'packages',
                          title: 'Tour Packages',
                          subtitle: 'Curated holidays',
                          icon: Package,
                          border: 'border-blue-500/40',
                          badge: 'Packages',
                          bg: 'from-blue-950/70 to-slate-900/90',
                        },
                        {
                          id: 'transit',
                          title: 'Transit & Rail',
                          subtitle: 'Vande Bharat & Air',
                          icon: Plane,
                          border: 'border-emerald-500/40',
                          badge: 'Multi-Modal',
                          bg: 'from-emerald-950/70 to-slate-900/90',
                        },
                        {
                          id: 'experiences',
                          title: 'Experiences',
                          subtitle: 'Adventures & Treks',
                          icon: Camera,
                          border: 'border-amber-500/40',
                          badge: 'Activities',
                          bg: 'from-amber-950/70 to-slate-900/90',
                        },
                        {
                          id: 'packing',
                          title: 'Smart Packing',
                          subtitle: 'Weather checklist',
                          icon: Luggage,
                          border: 'border-purple-500/40',
                          badge: 'Luggage',
                          bg: 'from-purple-950/70 to-slate-900/90',
                        },
                        {
                          id: 'sos',
                          title: 'Emergency SOS',
                          subtitle: '24/7 Safety & Siren',
                          icon: ShieldAlert,
                          border: 'border-rose-500/40',
                          badge: 'Safety',
                          bg: 'from-rose-950/70 to-slate-900/90',
                        },
                        {
                          id: 'reels',
                          title: 'Creator Studio',
                          subtitle: 'Insta Reels & Spots',
                          icon: Video,
                          border: 'border-pink-500/40',
                          badge: 'Reels',
                          bg: 'from-pink-950/70 to-slate-900/90',
                        },
                      ].map((suite) => {
                        const SuiteIcon = suite.icon;
                        return (
                          <button
                            key={suite.id}
                            onClick={() => navigateTo(suite.id as AndroidScreenId)}
                            className={`p-2.5 rounded-2xl bg-gradient-to-br ${suite.bg} backdrop-blur-xl border ${suite.border} min-w-[130px] shrink-0 text-left cursor-pointer transition-all hover:scale-102 active:scale-95 shadow-md`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white">
                                <SuiteIcon className="w-3.5 h-3.5" />
                              </div>
                              <span className="px-1.5 py-0.2 rounded-full bg-white/10 text-[8px] font-extrabold text-slate-200">
                                {suite.badge}
                              </span>
                            </div>
                            <p className="text-[11px] font-bold text-white leading-tight truncate">{suite.title}</p>
                            <p className="text-[9px] text-slate-300 leading-tight mt-0.5 truncate">{suite.subtitle}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Popular Destinations Cards */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span>Popular Destinations</span>
                      <button
                        onClick={() => navigateTo('ai_recommendations')}
                        className="text-[10px] text-cyan-400 font-semibold hover:underline cursor-pointer"
                      >
                        View All ({allDestinations.length})
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {allDestinations.slice(0, 3).map((dest) => (
                        <div
                          key={dest.id}
                          onClick={() => selectAndOpenDestination(dest, 'destination_details')}
                          className="rounded-xl overflow-hidden bg-slate-900 border border-slate-800 group cursor-pointer hover:border-cyan-500/50 transition-all active:scale-95"
                        >
                          <div className="relative h-20 w-full overflow-hidden">
                            <img
                              src={dest.heroImage}
                              alt={dest.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                            <div className="absolute bottom-1.5 left-2 right-2">
                              <p className="text-[11px] font-bold text-white leading-tight truncate">{dest.name}</p>
                              <p className="text-[9px] text-slate-300 truncate">{dest.state}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Smart Pick For You Card */}
                  {allDestinations.length > 0 && (
                    <div
                      onClick={() => selectAndOpenDestination(allDestinations[0], 'destination_details')}
                      className="p-3 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-cyan-500/30 flex items-center justify-between cursor-pointer hover:border-cyan-400/50 transition-all active:scale-98"
                    >
                      <div className="space-y-0.5">
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-cyan-400">
                          Smart Pick For You
                        </span>
                        <h4 className="text-xs font-bold text-white">
                          {allDestinations[0].name}, {allDestinations[0].state}
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {allDestinations[0].aiScore || 92}% Match • {allDestinations[0].type}
                        </p>
                      </div>
                      <button className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-[10px] shadow-sm">
                        View
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Android Material 3 Bottom Navigation Bar */}
            <div className="h-14 px-4 bg-slate-900/95 border-t border-slate-800/80 flex items-center justify-around text-slate-400 shrink-0">
              {[
                { id: 'home', label: 'Home', icon: Compass },
                { id: 'trip_planner', label: 'Trips', icon: Luggage },
                { id: 'saved_trips', label: 'Saved', icon: Heart },
                { id: 'profile', label: 'Profile', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = currentScreen === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => navigateTo(tab.id as AndroidScreenId)}
                    className={`flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      isSelected ? 'text-cyan-400 font-bold scale-105' : 'hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[9px]">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 5. AI RECOMMENDATIONS
      // -------------------------------------------------------------
      case 'ai_recommendations':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white">
            {/* Top bar with Return button */}
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={goBack}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                  title="Return to previous screen"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Return</span>
                </button>
                <div>
                  <h3 className="text-xs font-bold text-white">AI Recommendations</h3>
                  <p className="text-[9px] text-cyan-400">Personalized smart picks ({allDestinations.length} places)</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-extrabold">
                Live AI
              </span>
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar border-b border-slate-800/60 text-[10px]">
              {['All ▾', 'Karnataka ▾', 'Hills ▾', 'Nature ▾', 'Budget ▾'].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    if (chip.startsWith('Karnataka')) setHomeSearch('Karnataka');
                    else if (chip.startsWith('Hills')) setHomeSearch('Hills');
                    else if (chip.startsWith('Nature')) setHomeSearch('Nature');
                    else setHomeSearch('');
                    navigateTo('home');
                  }}
                  className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 whitespace-nowrap hover:border-cyan-500/40 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Recommendation Cards List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 no-scrollbar">
              {allDestinations.map((item) => (
                <div
                  key={item.id}
                  onClick={() => selectAndOpenDestination(item, 'destination_details')}
                  className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex gap-2.5 items-center hover:border-cyan-500/40 cursor-pointer transition-all active:scale-98"
                >
                  <img src={item.heroImage} alt={item.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                      <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-extrabold text-[9px] border border-cyan-500/30">
                        {item.aiScore || 90}% Match
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">{item.state}, {item.country}</p>
                    <div className="flex items-center gap-1 text-[9px] text-amber-400 mt-0.5">
                      <Star className="w-2.5 h-2.5 fill-amber-400" />
                      <span>{item.rating}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400 truncate">{item.type} • {item.idealDays || 4} Days</span>
                    </div>
                    <p className="text-[10px] font-bold text-emerald-400 mt-1">
                      Est. Budget: ₹{((item.estimatedBudgetPerDay?.standard || 3000) * (item.idealDays || 4)).toLocaleString()}
                    </p>
                  </div>
                  <Heart className="w-4 h-4 text-slate-500 hover:text-rose-400 transition-colors shrink-0" />
                </div>
              ))}
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 6. DESTINATION DETAILS
      // -------------------------------------------------------------
      case 'destination_details':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            {/* Hero Image with Overlay */}
            <div className="relative h-44 w-full shrink-0">
              <img
                src={selectedDestinationItem.heroImage}
                alt={selectedDestinationItem.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-black/50" />

              {/* Top action bar */}
              <div className="absolute top-2 left-2 right-2 flex justify-between items-center z-10">
                <button
                  onClick={goBack}
                  className="px-2.5 py-1 rounded-full bg-black/75 hover:bg-black/90 backdrop-blur-md flex items-center gap-1.5 text-cyan-300 hover:text-white text-[11px] font-bold border border-cyan-500/40 shadow-lg transition-all active:scale-95 cursor-pointer"
                  title="Return to previous screen"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Return</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setShowSchedulePdfModal(true)}
                    className="px-2 py-1 rounded-full bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-400/40 backdrop-blur-md flex items-center gap-1 text-[10px] font-bold transition-all cursor-pointer shadow-md active:scale-95"
                    title="Download Day-by-Day PDF Schedule"
                  >
                    <FileDown className="w-3 h-3 text-cyan-400" />
                    <span>PDF</span>
                  </button>
                  <button
                    onClick={() =>
                      toggleAudioGuide(
                        `Welcome to ${selectedDestinationItem.name}, ${selectedDestinationItem.state}. ${selectedDestinationItem.tagline || selectedDestinationItem.description}`
                      )
                    }
                    className={`px-2 py-1 rounded-full backdrop-blur-md flex items-center gap-1 text-[10px] font-bold border transition-all cursor-pointer ${
                      isPlayingAudioGuide
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-lg animate-pulse'
                        : 'bg-black/60 text-cyan-300 border-cyan-500/30 hover:bg-black/80'
                    }`}
                    title="Play AI Audio Guide"
                  >
                    {isPlayingAudioGuide ? (
                      <>
                        <VolumeX className="w-3 h-3" />
                        <span>Mute</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>Audio</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setCopiedShareAlert(true);
                      setTimeout(() => setCopiedShareAlert(false), 2200);
                      navigator.clipboard?.writeText?.(
                        `MG Travels: ${selectedDestinationItem.name} ${selectedDestinationItem.idealDays || 4}-Day Trip`
                      );
                    }}
                    className="w-7 h-7 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md flex items-center justify-center text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
                    title="Share Destination"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-rose-400">
                    <Heart className="w-3.5 h-3.5 fill-rose-500" />
                  </button>
                </div>
              </div>

              {/* Title on hero bottom */}
              <div className="absolute bottom-2 left-3 right-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white truncate">{selectedDestinationItem.name}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/30 text-cyan-300 border border-cyan-400/40 text-[9px] font-extrabold shrink-0">
                    {selectedDestinationItem.aiScore || 92}% AI Match
                  </span>
                </div>
                <p className="text-[10px] text-slate-300">{selectedDestinationItem.state}, {selectedDestinationItem.country}</p>
                <div className="flex items-center gap-1 text-[10px] text-amber-400 mt-0.5">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span className="font-bold">{selectedDestinationItem.rating}</span>
                  <span className="text-slate-400">({selectedDestinationItem.reviewsCount || 1420} Reviews)</span>
                </div>
              </div>
            </div>

            {/* Rich Glassy Destination Suggestions Dashboard (All Tabs, Places, Hotels, Food, Transit, Dual Formats) */}
            <div className="p-3">
              <AndroidDestinationSuggestions
                destination={selectedDestinationItem}
                hideHeroCard={true}
                onBookHotel={(hotel) => setBookedHotelConfirmation(hotel)}
                onOpenDetails={() => {}}
                onOpenAttractions={() => navigateTo('attractions')}
                onOpenHotels={() => navigateTo('hotels')}
                onOpenWeather={() => navigateTo('weather')}
                onOpenRoute={() => navigateTo('route_map')}
                onOpenTripPlanner={() => navigateTo('trip_planner')}
                onOpenTransit={() => navigateTo('transit')}
                onOpenPacking={() => navigateTo('packing')}
                onOpenSOS={() => navigateTo('sos')}
                onOpenReels={() => navigateTo('reels')}
                destinationMode={destinationMode}
                setDestinationMode={setDestinationMode}
                includedPlaceIds={getDestinationIncludedIds(selectedDestinationItem)}
                customAddedPlaces={getDestinationCustomAddedPlaces(selectedDestinationItem)}
                onTogglePlace={(placeId) => handleTogglePlace(selectedDestinationItem.id, placeId)}
                onRemovePlace={(placeId) => handleRemovePlace(selectedDestinationItem.id, placeId)}
                onAddPlace={(placeId) => handleAddPlace(selectedDestinationItem.id, placeId)}
                onAddNewCustomPlace={(newPlace) => handleAddNewCustomPlace(selectedDestinationItem.id, newPlace)}
              />

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3">
                <button
                  onClick={() => setShowSchedulePdfModal(true)}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-md"
                  title="Download Day-by-Day PDF Schedule"
                >
                  <FileDown className="w-3.5 h-3.5 text-cyan-400" />
                  <span>PDF Schedule</span>
                </button>
                <button
                  onClick={() => navigateTo('saved_trips')}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                >
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                  <span>Saved</span>
                </button>
                <button
                  onClick={() => navigateTo('trip_planner')}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-900/40 cursor-pointer transition-all active:scale-98 text-center"
                >
                  Plan {selectedDestinationItem.name} Trip
                </button>
              </div>
            </div>

            {/* PDF Itinerary & Schedule Customizer Modal */}
            {showSchedulePdfModal && (
              <PDFGeneratorModal
                destination={selectedDestinationItem}
                onClose={() => setShowSchedulePdfModal(false)}
              />
            )}
          </div>
        );

      // -------------------------------------------------------------
      // 7. TRIP PLANNER
      // -------------------------------------------------------------
      case 'trip_planner':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Trip Planner</h3>
                <p className="text-[9px] text-cyan-400">Plan your perfect trip</p>
              </div>
            </div>

            <div className="p-3 space-y-3">
              {/* Inputs Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[9px] text-slate-400 flex items-center gap-1">
                    <MapPin className="w-2.5 h-2.5 text-cyan-400" /> Destination
                  </span>
                  <p className="text-xs font-bold text-white truncate">{selectedDestinationItem.name}</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[9px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-2.5 h-2.5 text-cyan-400" /> Duration
                  </span>
                  <p className="text-xs font-bold text-white">{selectedDestinationItem.idealDays || 4} Days Trip</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[9px] text-slate-400 flex items-center gap-1">
                    <Compass className="w-2.5 h-2.5 text-cyan-400" /> State
                  </span>
                  <p className="text-xs font-bold text-white truncate">{selectedDestinationItem.state}</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[9px] text-slate-400 flex items-center gap-1">
                    <User className="w-2.5 h-2.5 text-cyan-400" /> Travelers
                  </span>
                  <p className="text-xs font-bold text-white">2 Adults</p>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5">
                  <span className="text-[9px] text-slate-400 flex items-center gap-1">
                    <DollarSign className="w-2.5 h-2.5 text-emerald-400" /> Budget
                  </span>
                  <p className="text-xs font-bold text-emerald-400">
                    ₹{((selectedDestinationItem.estimatedBudgetPerDay?.standard || 3000) * (selectedDestinationItem.idealDays || 4)).toLocaleString()}
                  </p>
                </div>
                <div
                  onClick={() => {
                    const presets: Array<'Adventure' | 'Romantic' | 'Family' | 'Relaxation'> = [
                      'Adventure',
                      'Romantic',
                      'Family',
                      'Relaxation',
                    ];
                    const nextIdx = (presets.indexOf(tripStylePreset) + 1) % presets.length;
                    setTripStylePreset(presets[nextIdx]);
                  }}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 space-y-0.5 cursor-pointer hover:border-cyan-500/50 transition-colors"
                  title="Tap to change style"
                >
                  <span className="text-[9px] text-slate-400 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Compass className="w-2.5 h-2.5 text-cyan-400" /> Style
                    </span>
                    <span className="text-[8px] text-cyan-400">Tap ↺</span>
                  </span>
                  <p className="text-xs font-bold text-cyan-300">{tripStylePreset}</p>
                </div>
              </div>

              {/* Quick Trip Actions */}
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <button
                  onClick={() => navigateTo('budget_planner')}
                  className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-emerald-400 font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <DollarSign className="w-3 h-3" />
                  <span>Budget</span>
                </button>
                <button
                  onClick={() => navigateTo('route_map')}
                  className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-cyan-300 font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Map Route</span>
                </button>
                <button
                  onClick={() => navigateTo('weather')}
                  className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-amber-300 font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <CloudSun className="w-3 h-3" />
                  <span>Weather</span>
                </button>
              </div>

              {/* Sample Itinerary Section */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-200">
                    {tripStylePreset} Itinerary
                  </h4>
                  <span className="text-[9px] text-cyan-400 font-mono">4 Days • Coorg</span>
                </div>

                {/* Day selector tabs */}
                <div className="flex gap-1.5">
                  {(['Day 1', 'Day 2', 'Day 3', 'Day 4'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setSelectedDayTab(d)}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                        selectedDayTab === d ? 'bg-cyan-500 text-slate-950 shadow-md' : 'bg-slate-900 text-slate-400 border border-slate-800'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                {/* Timeline nodes */}
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-[11px]">
                  {selectedDayTab === 'Day 1' && (
                    <>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Arrive at Coorg & Estate Check-in</p>
                          <p className="text-[9px] text-slate-400">Coffee plantation welcome drink & briefing</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Abbey Falls Trek</p>
                          <p className="text-[9px] text-slate-400">Scenic cascade amidst spice and pepper groves</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Sunset at Raja's Seat</p>
                          <p className="text-[9px] text-slate-400">Panoramic views over the mist-covered valleys</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Authentic Kodava Dinner</p>
                          <p className="text-[9px] text-slate-400">Traditional Pandi curry, Kadambuttu & local honey</p>
                        </div>
                      </div>
                    </>
                  )}
                  {selectedDayTab === 'Day 2' && (
                    <>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Dubare Elephant Camp</p>
                          <p className="text-[9px] text-slate-400">Morning river crossing & elephant bathing ritual</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Kaveri River Rafting</p>
                          <p className="text-[9px] text-slate-400">Grade II white-water rapids adventure</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Namdroling Golden Temple</p>
                          <p className="text-[9px] text-slate-400">Tibetan monastery with 40ft gilded statues</p>
                        </div>
                      </div>
                    </>
                  )}
                  {selectedDayTab === 'Day 3' && (
                    <>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Tadiandamol Peak Hike</p>
                          <p className="text-[9px] text-slate-400">Highest summit in Kodagu (1,748m elevation)</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Chelavara Falls & Valley View</p>
                          <p className="text-[9px] text-slate-400">Natural plunge waterfall surrounded by lush trees</p>
                        </div>
                      </div>
                    </>
                  )}
                  {selectedDayTab === 'Day 4' && (
                    <>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Mercara Coffee Tasting</p>
                          <p className="text-[9px] text-slate-400">Artisan Arabica & Robusta roasting experience</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0" />
                        <div>
                          <p className="font-bold text-white">Local Spice Market Shopping & Farewell</p>
                          <p className="text-[9px] text-slate-400">Procure pure cardamom, pepper & homemade wine</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 8. BUDGET PLANNER
      // -------------------------------------------------------------
      case 'budget_planner':
        {
          const curSym = budgetCurrency === 'USD' ? '$' : budgetCurrency === 'EUR' ? '€' : '₹';
          const curRate = budgetCurrency === 'USD' ? 0.012 : budgetCurrency === 'EUR' ? 0.011 : 1;
          const formatVal = (inrVal: number) => {
            const converted = Math.round(inrVal * curRate);
            return `${curSym}${converted.toLocaleString()}`;
          };

          const breakdownRates =
            budgetStyle === 'backpacker'
              ? [
                  { name: 'Transportation', pct: 0.22, icon: '🚗' },
                  { name: 'Hostel / Stay', pct: 0.28, icon: '🏨' },
                  { name: 'Street Food & Dining', pct: 0.25, icon: '🍽' },
                  { name: 'Attractions', pct: 0.12, icon: '🎟' },
                  { name: 'Outdoor Activities', pct: 0.08, icon: '🧗' },
                  { name: 'Emergency / Misc', pct: 0.05, icon: '🔍' },
                ]
              : budgetStyle === 'luxury'
              ? [
                  { name: 'Private Cab & Chauffeur', pct: 0.20, icon: '🚗' },
                  { name: 'Luxury Villa Resort', pct: 0.48, icon: '🏨' },
                  { name: 'Fine Dining & Estate Wine', pct: 0.18, icon: '🍽' },
                  { name: 'VIP Guided Tours', pct: 0.06, icon: '🎟' },
                  { name: 'Spa & Adventure Pass', pct: 0.05, icon: '🧗' },
                  { name: 'Concierge & Misc', pct: 0.03, icon: '🔍' },
                ]
              : [
                  { name: 'Transportation', pct: 0.25, icon: '🚗' },
                  { name: 'Boutique Hotel', pct: 0.35, icon: '🏨' },
                  { name: 'Food & Dining', pct: 0.20, icon: '🍽' },
                  { name: 'Attractions', pct: 0.10, icon: '🎟' },
                  { name: 'Activities', pct: 0.075, icon: '🧗' },
                  { name: 'Miscellaneous', pct: 0.025, icon: '🔍' },
                ];

          return (
            <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
              <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={goBack}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                    title="Return to previous screen"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Return</span>
                  </button>
                  <div>
                    <h3 className="text-xs font-bold text-white">AI Budget Planner</h3>
                    <p className="text-[9px] text-cyan-400">Real-time Cost Optimizer</p>
                  </div>
                </div>

                {/* Currency selector */}
                <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[9px] font-bold">
                  {(['INR', 'USD', 'EUR'] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setBudgetCurrency(c)}
                      className={`px-1.5 py-0.5 rounded cursor-pointer ${
                        budgetCurrency === c ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 space-y-3">
                {/* Style Selector Tabs */}
                <div className="flex gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-bold">
                  {[
                    { id: 'backpacker', label: '🎒 Backpacker' },
                    { id: 'balanced', label: '⚖️ Balanced' },
                    { id: 'luxury', label: '💎 Luxury' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setBudgetStyle(s.id as any)}
                      className={`flex-1 py-1 rounded-lg text-center transition-all cursor-pointer ${
                        budgetStyle === s.id
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Total Budget Card with Interactive Slider */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[9px] text-cyan-300 uppercase font-extrabold tracking-wider">Estimated Total Budget</p>
                      <h2 className="text-xl font-black text-white">{formatVal(budgetTotal)}</h2>
                    </div>
                    <div className="text-right text-[9px] text-slate-300">
                      <p>Per Person: <span className="text-cyan-300 font-bold">{formatVal(budgetTotal / 2)}</span></p>
                      <p>Daily (4 Days): <span className="text-emerald-400 font-bold">{formatVal(budgetTotal / 4)}</span></p>
                    </div>
                  </div>

                  {/* Range Slider */}
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[8px] text-slate-400">
                      <span>Min: {formatVal(8000)}</span>
                      <span>Target: {formatVal(budgetTotal)}</span>
                      <span>Max: {formatVal(60000)}</span>
                    </div>
                    <input
                      type="range"
                      min={8000}
                      max={60000}
                      step={1000}
                      value={budgetTotal}
                      onChange={(e) => setBudgetTotal(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                </div>

                {/* Categories Live Breakdown */}
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-bold text-slate-300 px-0.5">Automated Expense Breakdown</h4>
                  {breakdownRates.map((item, idx) => {
                    const cost = budgetTotal * item.pct;
                    return (
                      <div
                        key={idx}
                        className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs hover:border-cyan-500/30 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{item.icon}</span>
                          <div>
                            <span className="text-slate-200 font-semibold block text-[11px]">{item.name}</span>
                            <span className="text-[8px] text-slate-400 font-mono">{(item.pct * 100).toFixed(0)}% allocation</span>
                          </div>
                        </div>
                        <span className="font-bold text-white text-[11px]">{formatVal(cost)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        }

      // -------------------------------------------------------------
      // 9. WEATHER
      // -------------------------------------------------------------
      case 'weather':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={goBack}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                  title="Return to previous screen"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Return</span>
                </button>
                <div>
                  <h3 className="text-xs font-bold text-white">Live Weather & Climate</h3>
                  <p className="text-[9px] text-cyan-400">Coorg, Karnataka • 1,525m Elev.</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                AQI 32 (Good)
              </span>
            </div>

            {/* Sub Tabs */}
            <div className="flex items-center justify-around px-2 py-1.5 bg-slate-900 border-b border-slate-800 text-[10px] shrink-0">
              {[
                { id: 'overview', label: '🌤 Overview' },
                { id: 'hourly', label: '⏱ Hourly Radar' },
                { id: 'packing', label: '🎒 AI Packing' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setWeatherTab(tab.id as any)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    weatherTab === tab.id
                      ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-3 space-y-3">
              {weatherTab === 'overview' && (
                <>
                  {/* Hero Weather Card */}
                  <div className="p-4 rounded-3xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-indigo-950 border border-cyan-500/30 text-center space-y-2">
                    <CloudSun className="w-12 h-12 text-cyan-400 mx-auto animate-pulse" />
                    <h2 className="text-3xl font-black text-white">24°C</h2>
                    <p className="text-xs text-cyan-300 font-bold">Partly Cloudy • Pleasant Breeze</p>
                    <p className="text-[9px] text-slate-400">Feels like 23°C • UV Index: 4 (Moderate)</p>
                  </div>

                  {/* 3 Metrics Row */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
                      <Droplets className="w-3.5 h-3.5 text-cyan-400 mx-auto" />
                      <p className="text-[9px] text-slate-400">Humidity</p>
                      <p className="text-xs font-bold text-white">68%</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
                      <Wind className="w-3.5 h-3.5 text-emerald-400 mx-auto" />
                      <p className="text-[9px] text-slate-400">Wind</p>
                      <p className="text-xs font-bold text-white">12 km/h</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
                      <CloudRain className="w-3.5 h-3.5 text-indigo-400 mx-auto" />
                      <p className="text-[9px] text-slate-400">Rain Prob.</p>
                      <p className="text-xs font-bold text-white">20%</p>
                    </div>
                  </div>

                  {/* Best time to visit insight */}
                  <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center gap-2">
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="text-[10px]">
                      <p className="font-bold text-cyan-300">Best Season to Visit</p>
                      <p className="text-slate-400">October to March (Ideal for coffee estate walks & trekking)</p>
                    </div>
                  </div>

                  {/* 5-Day Forecast */}
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <p className="text-[10px] font-bold text-slate-300">5-Day Forecast</p>
                    <div className="flex justify-between text-center text-xs">
                      {[
                        { day: 'Wed', temp: '24°', icon: '⛅' },
                        { day: 'Thu', temp: '26°', icon: '☀️' },
                        { day: 'Fri', temp: '25°', icon: '⛅' },
                        { day: 'Sat', temp: '25°', icon: '🌧' },
                        { day: 'Sun', temp: '23°', icon: '⛅' },
                      ].map((f, i) => (
                        <div key={i} className="space-y-1">
                          <p className="text-[9px] text-slate-400">{f.day}</p>
                          <span className="text-sm">{f.icon}</span>
                          <p className="text-[10px] font-bold text-white">{f.temp}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {weatherTab === 'hourly' && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold text-white">24-Hour Temperature & Rain Trend</p>
                      <span className="text-[9px] text-cyan-400">Live Doppler Radar</span>
                    </div>
                    <div className="space-y-2 pt-1">
                      {[
                        { time: '09:00 AM', temp: '21°C', rain: '10%', condition: 'Sunny & Crisp' },
                        { time: '12:00 PM', temp: '25°C', rain: '15%', condition: 'Pleasant' },
                        { time: '03:00 PM', temp: '24°C', rain: '30%', condition: 'Misty Cloud' },
                        { time: '06:00 PM', temp: '20°C', rain: '20%', condition: 'Golden Sunset' },
                        { time: '09:00 PM', temp: '17°C', rain: '5%', condition: 'Cool Night' },
                      ].map((h, i) => (
                        <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-850 text-xs">
                          <div className="space-y-0.5">
                            <span className="font-bold text-white block text-[11px]">{h.time}</span>
                            <span className="text-[9px] text-slate-400">{h.condition}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-cyan-400 block text-xs">{h.temp}</span>
                            <span className="text-[8px] text-indigo-400 font-mono">🌧 {h.rain} rain</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {weatherTab === 'packing' && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <p className="text-[11px] font-bold text-white">AI Packing Checklist for Coorg</p>
                    <p className="text-[9px] text-slate-400">Tailored dynamically for 24°C hill-station climate</p>
                    <div className="space-y-1.5 pt-1">
                      {[
                        { item: 'Light Cotton Tops & Chinos', tip: 'Ideal for daytime exploration & coffee tours', check: true },
                        { item: 'Light Fleece or Cardigan', tip: 'Essential for chilly mornings and evenings (17°C)', check: true },
                        { item: 'Sturdy Walking / Trekking Shoes', tip: 'Grip for wet trails around Abbey Falls & Brahmagiri', check: true },
                        { item: 'Compact Umbrella / Windbreaker', tip: 'Light mist & sporadic showers expected', check: true },
                        { item: 'Insect & Mosquito Repellent', tip: 'Recommended during estate walks and twilight', check: true },
                      ].map((p, i) => (
                        <div key={i} className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-start gap-2 text-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-bold text-white text-[11px]">{p.item}</p>
                            <p className="text-[9px] text-slate-400">{p.tip}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 10. HOTELS
      // -------------------------------------------------------------
      case 'hotels': {
        const hotelsToShow = getDestinationHotels(selectedDestinationItem);

        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={goBack}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                  title="Return to previous screen"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Return</span>
                </button>
                <div>
                  <h3 className="text-xs font-bold text-white truncate max-w-[170px]">Hotels in {selectedDestinationItem.name}</h3>
                  <p className="text-[9px] text-cyan-400">{hotelsToShow.length} Verified Stays • {selectedDestinationItem.state}</p>
                </div>
              </div>
              <button
                onClick={() => navigateTo('destination_details')}
                className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-extrabold cursor-pointer"
              >
                Overview
              </button>
            </div>

            {/* Filter Pills */}
            <div className="flex gap-1.5 px-3 py-2 border-b border-slate-800/60 text-[10px] overflow-x-auto no-scrollbar">
              {['All Stays', 'Luxury (₹10k+)', 'Standard (₹3k-8k)', 'Homestays'].map((f, i) => (
                <button
                  key={i}
                  className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 whitespace-nowrap hover:border-cyan-500/40 cursor-pointer"
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="p-3 space-y-2.5">
              {hotelsToShow.map((h, i) => (
                <div
                  key={h.id || i}
                  className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex gap-2.5 items-center hover:border-amber-500/40 transition-all cursor-pointer"
                >
                  <img src={h.imageUrl} alt={h.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[11px] font-bold text-white truncate">{h.name}</h4>
                    <p className="text-[9px] text-slate-400 truncate">{h.location}</p>
                    <div className="flex items-center gap-1 text-[9px] text-amber-400 mt-0.5">
                      <Star className="w-2.5 h-2.5 fill-amber-400" />
                      <span>{h.rating}</span>
                      <span className="text-slate-500">({h.reviewsCount || 420})</span>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[11px] font-bold text-emerald-400">₹{h.pricePerNight.toLocaleString()} / night</p>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (h.phoneNumber) {
                              window.open(`tel:${h.phoneNumber}`, '_self');
                            }
                          }}
                          className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-[9px] font-bold cursor-pointer hover:bg-slate-700"
                        >
                          Contact
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setBookedHotelConfirmation(h);
                          }}
                          className="px-2.5 py-0.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[9px] font-extrabold cursor-pointer shadow-sm active:scale-95"
                        >
                          Book Stay
                        </button>
                      </div>
                    </div>
                  </div>
                  <Heart className="w-4 h-4 text-slate-500 hover:text-rose-400 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        );
      }

      // -------------------------------------------------------------
      // 11. ATTRACTIONS
      // -------------------------------------------------------------
      case 'attractions': {
        const rawPlacesList = (selectedDestinationItem.places && selectedDestinationItem.places.length > 0)
          ? selectedDestinationItem.places
          : getDestinationAttractions(selectedDestinationItem).map((a) => ({
              id: a.id,
              name: a.name,
              rating: a.rating || 4.7,
              category: a.category,
              images: [getVerifiedRealPhoto(a.name, selectedDestinationItem.name) || a.imageUrl],
              timeNeeded: a.duration || '2 hours',
              entryFee: a.entryFee || 0,
              description: a.description,
              visitingHours: a.timings,
              bestTimeToVisit: 'Morning / Evening',
              reviewsCount: 340,
              highlight: a.description,
              recommendedTimeSlot: 'morning' as const,
            }));

        const placesList = rawPlacesList.map((p) => {
          const realPhoto = getVerifiedRealPhoto(p.name, selectedDestinationItem.name) || (p.images && p.images[0]) || selectedDestinationItem.heroImage;
          return {
            ...p,
            images: [realPhoto, ...(p.images ? p.images.slice(1) : [])],
          };
        });

        const filteredPlaces = attractionFilter === 'All'
          ? placesList
          : placesList.filter((p) => p.category?.toLowerCase().includes(attractionFilter.toLowerCase()));

        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={goBack}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                  title="Return to previous screen"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Return</span>
                </button>
                <div>
                  <h3 className="text-xs font-bold text-white truncate max-w-[150px]">Attractions: {selectedDestinationItem.name}</h3>
                  <p className="text-[9px] text-cyan-400">{placesList.length} Top Places to Explore</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  id="android-attractions-pdf-btn"
                  onClick={() => setShowFamousPlacesPdf(true)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-slate-950 font-extrabold text-[10px] shadow-sm cursor-pointer active:scale-95 transition-all"
                  title="Generate custom PDF guide according to your preferences"
                >
                  <FileDown className="w-3 h-3" />
                  <span>PDF</span>
                </button>
                <button
                  onClick={() => navigateTo('destination_details')}
                  className="px-2 py-1 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-extrabold cursor-pointer"
                >
                  Overview
                </button>
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex gap-1.5 px-3 py-2 border-b border-slate-800/60 text-[10px] overflow-x-auto no-scrollbar">
              {(['All', 'Nature', 'Adventure', 'Culture', 'Wildlife'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setAttractionFilter(cat)}
                  className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    attractionFilter === cat ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="p-3 space-y-2.5">
              {(filteredPlaces.length > 0 ? filteredPlaces : placesList).map((att, i) => {
                const realPhoto = getVerifiedRealPhoto(att.name, selectedDestinationItem.name) || (att.images && att.images[0]) || selectedDestinationItem.heroImage;
                const suggestions = generatePlaceSuggestions(att.name, att.category || 'Sightseeing', att.entryFee || 0, selectedDestinationItem.name);

                return (
                  <div
                    key={att.id || i}
                    className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 hover:border-cyan-500/40 transition-all"
                  >
                    <div className="flex gap-2.5 items-start">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-950">
                        <img
                          src={realPhoto}
                          alt={att.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute bottom-0.5 left-0.5 px-1 py-0.2 rounded bg-emerald-500 text-[8px] text-slate-950 font-black">
                          Real
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-white truncate">{att.name}</h4>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] text-cyan-300 font-bold">
                            {att.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 line-clamp-2 mt-0.5">{att.description}</p>
                        
                        <div className="flex items-center gap-2 text-[9px] text-amber-400 mt-1">
                          <div className="flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-amber-400" />
                            <span>{att.rating}</span>
                          </div>
                          <span className="text-slate-500">•</span>
                          <span className="text-cyan-400 font-medium">{att.timeNeeded || '2 hours'}</span>
                          <span className="text-slate-500">•</span>
                          <span className="text-emerald-400 font-medium">
                            {att.entryFee === 0 ? 'Free' : `₹${att.entryFee}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Suggestions Box */}
                    <div className="p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[10px] space-y-1">
                      <div className="text-slate-200">
                        <strong className="text-cyan-300">Tip:</strong> {suggestions.mustDoHighlight}
                      </div>
                      <div className="text-slate-400 flex items-center justify-between">
                        <span>Best time: <strong className="text-amber-300">{suggestions.bestTimeOfDay}</strong></span>
                        <button
                          onClick={() => setShowFamousPlacesPdf(true)}
                          className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FileDown className="w-2.5 h-2.5" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Famous Places PDF Modal */}
            {showFamousPlacesPdf && (
              <FamousPlacesPDFModal
                destination={selectedDestinationItem}
                places={placesList}
                onClose={() => setShowFamousPlacesPdf(false)}
              />
            )}
          </div>
        );
      }

      // -------------------------------------------------------------
      // 12. ROUTE MAP
      // -------------------------------------------------------------
      case 'route_map':
        return (
          <RouteMapScreen
            initialDestination={selectedDestinationItem.name}
            destinationObject={selectedDestinationItem}
            onBack={goBack}
            onBookTransit={() => {
              navigateTo('trip_planner');
            }}
          />
        );

      // -------------------------------------------------------------
      // 13. AI ASSISTANT
      // -------------------------------------------------------------
      case 'ai_assistant':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">AI Travel Assistant</h3>
                <p className="text-[9px] text-cyan-400">Your AI travel companion</p>
              </div>
            </div>

            {/* Chat message bubbles */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 no-scrollbar text-xs">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl space-y-1 ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none'
                    }`}
                  >
                    <p className="text-[11px] leading-relaxed whitespace-pre-line">{msg.text}</p>
                    <p className="text-[8px] text-slate-400 text-right">{msg.time}</p>
                  </div>
                </div>
              ))}
              {isSendingChat && (
                <div className="flex justify-start">
                  <div className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-cyan-400 text-[10px] animate-pulse">
                    MG AI is formulating recommendation...
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Chat Input */}
            <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                placeholder="Ask me anything about travel..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <button
                onClick={handleSendChat}
                className="p-2 rounded-xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-bold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 14. SAVED TRIPS
      // -------------------------------------------------------------
      case 'saved_trips':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Saved Trips</h3>
                <p className="text-[9px] text-cyan-400">Your favorite destinations</p>
              </div>
            </div>

            {/* Segmented control */}
            <div className="flex px-3 py-2 gap-2 border-b border-slate-800 text-[10px]">
              <button
                onClick={() => setSavedTab('destinations')}
                className={`flex-1 py-1 rounded-lg font-bold ${
                  savedTab === 'destinations' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-400'
                }`}
              >
                Destinations
              </button>
              <button
                onClick={() => setSavedTab('trips')}
                className={`flex-1 py-1 rounded-lg font-bold ${
                  savedTab === 'trips' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-900 text-slate-400'
                }`}
              >
                Trips
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 no-scrollbar">
              {[
                { name: 'Coorg', date: 'Saved on 10 Nov 2024', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=300&q=80' },
                { name: 'Munnar', date: 'Saved on 5 Nov 2024', img: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=300&q=80' },
                { name: 'Goa', date: 'Saved on 1 Nov 2024', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=300&q=80' },
                { name: 'Ooty', date: 'Saved on 25 Oct 2024', img: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=300&q=80' },
              ].map((s, i) => (
                <div
                  key={i}
                  onClick={() => navigateTo('destination_details')}
                  className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 flex gap-2.5 items-center cursor-pointer hover:border-cyan-500/40"
                >
                  <img src={s.img} alt={s.name} className="w-14 h-14 rounded-xl object-cover" />
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-white">{s.name}</h4>
                    <p className="text-[9px] text-slate-400">{s.date}</p>
                  </div>
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                </div>
              ))}
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 15. PROFILE & SETTINGS
      // -------------------------------------------------------------
      case 'profile':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Profile</h3>
                <p className="text-[9px] text-cyan-400">Manage account and preferences</p>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* User Hero Card */}
              <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-2">
                <div className="relative w-16 h-16 rounded-full overflow-hidden mx-auto ring-2 ring-cyan-500/50">
                  <img
                    referrerPolicy="no-referrer"
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80"
                    alt="Muralimohans"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Muralimohans</h3>
                  <p className="text-[10px] text-slate-400">mokshag@gmail.com</p>
                  <span className="inline-block px-2.5 py-0.5 mt-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-extrabold">
                    Traveler • 1250 Points
                  </span>
                </div>
              </div>

              {/* Menu options list */}
              <div className="p-2 rounded-2xl bg-slate-900 border border-slate-800 divide-y divide-slate-800/80 text-xs">
                {[
                  { icon: User, label: 'Edit Profile', badge: '' },
                  { icon: Luggage, label: 'My Trips', badge: '12' },
                  { icon: Heart, label: 'Saved Trips', badge: '8' },
                  { icon: Sliders, label: 'Travel Preferences', badge: '' },
                  { icon: Award, label: 'Loyalty Points', badge: '1250' },
                  { icon: Settings, label: 'Settings', badge: '' },
                  { icon: LogOut, label: 'Logout', badge: '', danger: true },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (item.label === 'Logout') navigateTo('login');
                        if (item.label === 'My Trips') navigateTo('trip_planner');
                        if (item.label === 'Saved Trips') navigateTo('saved_trips');
                      }}
                      className="py-2.5 px-2 flex items-center justify-between hover:bg-slate-850 cursor-pointer rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-3.5 h-3.5 ${item.danger ? 'text-rose-400' : 'text-cyan-400'}`} />
                        <span className={item.danger ? 'text-rose-400 font-semibold' : 'text-slate-200'}>
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {item.badge && (
                          <span className="text-[10px] text-slate-400 font-bold">{item.badge}</span>
                        )}
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      // -------------------------------------------------------------
      // 16. TOUR PACKAGES (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'packages':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Holiday Packages</h3>
                <p className="text-[9px] text-cyan-400">All-Inclusive Curated Vacations</p>
              </div>
            </div>
            <AndroidPackagesView
              selectedDestination={selectedDestinationItem}
              onBookPackage={() => {
                navigateTo('saved_trips');
              }}
            />
          </div>
        );

      // -------------------------------------------------------------
      // 17. FLIGHTS & MULTI-MODAL TRANSIT (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'transit':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Flights & Multi-Modal Transit</h3>
                <p className="text-[9px] text-emerald-400">Vande Bharat, Trains, Flights, Buses & Cabs</p>
              </div>
            </div>
            <AndroidTransitView selectedDestination={selectedDestinationItem} />
          </div>
        );

      // -------------------------------------------------------------
      // 18. EXPERIENCES & ADVENTURE TOURS (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'experiences':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Curated Experiences</h3>
                <p className="text-[9px] text-amber-400">Adventure, Scuba, Treks & Culture</p>
              </div>
            </div>
            <AndroidExperiencesView />
          </div>
        );

      // -------------------------------------------------------------
      // 19. PACKING CHECKLIST (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'packing':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Smart Packing Assistant</h3>
                <p className="text-[9px] text-purple-400">Climate-tailored travel luggage</p>
              </div>
            </div>
            <AndroidPackingView destination={selectedDestinationItem} />
          </div>
        );

      // -------------------------------------------------------------
      // 20. EMERGENCY SOS & TOURIST SAFETY (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'sos':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Travel SOS & Safety Hub</h3>
                <p className="text-[9px] text-rose-400">24/7 National Emergency & Siren</p>
              </div>
            </div>
            <AndroidSOSView destination={selectedDestinationItem} />
          </div>
        );

      // -------------------------------------------------------------
      // 21. CREATOR REELS & PHOTO SPOTS (WEB FEATURE INTEGRATED)
      // -------------------------------------------------------------
      case 'reels':
        return (
          <div className="h-full flex flex-col bg-slate-950 text-white overflow-y-auto no-scrollbar">
            <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-[11px] font-bold transition-all border border-slate-700 cursor-pointer shadow-sm active:scale-95 shrink-0"
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <span>Return</span>
              </button>
              <div>
                <h3 className="text-xs font-bold text-white">Creator Studio & Reels</h3>
                <p className="text-[9px] text-pink-400">Viral Angles, Golden Hour & Trending Tags</p>
              </div>
            </div>
            <AndroidReelsView destination={selectedDestinationItem} />
          </div>
        );

      // -------------------------------------------------------------
      // 22. MG VISION AR TRAVEL MODE (CAMERA LANDMARK IDENTIFICATION)
      // -------------------------------------------------------------
      case 'vision_ar':
        return (
          <MGVisionARScreen
            initialDestination={selectedDestinationItem.name}
            onBack={goBack}
            onNavigateTo3DMap={(dest) => {
              const matched = destinations.find((d) => d.name.toLowerCase().includes(dest.toLowerCase()));
              if (matched) {
                setSelectedDestinationItem(matched);
              }
              navigateTo('route_map');
            }}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="py-8 px-4 flex flex-col items-center justify-center space-y-8 max-w-7xl mx-auto w-full">
      {/* Top Header Banner matching the prototype poster header */}
      <div className="text-center max-w-4xl space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-xs font-bold shadow-lg shadow-cyan-950/50">
          <Plane className="w-4 h-4 transform -rotate-45 animate-pulse" />
          <span>MG TRAVELS • AI-BASED PERSONALIZED TRAVEL RECOMMENDATION SYSTEM</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          Explore • Plan • Experience • Repeat
        </h1>
        <p className="text-sm text-cyan-300/90 font-medium">
          "Not just trips, Memories for life" • Your Next Journey Powered by AI
        </p>

        {/* View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setViewMode('interactive')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'interactive'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-900/40 border border-cyan-400/40'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/80'
            }`}
          >
            <span>📱 Interactive Android Phone (15 Screens)</span>
          </button>

          <button
            onClick={() => setViewMode('poster')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'poster'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-900/40 border border-cyan-400/40'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/80'
            }`}
          >
            <span>🖼️ Full 15-Screen Poster Showcase</span>
          </button>

          <button
            onClick={() => setViewMode('code')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'code'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-900/40 border border-cyan-400/40'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/80'
            }`}
          >
            <Code className="w-3.5 h-3.5 text-cyan-400" />
            <span>Native Kotlin & Flask Source Code</span>
          </button>

          <a
            href="/api/download-project"
            download="mg-travels-ai.zip"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-950/40 cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Project ZIP</span>
          </a>
        </div>
      </div>

      {/* ============================================================= */}
      {/* MODE 1: INTERACTIVE MOBILE CHASSIS WITH SCREEN QUICK-SWITCHER */}
      {/* ============================================================= */}
      {viewMode === 'interactive' && (
        <div className="w-full flex flex-col items-center space-y-6">
          {/* Quick-Jump Screen Navigator Bar */}
          <div className="w-full max-w-4xl p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-xl space-y-2">
            <div className="flex items-center justify-between px-2 text-xs text-slate-400 font-bold">
              <span className="flex items-center gap-1.5 text-cyan-400">
                <Layers className="w-3.5 h-3.5" /> Tap any screen to view in phone:
              </span>
              <button
                onClick={() => setShowNetworkLogs(!showNetworkLogs)}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Activity className="w-3 h-3 text-emerald-400" />
                <span>{showNetworkLogs ? 'Hide Retrofit Logs' : 'View Retrofit Client Logs'}</span>
              </button>
            </div>

            {/* Horizontal Screen Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {screenList.map((s) => (
                <button
                  key={s.id}
                  onClick={() => navigateTo(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    currentScreen === s.id
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-900/40 border border-cyan-400/40 scale-105'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-slate-950/60 flex items-center justify-center text-[9px]">
                    {s.number}
                  </span>
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Retrofit Simulation Logs Drawer */}
          {showNetworkLogs && (
            <div className="w-full max-w-md bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between text-slate-400 font-bold">
                <span>Retrofit HTTP Client Trace</span>
                <span className="text-emerald-400">Base: http://10.0.2.2:5000</span>
              </div>
              <div className="space-y-1">
                {mockLogs.map((log, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                    <span className="text-cyan-400 font-bold">{log.method}</span>
                    <span className="text-slate-300">{log.endpoint}</span>
                    <span className="text-emerald-400">{log.status} OK</span>
                    <span className="text-slate-500">{log.latency}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* External Navigation Control Ribbon */}
          <div className="w-full max-w-md flex flex-col gap-2 p-3 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              {/* Return Button */}
              <button
                onClick={goBack}
                disabled={screenHistory.length === 0 && currentScreen === 'home'}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-md ${
                  screenHistory.length > 0 || currentScreen !== 'home'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-900/40 active:scale-95'
                    : 'bg-slate-800/60 text-slate-500 cursor-not-allowed border border-slate-800'
                }`}
                title="Return to previous screen"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return</span>
                {screenHistory.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-slate-950/60 text-[9px] flex items-center justify-center font-bold text-cyan-300">
                    {screenHistory.length}
                  </span>
                )}
              </button>

              {/* Home Button */}
              <button
                onClick={goToHome}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                  currentScreen === 'home'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700 active:scale-95'
                }`}
                title="Go to Home Screen"
              >
                <Compass className="w-3 h-3 text-cyan-400" />
                <span>Home</span>
              </button>

              {/* Forward Button */}
              <button
                onClick={goForward}
                disabled={forwardHistory.length === 0}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  forwardHistory.length > 0
                    ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700 cursor-pointer active:scale-95'
                    : 'bg-slate-800/40 text-slate-600 border-slate-800/50 cursor-not-allowed'
                }`}
                title="Forward in history"
              >
                <span>Forward</span>
                {forwardHistory.length > 0 && (
                  <span className="text-[9px] text-cyan-400">({forwardHistory.length})</span>
                )}
              </button>

              {/* Recents Multitasking Toggle */}
              <button
                onClick={() => setIsRecentAppsOpen(!isRecentAppsOpen)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  isRecentAppsOpen
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                    : 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700'
                }`}
                title="Recent Screens Switcher"
              >
                <History className="w-3 h-3" />
                <span>Tasks</span>
              </button>

              {/* Nav System Switcher (Buttons vs Gesture) */}
              <button
                onClick={() => setNavBarType(navBarType === 'buttons' ? 'gesture' : 'buttons')}
                className="px-2 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-[10px] font-bold text-slate-300 border border-slate-700/80 cursor-pointer transition-colors"
                title="Switch between Android 3-Button Nav and Gesture Bar"
              >
                {navBarType === 'buttons' ? '3-Button' : 'Gesture'}
              </button>
            </div>

            {/* Breadcrumb Path Trail */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-[10px] text-slate-400 pt-0.5 border-t border-slate-800/80">
              <span className="text-slate-500 font-bold shrink-0">Path:</span>
              <button
                onClick={goToHome}
                className={`px-1.5 py-0.5 rounded hover:text-white cursor-pointer ${
                  currentScreen === 'home' ? 'text-cyan-400 font-bold' : ''
                }`}
              >
                Home
              </button>
              {screenHistory.slice(-3).map((s, idx) => (
                <React.Fragment key={idx}>
                  <span className="text-slate-600">›</span>
                  <button
                    onClick={() => navigateTo(s)}
                    className="px-1.5 py-0.5 rounded text-slate-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap capitalize"
                  >
                    {s.replace('_', ' ')}
                  </button>
                </React.Fragment>
              ))}
              {currentScreen !== 'home' && (
                <>
                  <span className="text-slate-600">›</span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold whitespace-nowrap capitalize border border-cyan-500/30">
                    {currentScreen.replace('_', ' ')}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Phone Mockup Frame */}
          <div className="relative w-[360px] h-[720px] bg-slate-950 rounded-[44px] border-[10px] border-slate-800 shadow-2xl overflow-hidden flex flex-col ring-1 ring-slate-700">
            {/* Punch-hole camera & speaker */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4.5 bg-black rounded-full z-50 flex items-center justify-center pointer-events-none">
              <div className="w-3 h-3 rounded-full bg-slate-900 border border-slate-800" />
            </div>

            {/* Android Status Bar */}
            <div className="h-7 px-6 pt-1 flex items-center justify-between text-[10px] font-bold text-slate-300 z-40 bg-slate-950/85 backdrop-blur-md shrink-0 select-none">
              <span>09:41</span>
              <div className="flex items-center gap-1.5">
                <Signal className="w-3 h-3" />
                <Wifi className="w-3 h-3" />
                <Battery className="w-3.5 h-3.5 text-emerald-400" />
              </div>
            </div>

            {/* Active Screen Content with 60fps Smooth Transitions */}
            <div className="flex-1 overflow-hidden relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentScreen}
                  initial={{ opacity: 0, x: 12, scale: 0.995 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -12, scale: 0.995 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="h-full w-full overflow-hidden"
                >
                  {renderScreen(currentScreen)}
                </motion.div>
              </AnimatePresence>

              {/* Copied Share Toast Notification */}
              {copiedShareAlert && (
                <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full bg-slate-900/95 border border-cyan-500/50 text-cyan-300 text-[10px] font-bold shadow-xl flex items-center gap-1.5 animate-bounce">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Trip link copied to clipboard!</span>
                </div>
              )}

              {/* Android Task Switcher / Recent Screens Modal */}
              {isRecentAppsOpen && (
                <div className="absolute inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <History className="w-4 h-4 text-cyan-400" />
                      <span>Android Recent Screens</span>
                    </div>
                    <button
                      onClick={() => setIsRecentAppsOpen(false)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-850 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-400 py-2">
                    Tap any screen card to switch immediately:
                  </p>

                  <div className="flex-1 overflow-y-auto space-y-2 pr-1 no-scrollbar">
                    {/* Active Screen Card */}
                    <div
                      onClick={() => setIsRecentAppsOpen(false)}
                      className="p-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/60 flex items-center justify-between cursor-pointer hover:bg-cyan-900/40 transition-colors"
                    >
                      <div>
                        <span className="text-[9px] font-extrabold text-cyan-400 uppercase tracking-wider block">
                          Current Active Screen
                        </span>
                        <p className="text-xs font-bold text-white capitalize">
                          {currentScreen.replace('_', ' ')}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[9px] font-bold">
                        Active
                      </span>
                    </div>

                    {/* History Screen Cards */}
                    {Array.from(new Set<AndroidScreenId>(screenHistory.slice().reverse())).map((s: AndroidScreenId, idx: number) => (
                      <div
                        key={idx}
                        onClick={() => navigateTo(s)}
                        className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between hover:border-slate-700 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-cyan-400 text-[10px] font-bold">
                            {idx + 1}
                          </div>
                          <span className="text-xs font-semibold text-slate-200 capitalize">
                            {s.replace('_', ' ')}
                          </span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    ))}

                    {screenHistory.length === 0 && (
                      <div className="text-center py-8 text-slate-500 text-xs">
                        <p>No earlier screens in navigation history yet.</p>
                        <p className="text-[10px] text-slate-600 mt-1">Navigate across screens to build task stack.</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
                    <button
                      onClick={() => {
                        setScreenHistory([]);
                        setForwardHistory([]);
                        setIsRecentAppsOpen(false);
                      }}
                      className="text-rose-400 hover:text-rose-300 font-bold text-[10px] cursor-pointer"
                    >
                      Clear History
                    </button>
                    <button
                      onClick={() => setIsRecentAppsOpen(false)}
                      className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                    >
                      Return to App
                    </button>
                  </div>
                </div>
              )}

              {/* INTERACTIVE HOTEL BOOKING CONFIRMATION MODAL (SOLID COLOR GLASS UI) */}
              {bookedHotelConfirmation && (
                <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 animate-in fade-in duration-200">
                  <div className="w-full max-w-sm rounded-3xl bg-slate-900/95 backdrop-blur-2xl border border-amber-500/40 p-4 space-y-3 shadow-[0_0_30px_rgba(245,158,11,0.25)] text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="p-1.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          <HotelIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <h4 className="text-xs font-black text-white">Confirm Hotel Reservation</h4>
                          <p className="text-[9px] text-amber-300 font-medium">Instant Confirmation • Pay at Hotel</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setBookedHotelConfirmation(null)}
                        className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="relative h-28 rounded-2xl overflow-hidden border border-slate-800">
                      <img
                        src={bookedHotelConfirmation.imageUrl}
                        alt={bookedHotelConfirmation.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-[8px] font-black uppercase text-amber-300 border border-amber-400/30">
                        {bookedHotelConfirmation.tier} Stay
                      </span>
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                        <p className="text-[11px] font-bold text-white truncate max-w-[180px]">
                          {bookedHotelConfirmation.name}
                        </p>
                        <span className="text-[9px] font-bold text-amber-400 flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          {bookedHotelConfirmation.rating}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[10px] bg-slate-950/70 p-2.5 rounded-2xl border border-slate-800">
                      <div className="flex justify-between text-slate-400">
                        <span>Location:</span>
                        <span className="text-white font-medium truncate max-w-[160px]">{bookedHotelConfirmation.location}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Room Type:</span>
                        <span className="text-cyan-300 font-medium truncate max-w-[160px]">{bookedHotelConfirmation.roomType}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Stay Duration:</span>
                        <span className="text-white font-medium">{selectedDestinationItem.idealDays || 3} Nights</span>
                      </div>
                      <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800">
                        <span>Room Tariff:</span>
                        <span className="text-white">₹{bookedHotelConfirmation.pricePerNight.toLocaleString()} × {selectedDestinationItem.idealDays || 3}N</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Taxes & GST (12%):</span>
                        <span className="text-white">₹{Math.round(bookedHotelConfirmation.pricePerNight * (selectedDestinationItem.idealDays || 3) * 0.12).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-black text-xs pt-1 border-t border-slate-800 text-emerald-400">
                        <span>Total Payable:</span>
                        <span>
                          ₹{Math.round(bookedHotelConfirmation.pricePerNight * (selectedDestinationItem.idealDays || 3) * 1.12).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        onClick={() => setBookedHotelConfirmation(null)}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold border border-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          const hotelName = bookedHotelConfirmation.name;
                          setBookedHotelConfirmation(null);
                          setBookingSuccessToast(`Booking Confirmed for ${hotelName}! Reservation saved.`);
                          setTimeout(() => setBookingSuccessToast(null), 3500);
                        }}
                        className="py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 text-slate-950 font-black text-[10px] cursor-pointer shadow-md active:scale-95 transition-all"
                      >
                        Confirm Booking
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* BOOKING SUCCESS NOTIFICATION TOAST */}
              {bookingSuccessToast && (
                <div className="absolute top-12 left-3 right-3 z-50 p-2.5 rounded-2xl bg-emerald-500/95 backdrop-blur-xl border border-emerald-300 text-slate-950 shadow-2xl flex items-center justify-between animate-in slide-in-from-top-4 duration-300">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-slate-950 shrink-0" />
                    <p className="text-[10px] font-extrabold truncate">{bookingSuccessToast}</p>
                  </div>
                  <button
                    onClick={() => setBookingSuccessToast(null)}
                    className="p-1 text-slate-950 hover:bg-emerald-600/30 rounded-lg cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Android Navigation Bar (3-Button or Gesture Bar) */}
            {navBarType === 'buttons' ? (
              <div className="h-9 bg-slate-950/95 border-t border-slate-900 px-8 flex items-center justify-between text-slate-400 shrink-0 z-40 select-none">
                {/* Back Button (Triangle / Arrow) */}
                <button
                  onClick={goBack}
                  title="Android Back: Return to previous screen"
                  className="w-10 h-7 flex items-center justify-center rounded-lg hover:bg-slate-850 active:scale-90 transition-all text-slate-300 hover:text-cyan-400 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {/* Home Button (Circle) */}
                <button
                  onClick={goToHome}
                  title="Android Home"
                  className="w-10 h-7 flex items-center justify-center rounded-lg hover:bg-slate-850 active:scale-90 transition-all text-slate-300 hover:text-white cursor-pointer"
                >
                  <Circle className="w-3.5 h-3.5 fill-slate-300" />
                </button>

                {/* Recents Button (Square) */}
                <button
                  onClick={() => setIsRecentAppsOpen(!isRecentAppsOpen)}
                  title="Android Recents: View task switcher"
                  className={`w-10 h-7 flex items-center justify-center rounded-lg hover:bg-slate-850 active:scale-90 transition-all cursor-pointer ${
                    isRecentAppsOpen ? 'text-cyan-400 bg-slate-850' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Square className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            ) : (
              /* Android Gesture Bar with click/tap to return */
              <div
                onClick={goBack}
                title="Tap gesture bar to return to previous screen"
                className="h-6 bg-slate-950 flex items-center justify-center shrink-0 cursor-pointer group select-none"
              >
                <div className="w-28 h-1 bg-slate-600 rounded-full group-hover:bg-cyan-400 transition-colors" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 2: FULL 15-SCREEN POSTER SHOWCASE (EXACT REPLICA)       */}
      {/* ============================================================= */}
      {viewMode === 'poster' && (
        <div className="w-full space-y-10">
          <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-center text-xs text-cyan-300">
            Showing all 15 native Jetpack Compose Material 3 screens side-by-side matching the uploaded reference infographic poster!
          </div>

          {/* Row 1: Screens 1 to 7 */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider pl-2 border-l-4 border-cyan-400">
              Screens 1 – 7: Launch, Authentication, Dashboard & Planning
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
              {screenList.slice(0, 7).map((s) => (
                <div key={s.id} className="flex flex-col items-center space-y-2">
                  <div className="text-center">
                    <p className="text-xs font-bold text-white">
                      {s.number}. {s.name.replace(' Screen', '')}
                    </p>
                    <p className="text-[10px] text-slate-400">{s.tag}</p>
                  </div>
                  <div className="w-[200px] h-[400px] bg-slate-950 rounded-[28px] border-[6px] border-slate-800 shadow-xl overflow-hidden flex flex-col scale-95 hover:scale-100 transition-transform">
                    {/* Status Bar */}
                    <div className="h-5 px-3 pt-1 flex items-center justify-between text-[8px] font-bold text-slate-400 bg-slate-950/80 shrink-0">
                      <span>09:41</span>
                      <div className="flex items-center gap-1">
                        <Signal className="w-2.5 h-2.5" />
                        <Wifi className="w-2.5 h-2.5" />
                      </div>
                    </div>
                    <div className="flex-1 overflow-hidden scale-85 origin-top-left w-[117%] h-[117%]">
                      {renderScreen(s.id, true)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Row 2: Screens 8 to 15 */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider pl-2 border-l-4 border-cyan-400">
              Screens 8 – 15: Budget, Live Services, Maps, Assistant & Account
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
              {screenList.slice(7).map((s) => (
                <div key={s.id} className="flex flex-col items-center space-y-2">
                  <div className="text-center">
                    <p className="text-xs font-bold text-white truncate max-w-[190px]">
                      {s.number}. {s.name.replace(' Screen', '')}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate max-w-[190px]">{s.tag}</p>
                  </div>
                  <div className="w-[185px] h-[390px] bg-slate-950 rounded-[28px] border-[6px] border-slate-800 shadow-xl overflow-hidden flex flex-col scale-95 hover:scale-100 transition-transform">
                    {/* Status Bar */}
                    <div className="h-5 px-3 pt-1 flex items-center justify-between text-[8px] font-bold text-slate-400 bg-slate-950/80 shrink-0">
                      <span>09:41</span>
                      <div className="flex items-center gap-1">
                        <Signal className="w-2.5 h-2.5" />
                        <Wifi className="w-2.5 h-2.5" />
                      </div>
                    </div>
                    <div className="flex-1 overflow-hidden scale-80 origin-top-left w-[125%] h-[125%]">
                      {renderScreen(s.id, true)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 3: NATIVE ANDROID & FLASK SOURCE CODE VIEWER           */}
      {/* ============================================================= */}
      {viewMode === 'code' && (
        <div className="w-full max-w-5xl space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {ANDROID_SOURCE_FILES.map((file, idx) => (
                <button
                  key={file.filename}
                  onClick={() => setSelectedCodeIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    selectedCodeIndex === idx
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {file.filename}
                </button>
              ))}
            </div>

            <button
              onClick={copyCode}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied!' : 'Copy File'}</span>
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-white">{ANDROID_SOURCE_FILES[selectedCodeIndex].filename}</p>
              <p className="text-slate-400 text-[11px]">{ANDROID_SOURCE_FILES[selectedCodeIndex].description}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 font-extrabold text-[10px]">
              {ANDROID_SOURCE_FILES[selectedCodeIndex].category}
            </span>
          </div>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-[500px]">
            <pre>{ANDROID_SOURCE_FILES[selectedCodeIndex].code}</pre>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* BOTTOM POSTER ARCHITECTURE, ALGORITHMS & INTEGRATION SHOWCASE */}
      {/* ============================================================= */}
      <div className="w-full max-w-7xl pt-8 border-t border-slate-800/80 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: System Architecture */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              <span>System Architecture</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-emerald-400">📱</span>
                <div>
                  <p className="font-bold text-white">Android App</p>
                  <p className="text-[10px] text-slate-400">Kotlin + Jetpack Compose</p>
                </div>
              </div>
              <div className="text-center text-[10px] text-cyan-400 font-mono">↕ REST API (Retrofit) ↕</div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-blue-400">🐍</span>
                <div>
                  <p className="font-bold text-white">Flask Backend</p>
                  <p className="text-[10px] text-slate-400">Python Services + JWT Auth</p>
                </div>
              </div>
              <div className="text-center text-[10px] text-cyan-400 font-mono">↕ SQL Connection ↕</div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-amber-400">🗄️</span>
                <div>
                  <p className="font-bold text-white">MySQL Database</p>
                  <p className="text-[10px] text-slate-400">Users, Trips & Stays Schema</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: AI / ML Algorithms Used */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>AI / ML Algorithms Used</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Content-Based Filtering</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Cosine Similarity Vectors</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Collaborative Filtering</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Weighted Scoring Formula</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Rule-Based Budget & Climate Filter</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>RAG (Retrieval-Augmented Generation)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>LLM for Travel Assistant</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Graph TSP for Route Optimization</span>
              </li>
            </ul>
          </div>

          {/* Card 3: External Integrations */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
              <ExternalLink className="w-4 h-4" />
              <span>External Integrations</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-red-400 font-bold text-sm">G</span>
                <div>
                  <p className="font-bold text-white">Google OAuth</p>
                  <p className="text-[10px] text-slate-400">Credential Manager Sign-In</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-emerald-400">📍</span>
                <div>
                  <p className="font-bold text-white">Google Maps / Places</p>
                  <p className="text-[10px] text-slate-400">Live Maps & Geocoding</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-cyan-400">⛅</span>
                <div>
                  <p className="font-bold text-white">Weather API</p>
                  <p className="text-[10px] text-slate-400">Real-time forecasts & rain metrics</p>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2">
                <span className="text-purple-400">✨</span>
                <div>
                  <p className="font-bold text-white">LLM API (Gemini / RAG)</p>
                  <p className="text-[10px] text-slate-400">Smart itineraries & conversational chat</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Project Highlights */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>Project Highlights</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Modern Android UI (Jetpack Compose)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>AI Powered Recommendations</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Complete Travel Planning</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Real-time Weather & Maps</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Hotel & Attraction Information</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>AI Travel Assistant (RAG + LLM)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>User Profiles & Saved Trips</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Brand Banner */}
        <div className="p-4 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg">
              <Plane className="w-5 h-5 transform -rotate-45" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">Travel Smarter with MG TRAVELS</p>
              <p className="text-xs text-slate-400">Explore • Plan • Experience • Repeat</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToHome()}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Launch Android App
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

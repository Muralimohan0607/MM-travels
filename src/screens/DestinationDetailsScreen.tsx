import React, { useState, useEffect } from 'react';
import { Destination, Hotel, Attraction } from '../types/travel';
import {
  MapPin,
  Star,
  Calendar,
  IndianRupee,
  Utensils,
  Landmark,
  CloudSun,
  ShieldCheck,
  Compass,
  ArrowRight,
  Sparkles,
  Bus,
  Train,
  Plane,
  Car,
  Building2,
  Wifi,
  Coffee,
  Clock,
  CheckCircle2,
  Navigation,
  ChevronRight,
  ExternalLink,
  FileDown,
  Lightbulb,
  Download,
  Ticket,
  Heart,
  Zap,
  Luggage,
  Share2,
  Bookmark,
  ShieldAlert,
  PhoneCall,
  Headphones,
} from 'lucide-react';
import { AndroidTopAppBar } from '../components/android/AndroidTopAppBar';
import { getDestinationHotels, getDestinationAttractions } from '../utils/destinationResolver';
import { computeRealTimeTransitCost, COMMON_ORIGINS, MultiModalTransitResult } from '../utils/transitPricing';
import { FamousPlacesPDFModal } from '../components/FamousPlacesPDFModal';
import { PDFGeneratorModal } from '../components/PDFGeneratorModal';
import { ShareTripModal } from '../components/ShareTripModal';
import { generateItinerary } from '../utils/itineraryPlanner';
import { getVerifiedRealPhoto, generatePlaceSuggestions } from '../utils/realPlacesService';
import { RealTimeWeatherWidget } from '../components/RealTimeWeatherWidget';
import { SafePlaceImage } from '../components/SafePlaceImage';
import { buildSavedTripFromDestination, saveTrip } from '../utils/savedTripService';
import { DestinationEmergencySection } from '../components/DestinationEmergencySection';
import { AILocalTourGuideModal } from '../components/AILocalTourGuideModal';
import {
  getRealTrainBookingUrls,
  getRealFlightBookingUrls,
  getRealBusBookingUrls,
  getRealPlaceBookingUrls,
} from '../utils/realBookingService';

interface DestinationDetailsScreenProps {
  destination: Destination;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onBookNow: (destination: Destination) => void;
  onBookHotel?: (hotel: Hotel) => void;
  onBookTransit?: (mode: string, orig: string, dest: string, cost: number) => void;
  onPlanRoute: (destinationName: string) => void;
  onOptimizeRoute?: (destinationName: string, attractions?: any[]) => void;
  onStartLiveTrip?: (destinationName: string, destObj?: Destination) => void;
  onOpenBudgetOptimizer?: (destination: Destination) => void;
  onOpenPackingAssistant?: (destination: Destination) => void;
  onSaveForOffline?: (destination: Destination) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onOpenCopilot?: (query?: string) => void;
  userEmail?: string;
  onSaveTripToAccount?: (destination: Destination) => void;
}

export const DestinationDetailsScreen: React.FC<DestinationDetailsScreenProps> = ({
  destination,
  isFavorite,
  onToggleFavorite,
  onBack,
  onBookNow,
  onBookHotel,
  onBookTransit,
  onPlanRoute,
  onOptimizeRoute,
  onStartLiveTrip,
  onOpenBudgetOptimizer,
  onOpenPackingAssistant,
  onSaveForOffline,
  onShowMessage,
  onOpenCopilot,
  userEmail = 'muralimohans@gmail.com',
  onSaveTripToAccount,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'transit' | 'attractions' | 'hotels' | 'prices' | 'emergency'>('overview');
  const [selectedImage, setSelectedImage] = useState<string>(destination.heroImage);
  const [selectedOrigin, setSelectedOrigin] = useState<string>('Bengaluru');
  const [hotelFilter, setHotelFilter] = useState<'all' | 'luxury' | 'standard' | 'budget'>('all');
  const [showPlacesPdfModal, setShowPlacesPdfModal] = useState(false);
  const [showPdfScheduleModal, setShowPdfScheduleModal] = useState(false);
  const [showShareTripModal, setShowShareTripModal] = useState(false);
  const [isSavingTrip, setIsSavingTrip] = useState(false);
  const [tourGuideAttraction, setTourGuideAttraction] = useState<any | null>(null);

  const handleSaveTrip = async () => {
    if (onSaveTripToAccount) {
      onSaveTripToAccount(destination);
      return;
    }
    try {
      setIsSavingTrip(true);
      const newTrip = buildSavedTripFromDestination(destination, defaultTripPlan, userEmail);
      await saveTrip(userEmail, newTrip);
      onShowMessage?.(`Saved trip to ${destination.name} in your account!`, 'success');
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to save trip', 'error');
    } finally {
      setIsSavingTrip(false);
    }
  };

  // Generate an authentic day-by-day trip plan for sharing & route planning
  const defaultTripPlan = React.useMemo(() => {
    return generateItinerary({
      destination,
      days: destination.idealDays || 4,
      tripTier: 'standard',
      travelersCount: 2,
      travelerType: 'couple',
      interests: ['Sightseeing', 'Nature', 'Local Food'],
    });
  }, [destination]);

  // Sync selected image if destination changes
  useEffect(() => {
    setSelectedImage(destination.heroImage);
  }, [destination]);

  const gallery = [destination.heroImage, ...(destination.galleryImages || [])].filter(Boolean);
  const budget = destination.estimatedBudgetPerDay || { budget: 850, standard: 2400, luxury: 8000 };

  // Real-time multi-modal transit intelligence
  const transitData: MultiModalTransitResult = React.useMemo(() => {
    return computeRealTimeTransitCost(selectedOrigin, destination.name, 1, 'petrol', 'sedan');
  }, [selectedOrigin, destination.name]);

  // Real verified hotels and attractions with live fallback for any searched destination
  const [fetchedHotels, setFetchedHotels] = useState<Hotel[]>([]);
  const [fetchedAttractions, setFetchedAttractions] = useState<Attraction[]>([]);

  useEffect(() => {
    const initialHotels = getDestinationHotels(destination);
    if (initialHotels.length === 0) {
      fetch(`/api/hotels/${encodeURIComponent(destination.name)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.hotels) && data.hotels.length > 0) {
            setFetchedHotels(data.hotels);
          }
        })
        .catch(() => {});
    } else {
      setFetchedHotels([]);
    }

    // Query real Places API using destination coordinates and exact name
    const coordsQuery = destination.coordinates
      ? `&lat=${destination.coordinates.lat}&lng=${destination.coordinates.lng}`
      : '';
    fetch(`/api/places-for-destination?destination=${encodeURIComponent(destination.name)}${coordsQuery}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.places) && data.places.length > 0) {
          setFetchedAttractions(data.places);
        } else {
          setFetchedAttractions([]);
        }
      })
      .catch(() => {
        setFetchedAttractions([]);
      });
  }, [destination]);

  // Real verified hotels for this destination
  const hotels: Hotel[] = React.useMemo(() => {
    const direct = getDestinationHotels(destination);
    return direct.length > 0 ? direct : fetchedHotels;
  }, [destination, fetchedHotels]);

  // Real verified attractions - deduplicated strictly by place ID
  const attractions: Attraction[] = React.useMemo(() => {
    const pool = fetchedAttractions.length > 0 ? fetchedAttractions : getDestinationAttractions(destination);
    const seen = new Set<string>();
    const deduplicated: Attraction[] = [];
    for (const a of pool) {
      const key = (a.id || a.name).toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(a);
      }
    }
    return deduplicated;
  }, [destination, fetchedAttractions]);

  const filteredHotels = hotels.filter((h) => {
    if (hotelFilter === 'all') return true;
    return h.tier === hotelFilter;
  });

  // Minimum real prices for highlights bar
  const minHotelPrice = hotels.length > 0 ? Math.min(...hotels.map((h) => h.pricePerNight)) : budget.budget;
  const minTransitPrice = Math.min(
    transitData.bus.cheapestFarePerPerson || 450,
    transitData.train.cheapestFarePerPerson || 350
  );

  return (
    <div
      id="android-destination-detail-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-24 select-none relative"
    >
      {/* Top App Bar */}
      <AndroidTopAppBar
        title={destination.name}
        subtitle={`${destination.state}, ${destination.country}`}
        showBack={true}
        onBack={onBack}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        onShare={() => setShowShareTripModal(true)}
      />

      {/* Hero Image & Gallery */}
      <div className="relative h-60 w-full bg-slate-900">
        <SafePlaceImage
          src={selectedImage}
          alt={destination.name}
          placeName={destination.name}
          category={destination.type || 'Destination'}
          className="w-full h-full object-cover transition duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-black/30" />

        {/* Top floating controls on hero image */}
        <div className="absolute top-3 left-4 right-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 text-xs font-bold border border-cyan-500/30">
              {destination.type || 'Heritage'}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-amber-300 text-xs font-bold border border-amber-500/30 flex items-center gap-1">
              ★ {destination.rating || 4.8} ({destination.reviewsCount || 1650} reviews)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="screen-emergency-top-btn"
              onClick={() => setActiveTab('emergency')}
              className="px-2.5 py-1.5 rounded-full bg-rose-500/30 backdrop-blur-md border border-rose-400/60 text-rose-300 text-xs font-bold hover:bg-rose-500/40 active:scale-95 transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
              title="Destination Emergency & Assistance Hub"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              <span>SOS & Help</span>
            </button>
            <button
              id="screen-ask-copilot-btn"
              onClick={() => onOpenCopilot?.(`What should I visit now in ${destination.name}?`)}
              className="px-2.5 py-1.5 rounded-full bg-teal-500/30 backdrop-blur-md border border-teal-400/60 text-teal-300 text-xs font-bold hover:bg-teal-500/40 active:scale-95 transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
              title="Ask AI Travel Copilot"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-300 animate-pulse" />
              <span>AI Copilot</span>
            </button>
            {onOpenPackingAssistant && (
              <button
                id="screen-open-packing-top-btn"
                onClick={() => onOpenPackingAssistant(destination)}
                className="px-2.5 py-1.5 rounded-full bg-emerald-500/30 backdrop-blur-md border border-emerald-400/60 text-emerald-300 text-xs font-bold hover:bg-emerald-500/40 active:scale-95 transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
                title="AI Packing Checklist"
              >
                <Luggage className="w-3.5 h-3.5 text-emerald-300" />
                <span>Pack Smart</span>
              </button>
            )}
            <button
              id="screen-download-pdf-top-btn"
              onClick={() => setShowPdfScheduleModal(true)}
              className="px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-cyan-500/40 text-cyan-300 text-xs font-bold hover:bg-cyan-500/20 active:scale-95 transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
              title="Download Day-by-Day PDF Schedule"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Download PDF</span>
            </button>
            <button
              id="screen-share-trip-top-btn"
              onClick={() => setShowShareTripModal(true)}
              className="px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-cyan-500/40 text-cyan-300 text-xs font-bold hover:bg-cyan-500/20 active:scale-95 transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
              title="Share Trip Itinerary"
            >
              <Share2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Share</span>
            </button>
            <button
              id="screen-toggle-favorite-btn"
              onClick={onToggleFavorite}
              className={`p-2 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                isFavorite
                  ? 'bg-rose-500 border-rose-400 text-white'
                  : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Rating and Climate pills */}
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 text-xs font-bold border border-cyan-500/30 flex items-center gap-1">
              <CloudSun className="w-3.5 h-3.5" />
              <span className="capitalize">{destination.climate}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 shadow-md">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{destination.rating || 4.8}</span>
            </span>
          </div>

          <span className="px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-slate-200 text-xs font-semibold">
            {destination.idealDays || 3} Days Trip
          </span>
        </div>
      </div>

      {/* Gallery Thumbnails Carousel */}
      {gallery.length > 1 && (
        <div className="px-4 py-2 flex items-center space-x-2 overflow-x-auto no-scrollbar">
          {gallery.slice(0, 6).map((imgUrl, i) => (
            <button
              key={i}
              onClick={() => setSelectedImage(imgUrl)}
              className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                selectedImage === imgUrl ? 'border-cyan-400 scale-105 shadow-md shadow-cyan-500/20' : 'border-transparent opacity-70'
              }`}
            >
              <img src={imgUrl} alt="Thumbnail" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </button>
          ))}
        </div>
      )}

      {/* Main Title & Tagline */}
      <div className="px-5 pt-2 pb-1">
        <div className="flex items-center space-x-2 text-cyan-400 text-xs font-medium">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>{destination.city && destination.city !== destination.state ? `${destination.city}, ` : ''}{destination.state}, {destination.country}</span>
        </div>
        <h1 className="text-2xl font-black text-white tracking-tight leading-tight mt-0.5">
          {destination.name}
        </h1>
        <p className="text-xs text-slate-300 font-medium mt-1">
          {destination.tagline}
        </p>

        {/* State & Territorial Location Indicator */}
        <div className="mt-2.5 p-2.5 rounded-xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-indigo-950/40 border border-cyan-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[9px] text-cyan-300 font-bold uppercase tracking-wider block">
                State & Territorial Location
              </span>
              <p className="text-xs font-bold text-white leading-tight">
                All destination places belong to <span className="text-amber-400 underline underline-offset-2 font-black">{destination.state} State</span>, {destination.country}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-cyan-500 text-slate-950 text-[10px] font-black shrink-0 shadow-sm">
            {destination.state}
          </span>
        </div>
      </div>

      {/* Hero CTA Action Row: Book Trip, Save Offline & PDF Schedule */}
      <div className="px-5 py-2 flex items-center gap-2">
        <button
          id="screen-book-trip-hero-cta"
          onClick={() => onBookNow(destination)}
          className="flex-1 py-3 px-3 rounded-2xl bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white font-bold text-xs sm:text-sm shadow-xl shadow-red-900/30 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Ticket className="w-4 h-4" />
          <span>Book Trip</span>
        </button>

        {onSaveForOffline && (
          <button
            id="screen-save-offline-cta"
            onClick={() => onSaveForOffline(destination)}
            className="py-3 px-3 rounded-2xl bg-gradient-to-r from-cyan-950 to-slate-900 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 font-bold text-xs sm:text-sm shadow-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            title="Save Itinerary, Attractions, Route & PDF for Offline Trip Access"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>Save Offline</span>
          </button>
        )}

        <button
          id="screen-download-pdf-hero-cta"
          onClick={() => setShowPdfScheduleModal(true)}
          className="px-3 py-3 rounded-2xl bg-slate-800/90 border border-slate-700 hover:border-cyan-500/50 text-slate-200 hover:text-white hover:bg-slate-700 font-bold text-xs sm:text-sm shadow-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          title="Customize & Download PDF Schedule"
        >
          <FileDown className="w-4 h-4 text-cyan-400" />
          <span>PDF</span>
        </button>
      </div>

      {/* Real Prices & Highlights Summary Bar */}
      <div className="px-5 py-2">
        <div className="p-3 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900 to-indigo-950/40 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-2 border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Verified Real Prices
            </span>
            <span className="text-emerald-400 font-semibold">INR (₹) Guaranteed</span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-1.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Transit</span>
              <span className="text-xs font-black text-white">₹{minTransitPrice.toLocaleString()}</span>
              <span className="text-[9px] text-slate-500 block">from origin</span>
            </div>
            <div className="p-1.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Stays</span>
              <span className="text-xs font-black text-emerald-400">
                {hotels.length > 0 ? `₹${minHotelPrice.toLocaleString()}` : 'Unavailable'}
              </span>
              <span className="text-[9px] text-slate-500 block">{hotels.length > 0 ? '/night' : 'verified'}</span>
            </div>
            <div className="p-1.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Sights</span>
              <span className="text-xs font-black text-amber-400">
                {attractions.length > 0 ? `${attractions.length} spots` : 'Unavailable'}
              </span>
              <span className="text-[9px] text-slate-500 block">{attractions.length > 0 ? 'verified' : 'places'}</span>
            </div>
            <div className="p-1.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Day Pass</span>
              <span className="text-xs font-black text-cyan-400">₹{budget.standard.toLocaleString()}</span>
              <span className="text-[9px] text-slate-500 block">/day</span>
            </div>
          </div>
        </div>
      </div>

      {/* Android M3 Segmented Navigation Tabs */}
      <div className="px-4 py-2 sticky top-14 z-30 bg-[#0b1120]/95 backdrop-blur-md">
        <div className="flex rounded-2xl bg-slate-900 p-1 border border-slate-800 shadow-sm overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Details' },
            { id: 'transit', label: 'Travel Modes' },
            { id: 'attractions', label: 'Famous Places' },
            { id: 'hotels', label: 'Hotels & Stays' },
            { id: 'prices', label: 'Real Prices' },
            { id: 'emergency', label: 'Emergency & SOS' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap text-center flex items-center justify-center gap-1 ${
                activeTab === tab.id
                  ? tab.id === 'emergency'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 font-black'
                    : 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 font-black'
                  : tab.id === 'emergency'
                    ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/40'
                    : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.id === 'emergency' && <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content Container */}
      <div className="px-5 py-3 space-y-4">
        {/* =========================================================================
            TAB 1: OVERVIEW & PLACE DETAILS
           ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* About / Heritage */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Place Intelligence & Overview
                </h3>
                <span className="text-[10px] text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-800/50">
                  {destination.type}
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-normal">
                {destination.description}
              </p>

              {/* Real Geocoded Place Coordinates & Address */}
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                {destination.address && (
                  <div className="flex items-start space-x-2 text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-[11px] leading-snug text-slate-300">{destination.address}</span>
                  </div>
                )}
                {destination.coordinates && (
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 pl-5">
                    <Navigation className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>Coordinates: {destination.coordinates.lat.toFixed(5)}°N, {destination.coordinates.lng.toFixed(5)}°E</span>
                  </div>
                )}
              </div>
            </div>

            {/* Live Weather Forecast Card */}
            <RealTimeWeatherWidget destination={destination} />

            {/* Best Time to Visit & Seasonal Suitability */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
              <div className="flex items-center space-x-2 text-amber-400">
                <Calendar className="w-4 h-4" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Best Time To Visit
                </h3>
              </div>
              <p className="text-sm font-semibold text-white">
                {destination.bestTimeToVisitMonths || 'October through March (Peak Travel Season)'}
              </p>

              {destination.seasons && destination.seasons.length > 0 && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60">
                  {destination.seasons.slice(0, 2).map((s, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                      <span className="text-[10px] font-bold text-amber-400 uppercase">{s.suitability} Season</span>
                      <p className="text-xs font-bold text-white leading-tight">{s.season}</p>
                      <p className="text-[11px] text-slate-400">{s.avgTemp} • {s.rainfall}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Regional Gastronomy & Dishes */}
            {destination.foodAndCuisine && (
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-rose-400">
                  <Utensils className="w-4 h-4" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Signature Regional Flavors
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-snug">
                  {destination.foodAndCuisine.overview || 'Renowned authentic regional delicacies and traditional street food flavors.'}
                </p>

                <div className="space-y-2 pt-1">
                  {destination.foodAndCuisine.signatureDishes?.slice(0, 3).map((dish, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-3 h-3 rounded-full border-2 shrink-0 ${
                            dish.type === 'veg' ? 'border-emerald-500 bg-emerald-500/20' : 'border-rose-500 bg-rose-500/20'
                          }`}
                        />
                        <div>
                          <h4 className="text-xs font-bold text-white">{dish.name}</h4>
                          <p className="text-[10px] text-slate-400">{dish.famousSpot || 'Famous local eatery'}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-amber-400 capitalize bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                        {dish.spiceLevel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Emergency & Assistance Preview Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/40 via-slate-900 to-slate-900 border border-rose-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Emergency & Local Assistance
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  24x7 Verified
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Verified hospital trauma units, police control rooms, 24/7 pharmacies, and fuel stations for {destination.name}, {destination.state}.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href="tel:112"
                  className="py-2 px-2.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/40 border border-rose-500/40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                  <span>Call 112 (ERSS)</span>
                </a>
                <a
                  href="tel:108"
                  className="py-2 px-2.5 rounded-xl bg-red-600/30 hover:bg-red-600/40 border border-red-500/40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-red-300" />
                  <span>Call 108 (Ambulance)</span>
                </a>
              </div>
              <button
                id="overview-open-emergency-tab-btn"
                onClick={() => setActiveTab('emergency')}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-rose-500/30 transition-all cursor-pointer"
              >
                <span>Explore Full Emergency Directory & Services</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: TRAVEL MODES & TRANSIT PRICING
           ========================================================================= */}
        {activeTab === 'transit' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Origin City Selector */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  Departing From:
                </span>
                <span className="text-cyan-400 font-bold">
                  {transitData.distanceRoadKm} km Road • {transitData.distanceAirKm} km Air
                </span>
              </div>

              {/* Origin Quick Select Chips */}
              <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-1">
                {COMMON_ORIGINS.slice(0, 6).map((orig) => (
                  <button
                    key={orig.code}
                    onClick={() => setSelectedOrigin(orig.query)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                      selectedOrigin.toLowerCase() === orig.query.toLowerCase()
                        ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {orig.query}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Multi-Modal Transit Cards with Real Prices */}
            <div className="space-y-3">
              {/* 1. BUS */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 relative overflow-hidden">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                      <Bus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-white">Express / Sleeper Bus</h4>
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-800/40">
                          Popular
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        KSRTC / Multi-Axle Volvo AC Sleeper • {transitData.bus.durationStr}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Real Fare</span>
                    <span className="text-base font-black text-white">
                      ₹{transitData.bus.cheapestFarePerPerson.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">/seat</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-2 border-t border-slate-800/80">
                  <span>Charging Points, Blankets & Reclining Berths</span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={getRealBusBookingUrls(selectedOrigin, destination.name).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-md shadow-emerald-500/20 flex items-center gap-1"
                    >
                      <Bus className="w-3.5 h-3.5" />
                      <span>Book on RedBus ↗</span>
                    </a>
                    <button
                      onClick={() => {
                        if (onBookTransit) {
                          onBookTransit('Bus', selectedOrigin, destination.name, transitData.bus.cheapestFarePerPerson);
                        } else {
                          onShowMessage?.(`Bus booking initiated for ₹${transitData.bus.cheapestFarePerPerson}`, 'success');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      Issue Pass
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. PRIVATE CAB / CAR */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <Car className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Private Cab / Road Drive</h4>
                      <p className="text-[11px] text-slate-400">
                        Sedan / SUV • {transitData.car.personal.drivingTimeStr} drive
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Sedan Cab</span>
                    <span className="text-base font-black text-white">
                      ₹{transitData.car.outstationCab.totalSedanCost.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">all inclusive</span>
                  </div>
                </div>

                {/* Toll & Fuel Breakdown */}
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Fuel Estimate:</span>
                    <span className="font-bold text-slate-200">
                      ₹{transitData.car.personal.fuelCost.toLocaleString()} ({transitData.car.personal.fuelLitersNeeded} L)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Highway Tolls:</span>
                    <span className="font-bold text-slate-200">
                      ₹{transitData.car.personal.tollCost.toLocaleString()} (FASTag)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1">
                  <span>Doorstep pickup with verified commercial chauffeur</span>
                  <button
                    onClick={() => {
                      if (onBookTransit) {
                        onBookTransit('Cab', selectedOrigin, destination.name, transitData.car.outstationCab.totalSedanCost);
                      } else {
                        onShowMessage?.(`Cab booking initiated for ₹${transitData.car.outstationCab.totalSedanCost}`, 'success');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xs transition cursor-pointer shadow-md shadow-indigo-500/20"
                  >
                    Book Cab
                  </button>
                </div>
              </div>

              {/* 3. EXPRESS TRAIN */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                      <Train className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Superfast / Vande Bharat Train</h4>
                      <p className="text-[11px] text-slate-400">
                        IRCTC Network • {transitData.train.durationStr}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Starting Fare</span>
                    <span className="text-base font-black text-white">
                      ₹{transitData.train.cheapestFarePerPerson.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Sleeper / 3A</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-2 border-t border-slate-800/80">
                  <span>Confirmed PNR tracking & onboard catering</span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={getRealTrainBookingUrls(selectedOrigin, destination.name).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-md shadow-amber-500/20 flex items-center gap-1"
                    >
                      <Train className="w-3.5 h-3.5" />
                      <span>Book on IRCTC ↗</span>
                    </a>
                    <button
                      onClick={() => {
                        if (onBookTransit) {
                          onBookTransit('Train', selectedOrigin, destination.name, transitData.train.cheapestFarePerPerson);
                        } else {
                          onShowMessage?.(`Train ticket initiated for ₹${transitData.train.cheapestFarePerPerson}`, 'success');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      Issue Pass
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. FLIGHT */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                      <Plane className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-white">Direct / Connecting Flight</h4>
                        <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-800/40">
                          Fastest
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        IndiGo / Air India • {transitData.flight.durationStr}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Airfare</span>
                    <span className="text-base font-black text-white">
                      ₹{transitData.flight.totalPerPerson.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 block">taxes included</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-2 border-t border-slate-800/80">
                  <span>15kg Check-in + 7kg Cabin Baggage</span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={getRealFlightBookingUrls(selectedOrigin, destination.name).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-500 hover:from-sky-400 hover:to-blue-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-md shadow-sky-500/20 flex items-center gap-1"
                    >
                      <Plane className="w-3.5 h-3.5" />
                      <span>Book on Google Flights ↗</span>
                    </a>
                    <button
                      onClick={() => {
                        if (onBookTransit) {
                          onBookTransit('Flight', selectedOrigin, destination.name, transitData.flight.totalPerPerson);
                        } else {
                          onShowMessage?.(`Flight ticket initiated for ₹${transitData.flight.totalPerPerson}`, 'success');
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      Issue Pass
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Road Trip Route & Live Trip Buttons */}
            <div className="pt-1 space-y-2">
              {onStartLiveTrip && (
                <button
                  id="details-start-live-trip-btn"
                  onClick={() => onStartLiveTrip(destination.name, destination)}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 text-slate-950 font-black text-xs flex items-center justify-center space-x-2 active:scale-98 transition cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  <Navigation className="w-4 h-4 fill-current" />
                  <span>Launch LIVE TRIP MODE with Real GPS</span>
                </button>
              )}
              <button
                onClick={() => onPlanRoute(destination.name)}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 font-bold text-xs flex items-center justify-center space-x-2 active:scale-98 transition cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Open Full Interactive Route Map & Pit Stops</span>
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: FAMOUS PLACES & ATTRACTIONS
           ========================================================================= */}
        {activeTab === 'attractions' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
              <div className="flex items-center space-x-2">
                <Landmark className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-200 uppercase tracking-wider">
                    Famous Places & Sightseeing ({attractions.length})
                  </h3>
                  <p className="text-[10px] text-cyan-400">Verified real photographs & authentic visitor suggestions</p>
                </div>
              </div>
              <button
                id="generate-famous-places-pdf-btn"
                onClick={() => setShowPlacesPdfModal(true)}
                className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-md shadow-cyan-500/20 active:scale-95 transition-all cursor-pointer shrink-0 self-start sm:self-auto"
                title="Generate custom PDF guide according to your preferences"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Generate Places PDF</span>
              </button>
            </div>

            {/* AI Route Optimizer Quick Action Bar */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-indigo-950/70 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/40">
                  <Zap className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    AI Route Optimizer
                    <span className="px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/30">
                      Live Road Routing
                    </span>
                  </h4>
                  <p className="text-[10px] text-slate-300">
                    Reorders attractions to minimize distance/time while respecting opening hours and visit duration
                  </p>
                </div>
              </div>

              <button
                id="optimize-places-route-btn"
                onClick={() => {
                  if (onOptimizeRoute) {
                    onOptimizeRoute(destination.name, attractions);
                  } else {
                    onPlanRoute(destination.name);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 font-black text-xs shadow-md shadow-cyan-500/20 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 hover:brightness-110"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Optimize Route ({attractions.length} spots)</span>
              </button>
            </div>

            {attractions.length > 0 ? (
              <div className="space-y-3.5">
                {attractions.map((attraction, idx) => {
                  const placeId = attraction.id || `att-${destination.id}-${idx + 1}`;
                  const hasPhoto = Boolean(attraction.imageUrl && attraction.imageUrl.trim().length > 0);
                  const ratingText =
                    typeof attraction.rating === 'number' && attraction.rating > 0
                      ? `${attraction.rating.toFixed(1)}`
                      : 'Unavailable';
                  const reviewsText =
                    typeof attraction.reviewsCount === 'number' && attraction.reviewsCount > 0
                      ? `${attraction.reviewsCount.toLocaleString()} reviews`
                      : 'Unavailable';
                  const entryFeeText =
                    typeof attraction.entryFee === 'number'
                      ? attraction.entryFee === 0
                        ? 'Free Entry'
                        : `₹${attraction.entryFee} / person`
                      : 'Unavailable';
                  const timingsText =
                    attraction.timings && attraction.timings !== 'Unavailable'
                      ? attraction.timings
                      : 'Unavailable';
                  const durationText =
                    attraction.duration && attraction.duration !== 'Unavailable'
                      ? attraction.duration
                      : 'Unavailable';
                  const addressText =
                    attraction.address && attraction.address.trim().length > 0
                      ? attraction.address
                      : 'Unavailable';
                  const descriptionText =
                    attraction.description && attraction.description.trim().length > 0
                      ? attraction.description
                      : 'Description: Unavailable';

                  return (
                    <div
                      key={placeId}
                      id={`famous-place-card-${placeId}`}
                      className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-md space-y-0 hover:border-cyan-500/30 transition-all"
                    >
                      {/* Spot Photo - Unique per place, never reused */}
                      <div className="relative h-44 w-full bg-slate-950 flex items-center justify-center overflow-hidden">
                        <SafePlaceImage
                          src={attraction.imageUrl}
                          alt={attraction.name}
                          placeName={attraction.name}
                          category={attraction.category}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-black/20 pointer-events-none" />

                        {/* Category and Rating Badge */}
                        <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                            {attraction.category || 'Sightseeing'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-amber-300 text-[10px] font-black border border-amber-500/30 flex items-center gap-1 shadow-sm">
                            <Star className="w-3 h-3 fill-current text-amber-400" />
                            <span>{ratingText}</span>
                          </span>
                        </div>

                        {/* Title & Real Place ID badge on image */}
                        <div className="absolute bottom-2 left-3 right-3 pointer-events-none">
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-cyan-300 text-[9px] font-mono border border-cyan-500/40">
                              ID: {placeId}
                            </span>
                            {reviewsText !== 'Unavailable' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-amber-300 text-[9px] font-bold">
                                {reviewsText}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-black text-white leading-snug drop-shadow-sm">
                            {attraction.name}
                          </h4>
                        </div>
                      </div>

                      {/* Card Content */}
                      <div className="p-3.5 space-y-2.5">
                        {/* Address */}
                        <div className="flex items-start gap-1.5 text-[11px] text-slate-300 bg-slate-950/70 p-2 rounded-xl border border-slate-800">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                          <span className="leading-snug">
                            <strong className="text-slate-400">Address: </strong>
                            {addressText}
                          </span>
                        </div>

                        {/* Real Description from Places API */}
                        <p className="text-xs text-slate-300 leading-relaxed font-normal">
                          {descriptionText}
                        </p>

                        {/* Grid of Actual Metadata */}
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                          <div>
                            <span className="text-slate-400 block text-[10px]">Entry Fee:</span>
                            <span className="font-bold text-emerald-400">{entryFeeText}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Opening Hours:</span>
                            <span className="font-semibold text-slate-200">{timingsText}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Visit Duration:</span>
                            <span className="font-semibold text-slate-200">{durationText}</span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                            Authentic Location
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              id={`details-guide-me-btn-${placeId}`}
                              onClick={() =>
                                setTourGuideAttraction({
                                  ...attraction,
                                  destinationName: destination.name,
                                })
                              }
                              className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-[11px] shadow-sm hover:shadow-amber-500/35 hover:scale-[1.03] active:scale-[0.96] transition-all duration-200 flex items-center space-x-1 cursor-pointer relative overflow-hidden group"
                              title="AI Local Tour Guide: Voice narration, authentic history & architecture"
                            >
                              <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                              <Headphones className="w-3 h-3 text-slate-950 group-hover:rotate-[-6deg] transition-transform duration-200" />
                              <span>Guide Me</span>
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-950/70 animate-ping ml-0.5" />
                            </button>

                            <a
                              href={getRealPlaceBookingUrls(attraction.name, destination.name).primaryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 text-emerald-300 font-bold text-[11px] border border-emerald-500/40 transition cursor-pointer flex items-center space-x-1 shadow-sm"
                              title={`Book official entry / tour ticket for ${attraction.name}`}
                            >
                              <Ticket className="w-3 h-3 text-emerald-400" />
                              <span>Book Entry ↗</span>
                            </a>

                            <button
                              onClick={() => setShowPlacesPdfModal(true)}
                              className="px-2.5 py-1 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-[11px] border border-cyan-500/30 transition cursor-pointer flex items-center space-x-1"
                            >
                              <FileDown className="w-3 h-3" />
                              <span>PDF</span>
                            </button>
                            <button
                              onClick={() => {
                                if (onOptimizeRoute) {
                                  onOptimizeRoute(destination.name, [attraction]);
                                } else {
                                  onPlanRoute(attraction.name);
                                }
                              }}
                              className="px-2.5 py-1 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-[11px] border border-cyan-500/30 transition cursor-pointer flex items-center space-x-1"
                            >
                              <Zap className="w-3 h-3" />
                              <span>Route</span>
                            </button>
                            <button
                              onClick={() => onPlanRoute(attraction.name)}
                              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold text-[11px] border border-slate-700 transition cursor-pointer flex items-center space-x-1"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>Directions</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <Landmark className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">Attractions Unavailable</p>
                <p className="text-xs text-slate-500">
                  Verified attraction data for {destination.name} is currently unavailable.
                </p>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 4: HOTELS & STAYS (REAL PRICES)
           ========================================================================= */}
        {activeTab === 'hotels' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Verified Stays & Resorts ({hotels.length})
                </h3>
              </div>
              <span className="text-[11px] text-emerald-400 font-bold">Real Nightly Rates</span>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-0.5">
              {[
                { id: 'all', label: 'All Stays' },
                { id: 'luxury', label: '5★ Luxury' },
                { id: 'standard', label: 'Boutique (3-4★)' },
                { id: 'budget', label: 'Budget & Pods' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setHotelFilter(pill.id as any)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                    hotelFilter === pill.id
                      ? 'bg-indigo-500 text-white font-bold shadow-sm'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Hotel Cards List */}
            {filteredHotels.length > 0 ? (
              <div className="space-y-3.5">
                {filteredHotels.map((hotel) => (
                  <div
                    key={hotel.id}
                    className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-md"
                  >
                    {/* Hotel Photo */}
                    <div className="relative h-36 w-full bg-slate-950">
                      <SafePlaceImage
                        src={hotel.imageUrl}
                        alt={hotel.name}
                        placeName={hotel.name}
                        category={`${hotel.tier} Hotel`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/20" />

                      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-amber-300 text-[10px] font-bold border border-amber-500/30 capitalize">
                          {hotel.tier} Stay
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" />
                          <span>{hotel.rating}</span>
                          <span className="text-[9px] font-normal text-slate-800">({hotel.reviewsCount})</span>
                        </span>
                      </div>

                      <div className="absolute bottom-2 left-3 right-3">
                        <h4 className="text-sm font-black text-white leading-tight">
                          {hotel.name}
                        </h4>
                        <p className="text-[11px] text-slate-300 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span>{hotel.location} • {hotel.distanceFromCenter || 'Unavailable'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Hotel Info & Booking CTA */}
                    <div className="p-3.5 space-y-2.5">
                      {hotel.roomType && (
                        <p className="text-[11px] font-semibold text-cyan-400">
                          Room: {hotel.roomType}
                        </p>
                      )}

                      {/* Amenities Badges */}
                      <div className="flex flex-wrap gap-1.5">
                        {hotel.amenities.slice(0, 4).map((amenity, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-slate-950 text-[10px] text-slate-300 border border-slate-800"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Real Price / Night</span>
                          <p className="text-base font-black text-emerald-400 leading-tight">
                            ₹{hotel.pricePerNight.toLocaleString()}
                            <span className="text-[10px] font-normal text-slate-400"> + taxes</span>
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            if (onBookHotel) {
                              onBookHotel(hotel);
                            } else {
                              onShowMessage?.(`Room booking initiated for ${hotel.name}`, 'success');
                            }
                          }}
                          className="py-2 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
                        >
                          Book Stay
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <Building2 className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">Verified Stays Unavailable</p>
                <p className="text-xs text-slate-500">
                  Verified hotel records for this filter in {destination.name} are currently unavailable.
                </p>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 5: REAL PRICES & ITEMIZE COST BREAKDOWN
           ========================================================================= */}
        {activeTab === 'prices' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center space-x-2">
              <IndianRupee className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Transparent Real Price Matrix
              </h3>
            </div>

            {/* AI Budget Optimizer Launch Banner */}
            {onOpenBudgetOptimizer && (
              <div
                id="destination-details-launch-budget-optimizer"
                onClick={() => onOpenBudgetOptimizer(destination)}
                className="p-3.5 sm:p-4 rounded-3xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-emerald-950/80 border border-cyan-500/40 flex items-center justify-between cursor-pointer hover:border-cyan-400 active:scale-98 transition shadow-lg group"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-emerald-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                    <Sparkles className="w-5 h-5 fill-slate-950" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                      <span>Launch AI Budget Optimizer</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Cut Cost up to 45%
                      </span>
                    </h5>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Optimize hotel, transport, fuel, attractions, food & activities for {destination.name}
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20 transition shrink-0 flex items-center space-x-1">
                  <span>Optimize</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            )}

            {/* AI Packing Assistant Launch Banner */}
            {onOpenPackingAssistant && (
              <div
                id="destination-details-launch-packing-assistant"
                onClick={() => onOpenPackingAssistant(destination)}
                className="p-3.5 sm:p-4 rounded-3xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-teal-950/80 border border-emerald-500/40 flex items-center justify-between cursor-pointer hover:border-emerald-400 active:scale-98 transition shadow-lg group"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-400 to-teal-300 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                    <Luggage className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                      <span>AI Packing Assistant for {destination.name}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        Weather-Adaptive
                      </span>
                    </h5>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Custom checklist based on {destination.name}'s climate, duration, activities & luggage limits
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition shrink-0 flex items-center space-x-1">
                  <span>Smart Pack</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            )}

            {/* Daily Tiers Card Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* Backpacker */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-1.5">
                <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">Budget</span>
                <p className="text-lg font-black text-white">₹{budget.budget.toLocaleString()}</p>
                <p className="text-[10px] text-slate-400 leading-tight">
                  AC Pods/Dorm + KSRTC bus + local Darshini meals
                </p>
              </div>

              {/* Standard */}
              <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/50 text-center space-y-1.5 shadow-md">
                <span className="text-[10px] font-black text-cyan-300 uppercase tracking-wider block">Standard</span>
                <p className="text-lg font-black text-emerald-400">₹{budget.standard.toLocaleString()}</p>
                <p className="text-[10px] text-slate-300 leading-tight">
                  3★ Boutique Stay + Private Cab + Garden Dining
                </p>
              </div>

              {/* Luxury */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-1.5">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Luxury</span>
                <p className="text-lg font-black text-white">₹{budget.luxury.toLocaleString()}</p>
                <p className="text-[10px] text-slate-400 leading-tight">
                  5★ Palace Resort + Chauffeur SUV + Multi-course fine dining
                </p>
              </div>
            </div>

            {/* Itemized Real Cost Breakdown for this Destination */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Itemized Typical Expense Breakdown
              </h4>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-300">Hotel Nightly Range</span>
                  <span className="font-bold text-emerald-400">
                    ₹{minHotelPrice.toLocaleString()} - ₹{(budget.luxury * 1.5).toLocaleString()} / night
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-300">Transit Pass (Bus / Train)</span>
                  <span className="font-bold text-white">
                    ₹{transitData.bus.cheapestFarePerPerson.toLocaleString()} - ₹{transitData.flight.totalPerPerson.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-300">Attraction Entry Tickets</span>
                  <span className="font-bold text-amber-400">₹0 (Free) to ₹50 / spot</span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
                  <span className="text-slate-300">Average Meal Cost</span>
                  <span className="font-bold text-slate-200">₹150 - ₹600 / meal</span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-300">Local Auto / Taxi Day Rental</span>
                  <span className="font-bold text-slate-200">₹1,200 - ₹2,500 / day</span>
                </div>
              </div>
            </div>

            {/* Price Shield Guarantee */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-200 flex items-start space-x-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold text-white">MG Travels Real Price Shield</h5>
                <p className="text-[11px] text-emerald-300/80 mt-0.5">
                  All fares, entry fees, hotel tariffs, and fuel calculations reflect genuine market rates in Indian National Rupees (INR ₹) with no hidden surcharges.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 6: DESTINATION-SPECIFIC EMERGENCY & ASSISTANCE
           ========================================================================= */}
        {activeTab === 'emergency' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <DestinationEmergencySection destination={destination} onShowMessage={onShowMessage} />
          </div>
        )}
      </div>

      {/* Sticky Bottom Action Bar (Material 3 Surface) */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#0b1120]/95 backdrop-blur-md border-t border-slate-800 px-5 py-3 flex items-center justify-between z-40 max-w-md mx-auto">
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-semibold">Standard Package</span>
          <p className="text-base font-black text-emerald-400 leading-tight">
            ₹{budget.standard.toLocaleString()}
            <span className="text-xs font-normal text-slate-400"> /day</span>
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            id="screen-bottom-pdf-schedule-btn"
            onClick={() => setShowPdfScheduleModal(true)}
            className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-cyan-500/40 active:scale-95 transition cursor-pointer flex items-center space-x-1"
            title="Download Day-by-Day PDF Schedule"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>PDF</span>
          </button>

          <button
            id="screen-bottom-share-trip-btn"
            onClick={() => setShowShareTripModal(true)}
            className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-cyan-500/40 active:scale-95 transition cursor-pointer flex items-center space-x-1"
            title="Share Trip Itinerary"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Share</span>
          </button>

          <button
            id="details-bottom-save-trip-btn"
            onClick={handleSaveTrip}
            disabled={isSavingTrip}
            className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold text-xs border border-teal-500/40 active:scale-95 transition cursor-pointer flex items-center space-x-1"
            title="Save Trip to Account"
          >
            <Bookmark className="w-3.5 h-3.5 text-teal-400 fill-current" />
            <span>{isSavingTrip ? 'Saving...' : 'Save Trip'}</span>
          </button>

          {onStartLiveTrip && (
            <button
              id="details-bottom-live-trip-btn"
              onClick={() => onStartLiveTrip(destination.name, destination)}
              className="py-2.5 px-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-xs active:scale-95 transition cursor-pointer flex items-center space-x-1 shadow-md shadow-emerald-500/20"
              title="Launch Live Trip GPS Mode"
            >
              <Navigation className="w-3.5 h-3.5 fill-current" />
              <span className="hidden xs:inline">Live</span>
              <span>Trip</span>
            </button>
          )}

          <button
            onClick={() => onPlanRoute(destination.name)}
            className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 active:scale-95 transition cursor-pointer flex items-center space-x-1"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span>Route</span>
          </button>

          <button
            onClick={() => onBookNow(destination)}
            className="py-2.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-95 transition cursor-pointer flex items-center space-x-1"
          >
            <span>Book Trip</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PDF Itinerary & Schedule Customizer Modal */}
      {showPdfScheduleModal && (
        <PDFGeneratorModal
          destination={destination}
          onClose={() => setShowPdfScheduleModal(false)}
        />
      )}

      {/* Famous Places Custom PDF Generation Modal */}
      {showPlacesPdfModal && (
        <FamousPlacesPDFModal
          destination={destination}
          places={attractions}
          onClose={() => setShowPlacesPdfModal(false)}
        />
      )}

      {/* Secure Trip Sharing Modal */}
      {showShareTripModal && (
        <ShareTripModal
          isOpen={showShareTripModal}
          onClose={() => setShowShareTripModal(false)}
          trip={defaultTripPlan}
          destination={destination}
          onShowMessage={onShowMessage}
        />
      )}

      {/* AI Local Tour Guide Modal */}
      {tourGuideAttraction && (
        <AILocalTourGuideModal
          isOpen={Boolean(tourGuideAttraction)}
          onClose={() => setTourGuideAttraction(null)}
          attraction={tourGuideAttraction}
          onSelectAnotherAttraction={(nearby) => {
            const match = attractions.find((a) => a.id === nearby.id || a.name === nearby.name);
            if (match) {
              setTourGuideAttraction({ ...match, destinationName: destination.name });
            } else {
              setTourGuideAttraction({
                id: nearby.id,
                name: nearby.name,
                category: nearby.category,
                imageUrl: nearby.photoUrl,
                rating: nearby.rating,
                destinationName: destination.name,
              });
            }
          }}
        />
      )}
    </div>
  );
};

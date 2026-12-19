import React, { useState } from 'react';
import {
  Sparkles,
  MapPin,
  Star,
  Calendar,
  DollarSign,
  Hotel as HotelIcon,
  Compass,
  Utensils,
  Navigation,
  Train,
  Plane,
  Bus,
  Car,
  Package,
  Sliders,
  Plus,
  Check,
  Trash2,
  Clock,
  Tag,
  Shield,
  Phone,
  MessageCircle,
  ExternalLink,
  ChevronRight,
  Eye,
  Camera,
  Luggage,
  CloudSun,
  ShieldAlert,
  Video,
  Flame,
  Coffee,
  Info,
} from 'lucide-react';
import { Destination, Place, Hotel, Attraction } from '../../types/travel';
import { getDestinationHotels, getDestinationAttractions } from '../../utils/destinationResolver';
import { AndroidCuratedPackageCard } from './AndroidCuratedPackageCard';
import { AndroidCustomPlacesBuilder } from './AndroidCustomPlacesBuilder';

interface AndroidDestinationSuggestionsProps {
  destination: Destination;
  onBookHotel: (hotel: Hotel) => void;
  onOpenDetails: (tab?: string) => void;
  onOpenAttractions: () => void;
  onOpenHotels: () => void;
  onOpenWeather: () => void;
  onOpenRoute: () => void;
  onOpenTripPlanner: () => void;
  onOpenTransit: () => void;
  onOpenPacking: () => void;
  onOpenSOS: () => void;
  onOpenReels: () => void;
  destinationMode: 'package' | 'custom';
  setDestinationMode: (mode: 'package' | 'custom') => void;
  includedPlaceIds: string[];
  customAddedPlaces: Place[];
  onTogglePlace: (placeId: string) => void;
  onRemovePlace: (placeId: string) => void;
  onAddPlace: (placeId: string) => void;
  onAddNewCustomPlace: (place: Place) => void;
  hideHeroCard?: boolean;
  initialTab?: 'highlights' | 'places' | 'hotels' | 'attractions' | 'food' | 'transit' | 'dual_formats';
}

export const AndroidDestinationSuggestions: React.FC<AndroidDestinationSuggestionsProps> = ({
  destination,
  onBookHotel,
  onOpenDetails,
  onOpenAttractions,
  onOpenHotels,
  onOpenWeather,
  onOpenRoute,
  onOpenTripPlanner,
  onOpenTransit,
  onOpenPacking,
  onOpenSOS,
  onOpenReels,
  destinationMode,
  setDestinationMode,
  includedPlaceIds,
  customAddedPlaces,
  onTogglePlace,
  onRemovePlace,
  onAddPlace,
  onAddNewCustomPlace,
  hideHeroCard = false,
  initialTab = 'highlights',
}) => {
  const [activeTab, setActiveTab] = useState<'highlights' | 'places' | 'hotels' | 'attractions' | 'food' | 'transit' | 'dual_formats'>(initialTab);
  const [placeFilter, setPlaceFilter] = useState<string>('All');
  const [hotelTierFilter, setHotelTierFilter] = useState<'all' | 'luxury' | 'standard' | 'budget'>('all');

  const hotels = getDestinationHotels(destination);
  const attractions = getDestinationAttractions(destination);
  const places = destination.places || [];
  const signatureDishes = destination.foodAndCuisine?.signatureDishes || [];
  const streetFoodSpots = destination.foodAndCuisine?.streetFoodSpots || [];

  const filteredPlaces = placeFilter === 'All'
    ? places
    : places.filter((p) => p.category?.toLowerCase().includes(placeFilter.toLowerCase()));

  const filteredHotels = hotelTierFilter === 'all'
    ? hotels
    : hotels.filter((h) => h.tier === hotelTierFilter);

  const cleanName = destination.name.split('(')[0].trim();
  const estTotalBudget = (destination.estimatedBudgetPerDay?.standard || 2500) * (destination.idealDays || 4);

  return (
    <div className="space-y-3.5">
      {/* 1. SOLID COLOR GLASS HERO DESTINATION CARD */}
      {!hideHeroCard && (
        <div className="relative rounded-3xl overflow-hidden bg-slate-900/95 backdrop-blur-xl border border-cyan-500/40 shadow-[0_0_25px_rgba(6,182,212,0.18)]">
          <div className="relative h-36 w-full">
            <img
              src={destination.heroImage}
              alt={destination.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

            {/* Top Badges */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/30 text-cyan-300 text-[9px] font-extrabold border border-cyan-400/40 backdrop-blur-md flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-cyan-300" />
                <span>Suggested Destination</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/60 text-white text-[9px] font-bold border border-slate-700/60 backdrop-blur-md">
                {destination.climate || 'Pleasant'}
              </span>
            </div>

            <div className="absolute top-2.5 right-2.5">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-300 text-[9px] font-extrabold border border-amber-500/40 backdrop-blur-md flex items-center gap-1">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                <span>{destination.rating || 4.8} ({destination.reviewsCount || 1850})</span>
              </span>
            </div>

            {/* Title & Location Banner */}
            <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between">
              <div className="min-w-0 pr-2">
                <h3 className="text-base font-black text-white truncate drop-shadow-md">
                  {destination.name}
                </h3>
                <p className="text-[10px] text-cyan-300 font-medium flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>{destination.state}, {destination.country}</span>
                </p>
              </div>
              <button
                onClick={() => onOpenDetails('overview')}
                className="px-2.5 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-extrabold shrink-0 shadow-md cursor-pointer transition-transform active:scale-95 flex items-center gap-0.5"
              >
                <span>Full Details</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Metric Strip */}
          <div className="p-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-800/80 bg-slate-950/60 text-center text-[10px]">
            <div className="p-1.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[9px] text-slate-400 block">Recommended</span>
              <span className="font-bold text-white">{destination.idealDays || 4} Days</span>
            </div>
            <div className="p-1.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[9px] text-slate-400 block">Est. Budget</span>
              <span className="font-bold text-emerald-400">₹{estTotalBudget.toLocaleString()}</span>
            </div>
            <div className="p-1.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[9px] text-slate-400 block">Category</span>
              <span className="font-bold text-cyan-300 truncate block">{destination.type || 'Scenic'}</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. SOLID COLOR GLASS NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 text-[10px] font-bold">
        {[
          { id: 'highlights', label: '⭐ Highlights', badge: null },
          { id: 'places', label: '📍 More Places', badge: places.length },
          { id: 'hotels', label: '🏨 Hotels & Stays', badge: hotels.length },
          { id: 'attractions', label: '🎡 Attractions', badge: attractions.length },
          { id: 'food', label: '🍽️ Food & Cuisine', badge: signatureDishes.length },
          { id: 'transit', label: '✈️ Transit & Rail', badge: 'Routes' },
          { id: 'dual_formats', label: '🧳 Dual Format Plans', badge: '2 Modes' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)] font-extrabold scale-102 border border-cyan-400/50'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== null && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[8px] font-mono ${
                    isActive ? 'bg-slate-950/40 text-slate-950 font-bold' : 'bg-slate-800 text-cyan-400'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. TAB CONTENT */}

      {/* -------------------- TAB: HIGHLIGHTS -------------------- */}
      {activeTab === 'highlights' && (
        <div className="space-y-4">
          {/* DUAL FORMAT QUICK LAUNCH CARD */}
          <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-cyan-950/60 backdrop-blur-xl border border-indigo-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Explore {cleanName} in 2 Formats</span>
              </span>
              <span className="text-[9px] text-cyan-400 font-bold">User Choice</span>
            </div>
            <p className="text-[10px] text-slate-300 leading-relaxed">
              Experience this destination as an all-inclusive <strong className="text-cyan-300">Curated Package</strong> or build a <strong className="text-emerald-300">Custom Itinerary</strong> where you can add and remove places dynamically.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => {
                  setDestinationMode('package');
                  setActiveTab('dual_formats');
                }}
                className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-slate-950 font-extrabold text-[10px] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <Package className="w-3 h-3 text-slate-950" />
                <span>1. Curated Package</span>
              </button>
              <button
                onClick={() => {
                  setDestinationMode('custom');
                  setActiveTab('dual_formats');
                }}
                className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 text-slate-950 font-extrabold text-[10px] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
              >
                <Sliders className="w-3 h-3 text-slate-950" />
                <span>2. Custom Places Builder</span>
              </button>
            </div>
          </div>

          {/* SECTION A: MORE PLACES IN THIS DESTINATION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <h4 className="text-xs font-bold text-white">More Places to Visit in {cleanName}</h4>
              </div>
              <button
                onClick={() => setActiveTab('places')}
                className="text-[10px] text-cyan-400 hover:underline font-bold cursor-pointer"
              >
                View All ({places.length}) →
              </button>
            </div>

            <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-0.5">
              {places.map((place) => {
                const isAdded = includedPlaceIds.includes(place.id);
                return (
                  <div
                    key={place.id}
                    className="w-48 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-cyan-500/40 p-2.5 space-y-2 shrink-0 flex flex-col justify-between shadow-sm transition-all"
                  >
                    <div className="relative h-24 rounded-xl overflow-hidden border border-slate-800">
                      <img
                        src={place.images?.[0] || destination.heroImage}
                        alt={place.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 text-cyan-300 text-[8px] font-bold backdrop-blur-xs">
                        {place.category}
                      </span>
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 text-amber-400 text-[8px] font-bold backdrop-blur-xs flex items-center gap-0.5">
                        <Star className="w-2 h-2 fill-amber-400" />
                        {place.rating || 4.8}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-[11px] font-bold text-white truncate" title={place.name}>
                        {place.name}
                      </h5>
                      <p className="text-[9px] text-slate-400 line-clamp-2 leading-relaxed">
                        {place.description}
                      </p>
                      <div className="flex items-center justify-between text-[8px] text-slate-400 pt-0.5">
                        <span className="flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5 text-cyan-400" />
                          {place.timeNeeded}
                        </span>
                        <span className="text-emerald-400 font-bold">
                          {place.entryFee ? `₹${place.entryFee}` : 'Free Entry'}
                        </span>
                      </div>
                    </div>

                    {/* Add to / Remove from Custom Trip */}
                    <button
                      onClick={() => onTogglePlace(place.id)}
                      className={`w-full py-1 rounded-lg text-[9px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        isAdded
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40'
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-sm'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-2.5 h-2.5" />
                          <span>In Your Trip</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-2.5 h-2.5" />
                          <span>+ Add to Trip</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION B: HOTELS & STAYS IN THIS DESTINATION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <HotelIcon className="w-3.5 h-3.5 text-amber-400" />
                <h4 className="text-xs font-bold text-white">Hotels & Stays in {cleanName}</h4>
              </div>
              <button
                onClick={() => setActiveTab('hotels')}
                className="text-[10px] text-amber-400 hover:underline font-bold cursor-pointer"
              >
                View All ({hotels.length}) →
              </button>
            </div>

            <div className="space-y-2">
              {hotels.slice(0, 3).map((hotel) => (
                <div
                  key={hotel.id}
                  className="p-2.5 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-amber-500/40 flex gap-2.5 transition-all shadow-sm"
                >
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                    <img
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1 left-1 px-1 py-0.2 rounded-md bg-black/75 text-[7px] font-extrabold uppercase text-amber-300">
                      {hotel.tier}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <h5 className="text-[11px] font-bold text-white truncate max-w-[140px]" title={hotel.name}>
                          {hotel.name}
                        </h5>
                        <span className="text-[9px] font-bold text-amber-400 flex items-center gap-0.5 shrink-0">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          {hotel.rating}
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-400 truncate">{hotel.location}</p>
                      <p className="text-[8px] text-slate-500 truncate mt-0.5">{hotel.roomType}</p>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                      <div>
                        <span className="text-xs font-black text-emerald-400">
                          ₹{hotel.pricePerNight.toLocaleString()}
                        </span>
                        <span className="text-[8px] text-slate-400"> / night</span>
                      </div>
                      <button
                        onClick={() => onBookHotel(hotel)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[9px] font-extrabold cursor-pointer shadow-sm active:scale-95"
                      >
                        Book Stay
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION C: TOP ATTRACTIONS & SIGHTS */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-purple-400" />
                <h4 className="text-xs font-bold text-white">Top Attractions & Sightseeing</h4>
              </div>
              <button
                onClick={() => setActiveTab('attractions')}
                className="text-[10px] text-purple-400 hover:underline font-bold cursor-pointer"
              >
                View All ({attractions.length}) →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {attractions.slice(0, 4).map((att) => (
                <div
                  key={att.id}
                  className="p-2 rounded-xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-purple-500/40 space-y-1.5 text-left transition-all"
                >
                  <div className="h-16 rounded-lg overflow-hidden relative border border-slate-800">
                    <img
                      src={att.imageUrl}
                      alt={att.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 px-1 py-0.2 rounded bg-black/75 text-[7px] font-bold text-purple-300">
                      {att.category}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-white truncate">{att.name}</p>
                    <div className="flex items-center justify-between text-[8px] text-slate-400 mt-0.5">
                      <span>⏱ {att.duration || '2 hrs'}</span>
                      <span className="text-emerald-400 font-semibold">
                        {att.entryFee ? `₹${att.entryFee}` : 'Free'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION D: SIGNATURE FOOD & FLAVORS */}
          {signatureDishes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-rose-400" />
                  <h4 className="text-xs font-bold text-white">Signature Cuisine & Street Food</h4>
                </div>
                <button
                  onClick={() => setActiveTab('food')}
                  className="text-[10px] text-rose-400 hover:underline font-bold cursor-pointer"
                >
                  Full Menu ({signatureDishes.length}) →
                </button>
              </div>

              <div className="space-y-1.5">
                {signatureDishes.slice(0, 2).map((dish, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            dish.type === 'veg' ? 'bg-emerald-400 ring-2 ring-emerald-950' : 'bg-rose-500 ring-2 ring-rose-950'
                          }`}
                        />
                        <p className="text-[11px] font-bold text-white truncate">{dish.name}</p>
                      </div>
                      <p className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">{dish.description}</p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-[8px] text-amber-300 font-bold shrink-0">
                      🌶 {dish.spiceLevel || 'medium'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION E: TRAVEL TOOLS SHORTCUTS */}
          <div className="space-y-1.5 pt-1">
            <h4 className="text-[11px] font-bold text-slate-300">Instant Travel Tools for {cleanName}</h4>
            <div className="grid grid-cols-4 gap-1.5 text-[9px] font-bold">
              <button
                onClick={onOpenWeather}
                className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 text-center space-y-1 cursor-pointer active:scale-95"
              >
                <CloudSun className="w-4 h-4 text-cyan-400 mx-auto" />
                <span className="text-white block">Weather</span>
              </button>
              <button
                onClick={onOpenRoute}
                className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 text-center space-y-1 cursor-pointer active:scale-95"
              >
                <Navigation className="w-4 h-4 text-emerald-400 mx-auto" />
                <span className="text-white block">Route</span>
              </button>
              <button
                onClick={onOpenPacking}
                className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 text-center space-y-1 cursor-pointer active:scale-95"
              >
                <Luggage className="w-4 h-4 text-blue-400 mx-auto" />
                <span className="text-white block">Packing</span>
              </button>
              <button
                onClick={onOpenSOS}
                className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 text-center space-y-1 cursor-pointer active:scale-95"
              >
                <ShieldAlert className="w-4 h-4 text-rose-400 mx-auto" />
                <span className="text-white block">SOS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- TAB: MORE PLACES -------------------- */}
      {activeTab === 'places' && (
        <div className="space-y-3">
          {/* State Location Identification Banner */}
          <div className="p-2.5 rounded-xl bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <span className="text-[9px] text-cyan-300 font-bold uppercase tracking-wider block">State & Territorial Identity</span>
                <p className="text-[11px] font-black text-white">All places in {destination.name} belong to <span className="text-amber-400 font-extrabold">{destination.state} State</span>, {destination.country}</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] font-extrabold shrink-0">
              {destination.state}
            </span>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[9px] font-bold">
            {['All', 'Scenic', 'Heritage', 'Culture', 'Shopping', 'Adventure'].map((cat) => (
              <button
                key={cat}
                onClick={() => setPlaceFilter(cat)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 ${
                  placeFilter === cat
                    ? 'bg-cyan-500 text-slate-950 font-extrabold shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredPlaces.map((place) => {
              const isAdded = includedPlaceIds.includes(place.id);
              return (
                <div
                  key={place.id}
                  className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-cyan-500/40 transition-all space-y-2 shadow-sm"
                >
                  <div className="flex gap-3">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                      <img
                        src={place.images?.[0] || destination.heroImage}
                        alt={place.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/80 text-amber-400 text-[8px] font-bold flex items-center gap-0.5">
                        <Star className="w-2 h-2 fill-amber-400" />
                        {place.rating || 4.8}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h5 className="text-xs font-bold text-white truncate">{place.name}</h5>
                        <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[8px] font-bold border border-cyan-500/30 shrink-0">
                          {place.category}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 line-clamp-2 leading-relaxed">
                        {place.description}
                      </p>
                      <div className="flex items-center gap-1 text-[8.5px] font-bold text-cyan-300 bg-cyan-950/70 px-1.5 py-0.5 rounded border border-cyan-800/60 w-fit">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        <span>Belongs to {destination.state} State</span>
                      </div>
                      <div className="flex items-center gap-2 text-[8px] text-slate-400">
                        <span>⏱ {place.timeNeeded}</span>
                        <span>•</span>
                        <span>🕒 {place.visitingHours || '9 AM - 6 PM'}</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold">
                          {place.entryFee ? `₹${place.entryFee}` : 'Free'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {place.highlight && (
                    <p className="text-[9px] text-amber-300/90 bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20">
                      ✨ <strong>Highlight:</strong> {place.highlight}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-[9px] text-slate-400">
                      Best: {place.bestTimeToVisit || 'Morning'}
                    </span>
                    <button
                      onClick={() => onTogglePlace(place.id)}
                      className={`px-3 py-1 rounded-lg text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        isAdded
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-rose-500/20 hover:text-rose-300'
                          : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-extrabold shadow-sm'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Included in Custom Plan</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>+ Add to Custom Plan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------- TAB: HOTELS -------------------- */}
      {activeTab === 'hotels' && (
        <div className="space-y-3">
          {/* Tier Filter Pills */}
          <div className="flex items-center gap-1.5 py-0.5 text-[9px] font-bold">
            {[
              { id: 'all', label: 'All Stays' },
              { id: 'luxury', label: '👑 Luxury Resort' },
              { id: 'standard', label: '🏨 Standard' },
              { id: 'budget', label: '🏕️ Budget & Homestay' },
            ].map((tier) => (
              <button
                key={tier.id}
                onClick={() => setHotelTierFilter(tier.id as any)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  hotelTierFilter === tier.id
                    ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredHotels.map((hotel) => (
              <div
                key={hotel.id}
                className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-amber-500/40 transition-all space-y-2 shadow-sm"
              >
                <div className="flex gap-3">
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                    <img
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-amber-300 text-[8px] font-black uppercase">
                      {hotel.tier}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-1">
                      <h5 className="text-xs font-bold text-white truncate" title={hotel.name}>
                        {hotel.name}
                      </h5>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold flex items-center gap-0.5 shrink-0">
                        <Star className="w-2.5 h-2.5 fill-amber-400" />
                        {hotel.rating}
                      </span>
                    </div>

                    <p className="text-[10px] text-slate-400 truncate">{hotel.location}</p>
                    <p className="text-[9px] text-cyan-300 font-medium truncate">{hotel.roomType}</p>
                    <p className="text-[8px] text-slate-500">{hotel.distanceFromCenter}</p>
                  </div>
                </div>

                {/* Amenities chips */}
                {hotel.amenities && hotel.amenities.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-[8px]">
                    {hotel.amenities.map((am, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60 whitespace-nowrap"
                      >
                        ✓ {am}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                  <div>
                    <span className="text-sm font-black text-emerald-400">
                      ₹{hotel.pricePerNight.toLocaleString()}
                    </span>
                    <span className="text-[9px] text-slate-400"> / night</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {hotel.phoneNumber && (
                      <a
                        href={`tel:${hotel.phoneNumber}`}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                        title="Call Hotel"
                      >
                        <Phone className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      onClick={() => onBookHotel(hotel)}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 text-slate-950 font-black text-[10px] shadow-sm cursor-pointer active:scale-95"
                    >
                      Book Stay
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------- TAB: ATTRACTIONS -------------------- */}
      {activeTab === 'attractions' && (
        <div className="space-y-2.5">
          {attractions.map((att) => (
            <div
              key={att.id}
              className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 hover:border-purple-500/40 transition-all space-y-2 shadow-sm"
            >
              <div className="flex gap-3">
                <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-800">
                  <img
                    src={att.imageUrl}
                    alt={att.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/80 text-amber-400 text-[8px] font-bold flex items-center gap-0.5">
                    <Star className="w-2 h-2 fill-amber-400" />
                    {att.rating || 4.8}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <h5 className="text-xs font-bold text-white truncate">{att.name}</h5>
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[8px] font-bold border border-purple-500/30 shrink-0">
                      {att.category}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-2 leading-relaxed">
                    {att.description}
                  </p>
                  <div className="flex items-center gap-2 text-[8px] text-slate-400">
                    <span>⏱ {att.duration || '2 hours'}</span>
                    <span>•</span>
                    <span>🕒 {att.timings || '9:00 AM - 6:00 PM'}</span>
                    <span>•</span>
                    <span className="text-emerald-400 font-bold">
                      {att.entryFee ? `₹${att.entryFee}` : 'Free'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* -------------------- TAB: FOOD & CUISINE -------------------- */}
      {activeTab === 'food' && (
        <div className="space-y-3">
          <div className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 space-y-2">
            <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5 text-rose-400" />
              <span>Gastronomy & Local Flavors</span>
            </h5>
            <p className="text-[10px] text-slate-300 leading-relaxed">
              {destination.foodAndCuisine?.overview ||
                `Rich local culinary heritage featuring authentic regional spices, street delicacies, and traditional recipes.`}
            </p>
          </div>

          <div className="space-y-2">
            <h5 className="text-[11px] font-bold text-slate-300">Signature Regional Dishes</h5>
            {signatureDishes.map((dish, i) => (
              <div
                key={i}
                className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        dish.type === 'veg' ? 'bg-emerald-400' : 'bg-rose-500'
                      }`}
                    />
                    <h6 className="text-[11px] font-bold text-white">{dish.name}</h6>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[8px] text-amber-300 font-bold">
                    🌶 {dish.spiceLevel || 'medium'}
                  </span>
                </div>
                <p className="text-[9px] text-slate-400">{dish.description}</p>
                {dish.famousSpot && (
                  <p className="text-[8px] text-cyan-300 flex items-center gap-1 pt-0.5">
                    <MapPin className="w-2.5 h-2.5" />
                    <span>Famous Spot: {dish.famousSpot}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          {streetFoodSpots.length > 0 && (
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <h5 className="text-[10px] font-bold text-white flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-400" />
                <span>Bustling Street Food Hubs</span>
              </h5>
              <div className="flex flex-wrap gap-1">
                {streetFoodSpots.map((spot, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[9px] border border-slate-700"
                  >
                    📍 {spot}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* -------------------- TAB: TRANSIT & RAIL -------------------- */}
      {activeTab === 'transit' && (
        <div className="space-y-2.5">
          <div className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-slate-800 space-y-2">
            <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Train className="w-3.5 h-3.5 text-cyan-400" />
              <span>Multi-Modal Connectivity to {cleanName}</span>
            </h5>
            <p className="text-[10px] text-slate-300 leading-relaxed">
              Connected via domestic airports, Indian Railways express trains, luxury sleeper buses, and scenic national highways.
            </p>
          </div>

          <div className="space-y-2">
            {/* Flight */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Plane className="w-4 h-4" />
                </div>
                <div>
                  <h6 className="text-[11px] font-bold text-white">Air Travel & Direct Flights</h6>
                  <p className="text-[9px] text-slate-400">Nearest commercial airport with daily flights</p>
                </div>
              </div>
              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                1h 15m avg
              </span>
            </div>

            {/* Train */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                  <Train className="w-4 h-4" />
                </div>
                <div>
                  <h6 className="text-[11px] font-bold text-white">Vande Bharat & Superfast Rail</h6>
                  <p className="text-[9px] text-slate-400">Direct connections from major metropolitan junctions</p>
                </div>
              </div>
              <span className="text-[9px] font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-lg border border-cyan-500/20">
                Daily Trains
              </span>
            </div>

            {/* Bus */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                  <Bus className="w-4 h-4" />
                </div>
                <div>
                  <h6 className="text-[11px] font-bold text-white">Volvo Multi-Axle AC Sleeper</h6>
                  <p className="text-[9px] text-slate-400">Overnight state & private luxury bus services</p>
                </div>
              </div>
              <span className="text-[9px] font-bold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20">
                ₹850 - ₹1,400
              </span>
            </div>

            {/* Cab */}
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Car className="w-4 h-4" />
                </div>
                <div>
                  <h6 className="text-[11px] font-bold text-white">Outstation Sedan & SUV Cabs</h6>
                  <p className="text-[9px] text-slate-400">Doorstep pickup with verified tourist driver</p>
                </div>
              </div>
              <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                ₹14/km
              </span>
            </div>
          </div>

          <button
            onClick={onOpenTransit}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-bold border border-slate-700 cursor-pointer text-center"
          >
            Launch Transit Hub & Live Ticket Booking →
          </button>
        </div>
      )}

      {/* -------------------- TAB: DUAL FORMATS -------------------- */}
      {activeTab === 'dual_formats' && (
        <div className="space-y-3">
          {/* Format Toggle */}
          <div className="p-1 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-800 grid grid-cols-2 gap-1 shadow-inner">
            <button
              onClick={() => setDestinationMode('package')}
              className={`py-2 px-2.5 rounded-xl font-extrabold text-[10px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                destinationMode === 'package'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Format 1: Curated Package</span>
            </button>
            <button
              onClick={() => setDestinationMode('custom')}
              className={`py-2 px-2.5 rounded-xl font-extrabold text-[10px] flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                destinationMode === 'custom'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Format 2: Custom Places</span>
            </button>
          </div>

          {destinationMode === 'package' ? (
            <AndroidCuratedPackageCard
              destination={destination}
              onBookPackage={(pkg) => {
                onOpenDetails('overview');
              }}
              onSwitchToCustom={() => setDestinationMode('custom')}
              onOpenAttraction={onOpenAttractions}
            />
          ) : (
            <AndroidCustomPlacesBuilder
              destination={destination}
              includedPlaceIds={includedPlaceIds}
              customAddedPlaces={customAddedPlaces}
              onTogglePlace={onTogglePlace}
              onRemovePlace={onRemovePlace}
              onAddPlace={onAddPlace}
              onAddNewCustomPlace={onAddNewCustomPlace}
              onPlanRoute={onOpenRoute}
              onViewBudget={onOpenTripPlanner}
              onSwitchToPackage={() => setDestinationMode('package')}
              onOpenAttraction={onOpenAttractions}
            />
          )}
        </div>
      )}
    </div>
  );
};

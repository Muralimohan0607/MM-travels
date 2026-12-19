import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Share2,
  Download,
  Calendar,
  Users,
  MapPin,
  Clock,
  Compass,
  DollarSign,
  Ticket,
  Car,
  Utensils,
  Sun,
  ShieldCheck,
  CheckCircle,
  ExternalLink,
  Navigation,
  Sparkles,
  Heart,
  BookmarkPlus,
  Info,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SharedTripPackage } from '../types/sharedTrip';
import { Destination, TripPlan } from '../types/travel';
import { SafePlaceImage } from '../components/SafePlaceImage';
import { exportItineraryToPDF } from '../utils/tripPdfGenerator';
import { triggerNativeOrWebShare } from '../utils/tripShareService';
import { resolveDestination } from '../utils/destinationResolver';

interface SharedTripScreenProps {
  sharedTrip: SharedTripPackage;
  onBack: () => void;
  onSaveToMyTrips?: (sharedTrip: SharedTripPackage) => void;
  onStartLiveTrip?: (destinationName: string, destObj?: Destination | null) => void;
  onShowMessage?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export const SharedTripScreen: React.FC<SharedTripScreenProps> = ({
  sharedTrip,
  onBack,
  onSaveToMyTrips,
  onStartLiveTrip,
  onShowMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'itinerary' | 'route' | 'attractions' | 'budget'>('itinerary');
  const [activeDay, setActiveDay] = useState<number>(1);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  const { destination, dates, travelers, itinerary, route, attractions, budget, personalizedIntro, tripPlan } = sharedTrip;

  // Resolve authentic destination object for PDF generator and child components
  const authenticDest = resolveDestination(destination.name);
  const fullDestination: Destination = {
    ...authenticDest,
    id: destination.id || authenticDest.id,
    name: destination.name || authenticDest.name,
    state: destination.state || authenticDest.state,
    country: destination.country || authenticDest.country || 'India',
    heroImage: destination.heroImage || authenticDest.heroImage,
    rating: destination.rating || authenticDest.rating,
    reviewsCount: destination.reviewsCount || authenticDest.reviewsCount || 1200,
    tagline: destination.tagline || authenticDest.tagline,
    type: (destination.type as any) || authenticDest.type,
    description: destination.description || authenticDest.description,
    coordinates: destination.coordinates || authenticDest.coordinates,
    idealDays: dates.totalDays || authenticDest.idealDays,
    places: (attractions && attractions.length > 0)
      ? attractions.map((a) => ({
          id: a.id,
          name: a.name,
          category: a.category,
          rating: a.rating || 4.7,
          images: a.imageUrl ? [a.imageUrl] : [destination.heroImage || authenticDest.heroImage],
          entryFee: a.entryFee || 0,
          bestTimeToVisit: a.timings || 'Daytime',
          description: a.description || '',
          address: a.address || destination.name,
          distanceFromCenter: a.distanceFromCenter || '2.0 km',
        }))
      : authenticDest.places,
  };

  const handleShareClick = async () => {
    const res = await triggerNativeOrWebShare(sharedTrip);
    if (res.status === 'shared') {
      confetti({ particleCount: 40, spread: 50 });
      onShowMessage?.(res.message, 'success');
    } else if (res.status === 'copied') {
      onShowMessage?.('Trip link copied to clipboard!', 'success');
    } else {
      onShowMessage?.(res.message, 'info');
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setIsExportingPdf(true);
      onShowMessage?.('Preparing high-resolution trip PDF dossier...', 'info');
      await exportItineraryToPDF(
        tripPlan,
        fullDestination,
        budget.vehicleConfig,
        budget.ticketsConfig,
        route.originCity,
        true
      );
      confetti({ particleCount: 60, spread: 70 });
      onShowMessage?.('Trip itinerary PDF downloaded successfully!', 'success');
    } catch (err) {
      console.error('Shared trip PDF download failed:', err);
      onShowMessage?.('Could not generate PDF. Please try again.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSaveTrip = () => {
    if (onSaveToMyTrips) {
      onSaveToMyTrips(sharedTrip);
      setIsSaved(true);
      confetti({ particleCount: 50, spread: 60 });
      onShowMessage?.(`Saved ${destination.name} itinerary to My Trips!`, 'success');
    }
  };

  const currentDayPlan = itinerary.find((d) => d.day === activeDay) || itinerary[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                Shared Itinerary
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {dates.totalDays} Days
              </span>
            </div>
            <h1 className="text-sm font-bold text-white truncate max-w-[200px] sm:max-w-xs">
              {destination.name}
            </h1>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleShareClick}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 transition"
            title="Share via Android Sheet or Link"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={isExportingPdf}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-500/20 hover:opacity-90 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
            <span className="hidden sm:inline">{isExportingPdf ? 'Exporting...' : 'Download PDF'}</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-slate-900">
        <SafePlaceImage
          src={destination.heroImage}
          alt={destination.name}
          placeName={destination.name}
          category={destination.type}
          className="w-full h-full object-cover brightness-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

        <div className="absolute bottom-4 left-4 right-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 font-bold text-xs border border-cyan-500/30 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span>{dates.startDate} – {dates.endDate}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-slate-200 font-medium text-xs border border-slate-700 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>{travelers.count} {travelers.count === 1 ? 'Traveler' : 'Travelers'} ({travelers.type})</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-amber-300 font-bold text-xs border border-amber-500/30">
              ★ {destination.rating}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            {destination.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>{destination.state}, {destination.country}</span>
            {destination.tagline && <span>• {destination.tagline}</span>}
          </p>
        </div>
      </div>

      {/* Security Assurance Banner */}
      <div className="mx-4 mt-3 p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Secure public itinerary (no personal account credentials exposed)</span>
        </div>
        <button
          onClick={handleShareClick}
          className="text-cyan-400 font-bold hover:underline shrink-0 text-[11px]"
        >
          Share Link
        </button>
      </div>

      {/* Personalized Intro Quote */}
      {personalizedIntro && (
        <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-500/20 flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-xs text-cyan-200/90 leading-relaxed italic">
            "{personalizedIntro}"
          </p>
        </div>
      )}

      {/* Quick Stat Summary Cards */}
      <div className="grid grid-cols-3 gap-2 mx-4 mt-4">
        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-[11px] text-slate-400 font-medium">Duration</div>
          <div className="text-base font-black text-white mt-0.5">{dates.totalDays} Days</div>
          <div className="text-[10px] text-cyan-400 font-medium capitalize">{travelers.tier} tier</div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-[11px] text-slate-400 font-medium">Estimated Budget</div>
          <div className="text-base font-black text-emerald-400 mt-0.5">₹{budget.total.toLocaleString()}</div>
          <div className="text-[10px] text-slate-400">₹{budget.perPersonCost.toLocaleString()} / person</div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
          <div className="text-[11px] text-slate-400 font-medium">Attractions</div>
          <div className="text-base font-black text-amber-300 mt-0.5">{attractions.length} Places</div>
          <div className="text-[10px] text-slate-400">Curated stops</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="sticky top-14 z-30 bg-slate-950/95 backdrop-blur-md px-4 pt-4 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('itinerary')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'itinerary'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Itinerary
          </button>
          <button
            onClick={() => setActiveTab('route')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'route'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Route & Transit
          </button>
          <button
            onClick={() => setActiveTab('attractions')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'attractions'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Attractions ({attractions.length})
          </button>
          <button
            onClick={() => setActiveTab('budget')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'budget'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Budget Breakdown
          </button>
        </div>
      </div>

      {/* Tab 1: ITINERARY */}
      {activeTab === 'itinerary' && (
        <div className="px-4 mt-4 space-y-4">
          {/* Day Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {itinerary.map((day) => (
              <button
                key={day.day}
                onClick={() => setActiveDay(day.day)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                  activeDay === day.day
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-850'
                }`}
              >
                Day {day.day}
              </button>
            ))}
          </div>

          {/* Active Day Detail Card */}
          {currentDayPlan && (
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                    {currentDayPlan.date || `Day ${currentDayPlan.day}`}
                  </span>
                  <h3 className="font-black text-white text-base">
                    {currentDayPlan.title || `Day ${currentDayPlan.day} Exploration`}
                  </h3>
                </div>
                <div className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-medium">
                  {currentDayPlan.theme || 'Sightseeing'}
                </div>
              </div>

              {/* Time Slots */}
              <div className="space-y-3">
                {/* Morning Slot */}
                {currentDayPlan.morningSlot && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold text-[10px] flex items-center gap-1">
                        <Sun className="w-3 h-3" /> Morning
                      </span>
                      {currentDayPlan.morningSlot.travelDuration && (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-cyan-400" />
                          {currentDayPlan.morningSlot.travelDuration}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-white">
                      {currentDayPlan.morningSlot.placeId}
                    </div>
                    <p className="text-xs text-slate-300">
                      {currentDayPlan.morningSlot.activity}
                    </p>
                  </div>
                )}

                {/* Afternoon Slot */}
                {currentDayPlan.afternoonSlot && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 font-bold text-[10px] flex items-center gap-1">
                        <Sun className="w-3 h-3" /> Afternoon
                      </span>
                      {currentDayPlan.afternoonSlot.travelDuration && (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-cyan-400" />
                          {currentDayPlan.afternoonSlot.travelDuration}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-white">
                      {currentDayPlan.afternoonSlot.placeId}
                    </div>
                    <p className="text-xs text-slate-300">
                      {currentDayPlan.afternoonSlot.activity}
                    </p>
                  </div>
                )}

                {/* Evening Slot */}
                {currentDayPlan.eveningSlot && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-bold text-[10px] flex items-center gap-1">
                        <Compass className="w-3 h-3" /> Evening
                      </span>
                      {currentDayPlan.eveningSlot.travelDuration && (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-cyan-400" />
                          {currentDayPlan.eveningSlot.travelDuration}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-white">
                      {currentDayPlan.eveningSlot.placeId}
                    </div>
                    <p className="text-xs text-slate-300">
                      {currentDayPlan.eveningSlot.activity}
                    </p>
                  </div>
                )}
              </div>

              {/* Day's Culinary / Food Tip */}
              {currentDayPlan.recommendedFood && currentDayPlan.recommendedFood.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-start gap-2.5">
                  <Utensils className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-300">Recommended Local Flavors</div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {currentDayPlan.recommendedFood.join(' • ')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Full Schedule List */}
          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-sm text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400" />
              <span>Complete {dates.totalDays}-Day Overview</span>
            </h4>
            <div className="space-y-2.5">
              {itinerary.map((d) => (
                <div
                  key={d.day}
                  onClick={() => setActiveDay(d.day)}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between ${
                    activeDay === d.day
                      ? 'bg-slate-900 border-cyan-500/50 shadow-md'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 font-black text-xs flex items-center justify-center">
                      D{d.day}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white">
                        {d.title || `Day ${d.day}`}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {[d.morningSlot?.placeId, d.afternoonSlot?.placeId, d.eveningSlot?.placeId]
                          .filter(Boolean)
                          .join(' → ')}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-cyan-400 font-semibold">View</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: ROUTE & TRANSIT */}
      {activeTab === 'route' && (
        <div className="px-4 mt-4 space-y-4">
          {/* Route Header Card */}
          <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Navigation className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-sm">Highway Route & Distance</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold">
                {route.totalDistanceKm} km
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">Origin City</div>
                <div className="font-black text-white text-sm">{route.originCity}</div>
              </div>
              <div className="flex flex-col items-center">
                <Car className="w-4 h-4 text-cyan-400" />
                <span className="text-[10px] text-slate-400 mt-0.5">{route.estimatedDriveTime}</span>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Destination</div>
                <div className="font-black text-white text-sm">{route.destinationCity}</div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {route.routeSummary}
            </p>
          </div>

          {/* Sequential Waypoints */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" />
                <span>Itinerary Waypoints ({route.waypoints.length} stops)</span>
              </h4>
            </div>

            <div className="space-y-2">
              {route.waypoints.map((wp, index) => (
                <div
                  key={`${wp.day}-${wp.slot}-${index}`}
                  className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-xl bg-slate-800 text-cyan-400 font-bold text-xs flex items-center justify-center border border-slate-700">
                      {index + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{wp.placeName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-800 text-slate-400">
                          Day {wp.day} {wp.slot}
                        </span>
                      </div>
                      {wp.activity && (
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {wp.activity}
                        </p>
                      )}
                    </div>
                  </div>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${wp.placeName} ${destination.name}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 transition shrink-0"
                    title="Open in Google Maps"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: ATTRACTIONS */}
      {activeTab === 'attractions' && (
        <div className="px-4 mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>Visited Landmarks & Famous Places</span>
            </h4>
            <span className="text-xs text-slate-400">
              {attractions.length} Attractions
            </span>
          </div>

          <div className="space-y-3">
            {attractions.map((place) => (
              <div
                key={place.id}
                className="p-3.5 rounded-3xl bg-slate-900 border border-slate-800 flex gap-3.5 items-start"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-slate-950">
                  <SafePlaceImage
                    src={place.imageUrl || destination.heroImage}
                    alt={place.name}
                    placeName={place.name}
                    category={place.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 text-[10px] font-bold border border-cyan-500/20 truncate max-w-[120px]">
                      {place.category}
                    </span>
                    <span className="text-xs text-amber-300 font-bold shrink-0">
                      ★ {place.rating || 4.7}
                    </span>
                  </div>

                  <h5 className="font-bold text-sm text-white mt-1 truncate">
                    {place.name}
                  </h5>

                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                    {place.description}
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-800/80 text-[11px]">
                    <span className="text-slate-400">
                      {place.timings}
                    </span>
                    <span className="font-bold text-emerald-400">
                      {place.entryFee && place.entryFee > 0
                        ? `₹${place.entryFee} entry`
                        : 'Free Entry'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: BUDGET BREAKDOWN */}
      {activeTab === 'budget' && (
        <div className="px-4 mt-4 space-y-4">
          {/* Main Total Card */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Total Estimated Itinerary Budget
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black">
                {travelers.count} Travelers
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-400">
                ₹{budget.total.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">
                (₹{budget.perPersonCost.toLocaleString()} per person)
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Calculated for a {dates.totalDays}-day {travelers.tier} itinerary in {destination.name}, including transportation, stay, food, activities and entrance tickets.
            </p>
          </div>

          {/* Itemized Categories */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-sm text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Expense Categories</span>
            </h4>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
                  <Car className="w-3.5 h-3.5" />
                  <span>Transport & Cab</span>
                </div>
                <div className="text-base font-black text-white mt-1">
                  ₹{(budget.transport || 4500).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">Vehicle, tolls & fuel</div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold">
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Hotel & Stay</span>
                </div>
                <div className="text-base font-black text-white mt-1">
                  ₹{(budget.hotel || 8000).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">{dates.totalDays - 1} nights total</div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Food & Dining</span>
                </div>
                <div className="text-base font-black text-white mt-1">
                  ₹{(budget.food || 3500).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">All meals & refreshments</div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Attractions & Fees</span>
                </div>
                <div className="text-base font-black text-white mt-1">
                  ₹{(budget.attractions || 1500).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400">Entry passes & tickets</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Prominent PDF Option Banner */}
      <div className="mx-4 mt-6 p-4 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Download className="w-4 h-4 text-cyan-400" />
            <span>Printable Travel Dossier (PDF)</span>
          </div>
          <p className="text-xs text-slate-400">
            Vector document with full schedule, tariffs, tickets & emergency guide
          </p>
        </div>
        <button
          id="shared-trip-download-pdf-btn"
          onClick={handleDownloadPDF}
          disabled={isExportingPdf}
          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 hover:opacity-90 active:scale-95 transition shrink-0 flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-slate-950 stroke-[2.5]" />
          <span>{isExportingPdf ? 'Exporting...' : 'Export PDF'}</span>
        </button>
      </div>

      {/* Floating Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 p-3 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 flex items-center gap-2 max-w-md mx-auto">
        <button
          onClick={handleSaveTrip}
          disabled={isSaved}
          className={`flex-1 py-3 rounded-2xl font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
            isSaved
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-800 hover:bg-slate-750 text-white border border-slate-700'
          }`}
        >
          {isSaved ? <CheckCircle className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4 text-cyan-400" />}
          <span>{isSaved ? 'Saved in My Trips' : 'Save to My Trips'}</span>
        </button>

        {onStartLiveTrip && (
          <button
            onClick={() => onStartLiveTrip(destination.name, fullDestination)}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/20 hover:opacity-95 active:scale-95 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-4 h-4 stroke-[2.5]" />
            <span>Start Live GPS Trip</span>
          </button>
        )}
      </div>
    </div>
  );
};

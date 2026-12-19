import React, { useState, useEffect } from 'react';
import { BookingRecord } from '../types/travel';
import { SavedTrip, EditTripPayload, PdfHistoryRecord } from '../types/savedTrip';
import {
  loadUserSavedTrips,
  renameSavedTrip,
  duplicateSavedTrip,
  editSavedTrip,
  deleteSavedTrip,
  normalizeAccountKey,
} from '../utils/savedTripService';
import { RenameTripModal } from '../components/RenameTripModal';
import { EditSavedTripModal } from '../components/EditSavedTripModal';
import { TripPdfHistoryModal } from '../components/TripPdfHistoryModal';
import { CreateTripModal } from '../components/CreateTripModal';
import {
  Ticket,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  QrCode,
  Download,
  Building2,
  Package,
  Train,
  Plane,
  Bus,
  Compass,
  ChevronRight,
  ShieldCheck,
  X,
  Navigation,
  Share2,
  Sliders,
  Copy,
  Trash2,
  Edit3,
  FileText,
  Plus,
  Search,
  Check,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  Users,
  Eye,
  Sparkles,
  MessageSquare,
  Smartphone,
} from 'lucide-react';
import {
  getRealTrainBookingUrls,
  getRealFlightBookingUrls,
  getRealBusBookingUrls,
  getRealHotelBookingUrls,
} from '../utils/realBookingService';
import { SendTicketModal } from '../components/SendTicketModal';
import {
  openWhatsAppWithTicket,
  openSmsWithTicket,
} from '../utils/ticketDispatchService';

interface TripHistoryScreenProps {
  bookings: BookingRecord[];
  onNavigateToExplore: () => void;
  onStartLiveTrip?: (destinationName: string) => void;
  onShareBooking?: (booking: BookingRecord) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  userEmail?: string;
  onReopenTrip?: (trip: SavedTrip) => void;
}

export const TripHistoryScreen: React.FC<TripHistoryScreenProps> = ({
  bookings,
  onNavigateToExplore,
  onStartLiveTrip,
  onShareBooking,
  onShowMessage,
  userEmail = 'muralimohans@gmail.com',
  onReopenTrip,
}) => {
  const activeAccount = normalizeAccountKey(userEmail);

  // Tabs: saved_trips, upcoming, completed
  const [selectedTab, setSelectedTab] = useState<'saved_trips' | 'upcoming' | 'completed'>('saved_trips');
  const [selectedTicket, setSelectedTicket] = useState<BookingRecord | null>(null);
  const [ticketToSend, setTicketToSend] = useState<BookingRecord | null>(null);

  // Saved trips state
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);

  // Modals state
  const [renameTrip, setRenameTrip] = useState<SavedTrip | null>(null);
  const [editTrip, setEditTrip] = useState<SavedTrip | null>(null);
  const [pdfHistoryTrip, setPdfHistoryTrip] = useState<SavedTrip | null>(null);
  const [deleteConfirmTrip, setDeleteConfirmTrip] = useState<SavedTrip | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Load saved trips associated with this account
  useEffect(() => {
    let isMounted = true;
    async function fetchTrips() {
      setIsLoadingTrips(true);
      try {
        const trips = await loadUserSavedTrips(activeAccount);
        if (isMounted) {
          setSavedTrips(trips);
        }
      } catch (err) {
        console.error('Error loading user saved trips', err);
      } finally {
        if (isMounted) setIsLoadingTrips(false);
      }
    }
    fetchTrips();
    return () => {
      isMounted = false;
    };
  }, [activeAccount]);

  const upcomingBookings = bookings.filter((b) => b.status !== 'Completed');
  const completedBookings = bookings.filter((b) => b.status === 'Completed');

  // Filter saved trips based on search query
  const filteredTrips = savedTrips.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.destination.name.toLowerCase().includes(q) ||
      t.destination.state.toLowerCase().includes(q) ||
      t.destination.type.toLowerCase().includes(q) ||
      (t.interests && t.interests.some((i) => i.toLowerCase().includes(q)))
    );
  });

  // Action Handlers
  const handleRename = async (tripId: string, newTitle: string) => {
    try {
      const updated = await renameSavedTrip(activeAccount, tripId, newTitle);
      setSavedTrips((prev) => prev.map((t) => (t.id === tripId ? updated : t)));
      onShowMessage?.(`Trip renamed to "${newTitle}"`, 'success');
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to rename trip', 'error');
    }
  };

  const handleDuplicate = async (tripId: string) => {
    try {
      const duplicated = await duplicateSavedTrip(activeAccount, tripId);
      setSavedTrips((prev) => [duplicated, ...prev]);
      onShowMessage?.(`Trip duplicated as "${duplicated.title}"`, 'success');
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to duplicate trip', 'error');
    }
  };

  const handleEdit = async (tripId: string, updates: EditTripPayload) => {
    try {
      const updated = await editSavedTrip(activeAccount, tripId, updates);
      setSavedTrips((prev) => prev.map((t) => (t.id === tripId ? updated : t)));
    } catch (err: any) {
      throw err;
    }
  };

  const handleDelete = async (tripId: string) => {
    try {
      await deleteSavedTrip(activeAccount, tripId);
      setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
      onShowMessage?.('Trip permanently deleted from your saved trips', 'info');
      setDeleteConfirmTrip(null);
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to delete trip', 'error');
    }
  };

  const handleTogglePlaceVisited = async (trip: SavedTrip, placeId: string) => {
    const updatedPlaces = (trip.selectedPlaces || []).map((p) =>
      p.id === placeId ? { ...p, visited: !p.visited } : p
    );
    try {
      const updated = await editSavedTrip(activeAccount, trip.id, {
        selectedPlaces: updatedPlaces,
      });
      setSavedTrips((prev) => prev.map((t) => (t.id === trip.id ? updated : t)));
      const visitedCount = updatedPlaces.filter((p) => p.visited).length;
      onShowMessage?.(
        `Updated place progress (${visitedCount}/${updatedPlaces.length} visited)`,
        'success'
      );
    } catch (err: any) {
      onShowMessage?.('Failed to update place status', 'error');
    }
  };

  return (
    <div
      id="android-trip-history-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-16 select-none relative"
    >
      {/* Account Header */}
      <div className="px-5 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-500 text-slate-950 font-black flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white tracking-tight">Saved Trips & Dossiers</h1>
              <div className="flex items-center space-x-1.5 text-[11px] text-slate-400">
                <span className="font-mono text-cyan-300">{activeAccount}</span>
                <span>•</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3" /> Account Synced
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-md shadow-cyan-500/20 flex items-center space-x-1 cursor-pointer active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Trip</span>
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="px-5 py-2">
        <div className="flex rounded-2xl bg-slate-900 p-1 border border-slate-800">
          <button
            onClick={() => setSelectedTab('saved_trips')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center space-x-1.5 ${
              selectedTab === 'saved_trips'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Saved Trips ({savedTrips.length})</span>
          </button>
          <button
            onClick={() => setSelectedTab('upcoming')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center space-x-1.5 ${
              selectedTab === 'upcoming'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Upcoming ({upcomingBookings.length})</span>
          </button>
          <button
            onClick={() => setSelectedTab('completed')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center space-x-1.5 ${
              selectedTab === 'completed'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Passes ({completedBookings.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: SAVED TRIPS */}
      {selectedTab === 'saved_trips' && (
        <div className="px-5 space-y-4 pt-1">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved trips by name, state, or keywords..."
              className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Trips Listing */}
          {isLoadingTrips ? (
            <div className="p-8 text-center text-slate-400 space-y-2">
              <Compass className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
              <p className="text-xs">Loading trips for {activeAccount}...</p>
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-3 my-2">
              <Compass className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-200">
                {searchQuery ? 'No trips match your search' : 'No saved trips in your account yet'}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                {searchQuery
                  ? 'Try searching with a different destination name or clear the search query.'
                  : 'Start planning custom itineraries, configure routes, budget breakdown, and export vector PDFs.'}
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-2 px-5 py-2.5 rounded-2xl bg-cyan-500 text-slate-950 font-bold text-xs shadow-md active:scale-95 transition cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Trip Now</span>
              </button>
            </div>
          ) : (
            filteredTrips.map((trip) => {
              const isExpanded = expandedTripId === trip.id;
              const visitedPlacesCount = (trip.selectedPlaces || []).filter((p) => p.visited).length;
              const totalPlacesCount = (trip.selectedPlaces || []).length;

              return (
                <div
                  key={trip.id}
                  id={`saved-trip-card-${trip.id}`}
                  className="rounded-3xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl space-y-3 transition hover:border-slate-700"
                >
                  {/* Hero Destination Banner */}
                  <div className="relative h-40 w-full overflow-hidden">
                    <img
                      src={trip.destination.heroImage}
                      alt={trip.destination.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

                    {/* Floating Badges */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-cyan-300 border border-cyan-500/30">
                        {trip.destination.type}
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-emerald-300 border border-emerald-500/30 capitalize">
                        {trip.budget.tier} Tier
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                        <span>★ {trip.destination.rating}</span>
                      </span>
                    </div>

                    {/* Destination name in image */}
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <div>
                        <div className="flex items-center space-x-1 text-xs text-cyan-300 font-semibold drop-shadow">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {trip.destination.name}, {trip.destination.state}
                          </span>
                        </div>
                        <h2 className="text-base font-black text-white drop-shadow leading-snug">
                          {trip.title}
                        </h2>
                      </div>
                      <button
                        onClick={() => setRenameTrip(trip)}
                        title="Rename Trip"
                        className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Summary Grid */}
                  <div className="px-4 pt-1 pb-2 grid grid-cols-2 gap-2 text-xs">
                    {/* Dates & Duration */}
                    <div className="p-2.5 rounded-2xl bg-slate-850/60 border border-slate-800/80 space-y-1">
                      <div className="flex items-center space-x-1.5 text-slate-400 text-[10px] uppercase font-semibold">
                        <Calendar className="w-3 h-3 text-cyan-400" />
                        <span>Dates & Duration</span>
                      </div>
                      <p className="font-bold text-white text-xs">
                        {trip.dates.totalDays} Days •{' '}
                        <span className="text-slate-300 font-medium">
                          {trip.dates.startDate.slice(5)} to {trip.dates.endDate.slice(5)}
                        </span>
                      </p>
                    </div>

                    {/* Travelers & Group */}
                    <div className="p-2.5 rounded-2xl bg-slate-850/60 border border-slate-800/80 space-y-1">
                      <div className="flex items-center space-x-1.5 text-slate-400 text-[10px] uppercase font-semibold">
                        <Users className="w-3 h-3 text-teal-400" />
                        <span>Travelers</span>
                      </div>
                      <p className="font-bold text-white text-xs">
                        {trip.travelers.count} Person{trip.travelers.count > 1 ? 's' : ''} •{' '}
                        <span className="capitalize text-slate-300 font-medium">
                          {trip.travelers.type}
                        </span>
                      </p>
                    </div>

                    {/* Total Budget */}
                    <div className="p-2.5 rounded-2xl bg-slate-850/60 border border-slate-800/80 space-y-1">
                      <div className="flex items-center space-x-1.5 text-slate-400 text-[10px] uppercase font-semibold">
                        <IndianRupee className="w-3 h-3 text-emerald-400" />
                        <span>Total Budget</span>
                      </div>
                      <p className="font-bold text-emerald-400 text-xs">
                        ₹{trip.budget.total.toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">
                          (₹{trip.budget.perPersonCost.toLocaleString()}/pp)
                        </span>
                      </p>
                    </div>

                    {/* Route Details */}
                    <div className="p-2.5 rounded-2xl bg-slate-850/60 border border-slate-800/80 space-y-1">
                      <div className="flex items-center space-x-1.5 text-slate-400 text-[10px] uppercase font-semibold">
                        <Navigation className="w-3 h-3 text-amber-400" />
                        <span>Route & Transit</span>
                      </div>
                      <p className="font-bold text-white text-xs truncate">
                        {trip.route.originCity} → {trip.route.destinationCity}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {trip.route.totalDistanceKm} km • {trip.route.transitMode}
                      </p>
                    </div>
                  </div>

                  {/* Highlights Strip: Places & PDF History */}
                  <div className="px-4 py-1 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/60 pt-2">
                    <div className="flex items-center space-x-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        <strong className="text-white font-bold">{visitedPlacesCount}</strong> /{' '}
                        {totalPlacesCount} Places Visited
                      </span>
                    </div>

                    <button
                      onClick={() => setPdfHistoryTrip(trip)}
                      className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{(trip.pdfHistory || []).length} PDFs Saved</span>
                    </button>
                  </div>

                  {/* Accordion Toggle: Full Dossier (Route, Places, Schedule) */}
                  <div className="px-4">
                    <button
                      onClick={() => setExpandedTripId(isExpanded ? null : trip.id)}
                      className="w-full py-2 px-3 rounded-2xl bg-slate-850/80 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 flex items-center justify-between transition cursor-pointer"
                    >
                      <span className="flex items-center space-x-1.5">
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isExpanded ? 'Hide Trip Dossier' : 'Inspect Full Trip Dossier'}</span>
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>

                  {/* Expanded Dossier Body */}
                  {isExpanded && (
                    <div className="px-4 py-3 space-y-4 bg-slate-950/40 border-t border-b border-slate-800/80 text-xs">
                      {/* Selected Places Checklist */}
                      <div className="space-y-2">
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-cyan-400 flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Attractions & Places Checklist</span>
                        </h4>
                        <div className="grid grid-cols-1 gap-1.5">
                          {(trip.selectedPlaces || []).map((place) => (
                            <div
                              key={place.id}
                              className={`p-2 rounded-xl border flex items-center justify-between transition ${
                                place.visited
                                  ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                                  : 'bg-slate-850/70 border-slate-800 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center space-x-2.5 truncate">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePlaceVisited(trip, place.id)}
                                  className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                                    place.visited
                                      ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                      : 'border-slate-600 hover:border-slate-400'
                                  }`}
                                >
                                  {place.visited && <Check className="w-3 h-3" />}
                                </button>
                                <div className="truncate">
                                  <p className="font-bold text-xs truncate text-white">
                                    {place.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400 truncate">
                                    {place.category} • Ticket: ₹{place.ticketPrice}
                                    {place.timings ? ` • ${place.timings}` : ''}
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                Day {place.dayAssigned || 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Route Waypoints & Highway Summary */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-cyan-400 flex items-center space-x-1">
                          <Navigation className="w-3 h-3" />
                          <span>Highway Route & Stops</span>
                        </h4>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {trip.route.routeSummary}
                        </p>
                        {trip.route.scenicStops && trip.route.scenicStops.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {trip.route.scenicStops.map((stop, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-slate-800 text-[10px] text-slate-300 border border-slate-700"
                              >
                                📍 {stop}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Day by Day Quick Itinerary */}
                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        <h4 className="text-[11px] uppercase tracking-wider font-bold text-cyan-400 flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>Day-by-Day Schedule Highlights</span>
                        </h4>
                        <div className="space-y-2">
                          {(trip.itinerary || []).map((day) => (
                            <div
                              key={day.day}
                              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1 text-xs"
                            >
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-black text-cyan-300">Day {day.day}: {day.theme}</span>
                                <span className="text-emerald-400 font-bold">₹{day.dailyCostEstimate?.toLocaleString()}</span>
                              </div>
                              {day.morningSlot?.activity && (
                                <p className="text-[11px] text-slate-300">
                                  <strong className="text-slate-400">Morning:</strong> {day.morningSlot.activity}
                                </p>
                              )}
                              {day.afternoonSlot?.activity && (
                                <p className="text-[11px] text-slate-300">
                                  <strong className="text-slate-400">Afternoon:</strong> {day.afternoonSlot.activity}
                                </p>
                              )}
                              {day.eveningSlot?.activity && (
                                <p className="text-[11px] text-slate-300">
                                  <strong className="text-slate-400">Evening:</strong> {day.eveningSlot.activity}
                                </p>
                              )}
                              {day.recommendedFood && (
                                <p className="text-[10px] text-amber-300/90 italic">
                                  🍽️ Food: {day.recommendedFood}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Notes / Reminders */}
                      {trip.notes && (
                        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                          <span className="font-bold text-cyan-300">Travel Notes:</span>
                          <p>{trip.notes}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 6 CRUD Action Buttons */}
                  <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2">
                    {/* 1. REOPEN TRIP (Primary) */}
                    <button
                      onClick={() => {
                        if (onReopenTrip) {
                          onReopenTrip(trip);
                        } else {
                          onShowMessage?.(`Reopening ${trip.title}...`, 'info');
                        }
                      }}
                      className="flex-1 min-w-[130px] py-2.5 px-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:opacity-95 text-slate-950 font-black text-xs shadow-md shadow-cyan-500/20 flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Reopen Trip</span>
                    </button>

                    {/* 2. EDIT TRIP */}
                    <button
                      onClick={() => setEditTrip(trip)}
                      title="Edit Trip Parameters"
                      className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center space-x-1 cursor-pointer active:scale-95 transition"
                    >
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Edit</span>
                    </button>

                    {/* 3. DUPLICATE TRIP */}
                    <button
                      onClick={() => handleDuplicate(trip.id)}
                      title="Duplicate Trip"
                      className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center space-x-1 cursor-pointer active:scale-95 transition"
                    >
                      <Copy className="w-3.5 h-3.5 text-teal-400" />
                      <span>Duplicate</span>
                    </button>

                    {/* 4. PDF HISTORY & EXPORT */}
                    <button
                      onClick={() => setPdfHistoryTrip(trip)}
                      title="View Generated PDFs"
                      className="py-2.5 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center space-x-1 cursor-pointer active:scale-95 transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-amber-400" />
                      <span>PDFs ({(trip.pdfHistory || []).length})</span>
                    </button>

                    {/* 5. DELETE TRIP */}
                    <button
                      onClick={() => setDeleteConfirmTrip(trip)}
                      title="Delete Trip"
                      className="p-2.5 rounded-2xl bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/40 transition cursor-pointer active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2 & 3: BOOKINGS & PASSES */}
      {(selectedTab === 'upcoming' || selectedTab === 'completed') && (
        <div className="px-5 space-y-4 pt-3">
          {(selectedTab === 'upcoming' ? upcomingBookings : completedBookings).length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-3 my-4">
              <Ticket className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-200">No {selectedTab} bookings</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Plan your next getaway with AI recommendations and book with instant confirmation.
              </p>
              <button
                onClick={onNavigateToExplore}
                className="mt-2 px-5 py-2.5 rounded-2xl bg-cyan-500 text-slate-950 font-bold text-xs shadow-md active:scale-95 transition cursor-pointer inline-flex items-center space-x-1.5"
              >
                <Compass className="w-4 h-4" />
                <span>Explore Destinations</span>
              </button>
            </div>
          ) : (
            (selectedTab === 'upcoming' ? upcomingBookings : completedBookings).map((booking) => (
              <div
                key={booking.id}
                id={`booking-card-${booking.id}`}
                className="rounded-3xl bg-slate-900/90 border border-slate-800/90 overflow-hidden shadow-lg space-y-3 p-4"
              >
                {/* Header row */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-cyan-400">
                      {booking.bookingRef}
                    </span>
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-400">
                      {booking.type}
                    </span>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>{booking.status}</span>
                  </span>
                </div>

                {/* Title and destination */}
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-white leading-snug">
                    {booking.title}
                  </h4>
                  <div className="flex items-center space-x-1 text-xs text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>{booking.destination}</span>
                  </div>
                </div>

                {/* Details & Dates */}
                <div className="p-3 rounded-2xl bg-slate-850/80 border border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{booking.dates}</span>
                    </div>
                    {booking.guests && (
                      <span>
                        {booking.guests} Guest{booking.guests > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                    <span className="text-slate-400">Amount Paid:</span>
                    <span className="font-bold text-emerald-400 text-sm">
                      ₹{booking.amountPaid.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 pt-1">
                  <button
                    onClick={() => setSelectedTicket(booking)}
                    className="flex-1 py-2 px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                    <span>View Pass & QR</span>
                  </button>

                  {/* Direct Official Booking Portal Link */}
                  {booking.type === 'train' || booking.travelMode === 'train' ? (
                    <a
                      href={getRealTrainBookingUrls(booking.origin || 'Bengaluru', booking.destination).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/40 flex items-center space-x-1 transition cursor-pointer"
                      title="Open on IRCTC / ConfirmTkt"
                    >
                      <Train className="w-3.5 h-3.5 text-amber-400" />
                      <span>IRCTC ↗</span>
                    </a>
                  ) : booking.type === 'hotel' ? (
                    <a
                      href={getRealHotelBookingUrls(booking.hotelDetails?.hotelName || booking.title, booking.destination).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-2xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-bold text-xs border border-indigo-500/40 flex items-center space-x-1 transition cursor-pointer"
                      title="Open on Booking.com"
                    >
                      <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Booking.com ↗</span>
                    </a>
                  ) : booking.type === 'flight' || booking.travelMode === 'flight' ? (
                    <a
                      href={getRealFlightBookingUrls(booking.origin || 'Bengaluru', booking.destination).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold text-xs border border-sky-500/40 flex items-center space-x-1 transition cursor-pointer"
                      title="Open on Google Flights"
                    >
                      <Plane className="w-3.5 h-3.5 text-sky-400" />
                      <span>Flights ↗</span>
                    </a>
                  ) : (
                    <a
                      href={getRealBusBookingUrls(booking.origin || 'Bengaluru', booking.destination).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-xs border border-emerald-500/40 flex items-center space-x-1 transition cursor-pointer"
                      title="Open on RedBus"
                    >
                      <Bus className="w-3.5 h-3.5 text-emerald-400" />
                      <span>RedBus ↗</span>
                    </a>
                  )}

                  {onStartLiveTrip && (
                    <button
                      onClick={() => onStartLiveTrip(booking.destination)}
                      className="py-2 px-2.5 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-xs border border-cyan-500/40 flex items-center space-x-1 transition cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Live</span>
                    </button>
                  )}
                </div>

                {/* Instant WhatsApp & SMS Ticket Delivery Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                    <Smartphone className="w-3 h-3 text-emerald-400" />
                    <span>Send Ticket to Phone:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTicketToSend(booking)}
                      className="px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
                      title="Send ticket via WhatsApp"
                    >
                      <MessageSquare className="w-3 h-3 text-emerald-400 fill-current" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketToSend(booking)}
                      className="px-2.5 py-1 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
                      title="Send ticket via SMS"
                    >
                      <Smartphone className="w-3 h-3 text-sky-400" />
                      <span>SMS</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* RENAME TRIP MODAL */}
      <RenameTripModal
        isOpen={!!renameTrip}
        trip={renameTrip}
        onClose={() => setRenameTrip(null)}
        onSave={handleRename}
      />

      {/* EDIT SAVED TRIP MODAL */}
      <EditSavedTripModal
        isOpen={!!editTrip}
        trip={editTrip}
        onClose={() => setEditTrip(null)}
        onSave={handleEdit}
        onShowMessage={onShowMessage}
      />

      {/* TRIP PDF HISTORY MODAL */}
      <TripPdfHistoryModal
        isOpen={!!pdfHistoryTrip}
        trip={pdfHistoryTrip}
        onClose={() => setPdfHistoryTrip(null)}
        onPdfGenerated={(newRec) => {
          if (pdfHistoryTrip) {
            setSavedTrips((prev) =>
              prev.map((t) =>
                t.id === pdfHistoryTrip.id
                  ? { ...t, pdfHistory: [newRec, ...(t.pdfHistory || [])] }
                  : t
              )
            );
          }
        }}
        onShowMessage={onShowMessage}
      />

      {/* CREATE NEW TRIP MODAL */}
      <CreateTripModal
        isOpen={isCreateModalOpen}
        userEmail={activeAccount}
        onClose={() => setIsCreateModalOpen(false)}
        onTripCreated={(newTrip) => {
          setSavedTrips((prev) => [newTrip, ...prev]);
        }}
        onShowMessage={onShowMessage}
      />

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmTrip && (
        <div
          id="delete-trip-confirm-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setDeleteConfirmTrip(null)}
        >
          <div
            id="delete-trip-confirm-content"
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 text-slate-100 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-white">Delete Saved Trip?</h3>
              <p className="text-xs text-slate-400">
                Are you sure you want to delete <strong className="text-white">"{deleteConfirmTrip.title}"</strong>? This will permanently remove its route, schedule, and PDF generation history from your account.
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmTrip(null)}
                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
              >
                Keep Trip
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmTrip.id)}
                className="flex-1 py-3 rounded-2xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-lg shadow-rose-500/20"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Ticket Modal */}
      {selectedTicket && (
        <div
          id="digital-ticket-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            id="digital-ticket-modal-content"
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h4 className="text-sm font-bold text-white">MG Verified Digital Pass</h4>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Ticket Body */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-cyan-950/40 to-slate-950 border border-cyan-500/30 text-center space-y-3">
              <div className="w-32 h-32 mx-auto bg-white p-2 rounded-2xl flex items-center justify-center shadow-lg">
                <QrCode className="w-28 h-28 text-slate-950" />
              </div>
              <p className="font-mono text-xs font-bold text-cyan-300">
                {selectedTicket.bookingRef}
              </p>
              <h5 className="text-sm font-bold text-white">{selectedTicket.title}</h5>
              <p className="text-xs text-slate-300">{selectedTicket.destination}</p>
              <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex justify-between">
                <span>{selectedTicket.dates}</span>
                <span className="font-bold text-emerald-400">
                  ₹{selectedTicket.amountPaid.toLocaleString()}
                </span>
              </div>

              {/* Direct Link to Official Booking Portal */}
              <div className="pt-2 border-t border-slate-800">
                <a
                  href={
                    selectedTicket.type === 'train' || selectedTicket.travelMode === 'train'
                      ? getRealTrainBookingUrls(selectedTicket.origin || 'Bengaluru', selectedTicket.destination).primaryUrl
                      : selectedTicket.type === 'hotel'
                      ? getRealHotelBookingUrls(selectedTicket.hotelDetails?.hotelName || selectedTicket.title, selectedTicket.destination).primaryUrl
                      : selectedTicket.type === 'flight' || selectedTicket.travelMode === 'flight'
                      ? getRealFlightBookingUrls(selectedTicket.origin || 'Bengaluru', selectedTicket.destination).primaryUrl
                      : getRealBusBookingUrls(selectedTicket.origin || 'Bengaluru', selectedTicket.destination).primaryUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <span>
                    {selectedTicket.type === 'train' || selectedTicket.travelMode === 'train'
                      ? 'Open on Official IRCTC / ConfirmTkt Portal'
                      : selectedTicket.type === 'hotel'
                      ? 'Open on Official Booking.com'
                      : selectedTicket.type === 'flight' || selectedTicket.travelMode === 'flight'
                      ? 'Open on Google Flights'
                      : 'Open on RedBus (Official)'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Direct WhatsApp & SMS dispatch buttons */}
              <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedTicket;
                    setSelectedTicket(null);
                    setTicketToSend(t);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-600/20 active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5 fill-current" />
                  <span>Send to WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const t = selectedTicket;
                    setSelectedTicket(null);
                    setTicketToSend(t);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-sky-600/20 active:scale-95"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send via SMS</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              {onShareBooking && (
                <button
                  onClick={() => {
                    const t = selectedTicket;
                    setSelectedTicket(null);
                    onShareBooking(t);
                  }}
                  className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-cyan-500/40 flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4 text-cyan-400" />
                  <span>Share Itinerary</span>
                </button>
              )}
              <button
                onClick={() => {
                  onShowMessage?.('Digital Boarding Pass saved to device offline wallet.', 'success');
                  setSelectedTicket(null);
                }}
                className="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md cursor-pointer active:scale-95 transition"
              >
                Save Pass
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL SEND TICKET VIA WHATSAPP & SMS MODAL */}
      <SendTicketModal
        isOpen={!!ticketToSend}
        booking={ticketToSend}
        defaultPhone="+91 98765 43210"
        defaultName={ticketToSend?.username || 'Traveler'}
        onClose={() => setTicketToSend(null)}
        onSuccess={(msg) => onShowMessage?.(msg, 'success')}
      />
    </div>
  );
};

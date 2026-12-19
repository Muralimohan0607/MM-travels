import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  Calendar,
  Users,
  IndianRupee,
  MapPin,
  Navigation,
  CheckCircle2,
  FileText,
  Clock,
  Sparkles,
  Save,
} from 'lucide-react';
import { SavedTrip, EditTripPayload } from '../types/savedTrip';
import { TripTier } from '../types/travel';

interface EditSavedTripModalProps {
  isOpen: boolean;
  trip: SavedTrip | null;
  onClose: () => void;
  onSave: (tripId: string, updates: EditTripPayload) => Promise<void>;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const EditSavedTripModal: React.FC<EditSavedTripModalProps> = ({
  isOpen,
  trip,
  onClose,
  onSave,
  onShowMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'basics' | 'budget' | 'route' | 'places'>('basics');
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalDays, setTotalDays] = useState(4);
  const [travelersCount, setTravelersCount] = useState(2);
  const [travelerType, setTravelerType] = useState<'solo' | 'couple' | 'family' | 'friends'>('couple');
  const [tripTier, setTripTier] = useState<TripTier>('standard');
  const [totalBudget, setTotalBudget] = useState(15000);
  const [originCity, setOriginCity] = useState('Bengaluru');
  const [transitMode, setTransitMode] = useState('Private AC Cab');
  const [notes, setNotes] = useState('');
  const [selectedPlaces, setSelectedPlaces] = useState<SavedTrip['selectedPlaces']>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (trip) {
      setTitle(trip.title);
      setStartDate(trip.dates.startDate);
      setEndDate(trip.dates.endDate);
      setTotalDays(trip.dates.totalDays);
      setTravelersCount(trip.travelers.count);
      setTravelerType(trip.travelers.type);
      setTripTier(trip.budget.tier);
      setTotalBudget(trip.budget.total);
      setOriginCity(trip.route.originCity);
      setTransitMode(trip.route.transitMode);
      setNotes(trip.notes || '');
      setSelectedPlaces(trip.selectedPlaces || []);
      setActiveTab('basics');
    }
  }, [trip]);

  if (!isOpen || !trip) return null;

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val && totalDays > 0) {
      const start = new Date(val);
      const end = new Date(start.getTime() + (totalDays - 1) * 86400000);
      setEndDate(end.toISOString().split('T')[0]);
    }
  };

  const handleDaysChange = (days: number) => {
    const validDays = Math.max(1, Math.min(14, days));
    setTotalDays(validDays);
    if (startDate) {
      const start = new Date(startDate);
      const end = new Date(start.getTime() + (validDays - 1) * 86400000);
      setEndDate(end.toISOString().split('T')[0]);
    }
  };

  const handleTogglePlace = (placeId: string) => {
    setSelectedPlaces((prev) =>
      prev.map((p) => (p.id === placeId ? { ...p, included: !p.included } : p))
    );
  };

  const handleToggleVisited = (placeId: string) => {
    setSelectedPlaces((prev) =>
      prev.map((p) => (p.id === placeId ? { ...p, visited: !p.visited } : p))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onShowMessage?.('Trip title cannot be empty', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await onSave(trip.id, {
        title: title.trim(),
        startDate,
        endDate,
        totalDays,
        travelersCount,
        travelerType,
        tripTier,
        totalBudget,
        originCity,
        transitMode,
        notes: notes.trim(),
        selectedPlaces,
      });
      onShowMessage?.('Trip details updated successfully!', 'success');
      onClose();
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to save changes', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      id="edit-trip-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="edit-trip-modal-content"
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Edit Saved Trip</h2>
              <p className="text-xs text-slate-400">{trip.destination.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 pb-1 border-b border-slate-800/80 flex space-x-2 bg-slate-950/40">
          {[
            { id: 'basics', label: 'Basics & Dates', icon: Calendar },
            { id: 'budget', label: 'Budget & Tier', icon: IndianRupee },
            { id: 'route', label: 'Route & Transit', icon: Navigation },
            { id: 'places', label: `Places (${selectedPlaces.length})`, icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
          {activeTab === 'basics' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Trip Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Trip Name"
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Duration (Days)
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleDaysChange(totalDays - 1)}
                      className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-black text-white text-sm">
                      {totalDays} Days
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDaysChange(totalDays + 1)}
                      className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Travelers Count
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setTravelersCount(Math.max(1, travelersCount - 1))}
                      className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-black text-white text-sm">
                      {travelersCount} Person{travelersCount > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTravelersCount(Math.min(10, travelersCount + 1))}
                      className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Traveler Group Style
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['solo', 'couple', 'family', 'friends'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setTravelerType(type)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                        travelerType === type
                          ? 'bg-cyan-500 text-slate-950 shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Trip Notes & Packing Checklist Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Add custom notes, reminders, or vehicle driver contact numbers..."
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          )}

          {activeTab === 'budget' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Budget Comfort Tier
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['budget', 'standard', 'luxury'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setTripTier(tier)}
                      className={`py-2.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer flex flex-col items-center justify-center ${
                        tripTier === tier
                          ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{tier}</span>
                      <span className="text-[10px] opacity-80">
                        {tier === 'budget' ? 'Homestays & Transit' : tier === 'standard' ? '3★/4★ & AC Cab' : '5★ Resort & SUV'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Total Estimated Budget (₹ INR)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(Number(e.target.value) || 0)}
                    step={500}
                    className="w-full pl-8 pr-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 grid grid-cols-2 gap-3 text-center">
                <div className="p-2.5 rounded-xl bg-slate-900">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Per Person</span>
                  <p className="text-sm font-black text-cyan-400">
                    ₹{Math.round(totalBudget / Math.max(1, travelersCount)).toLocaleString()}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Daily Average</span>
                  <p className="text-sm font-black text-emerald-400">
                    ₹{Math.round(totalBudget / Math.max(1, totalDays)).toLocaleString()} /day
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'route' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Departure / Origin City
                </label>
                <select
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
                >
                  {['Bengaluru', 'Mysuru', 'Chennai', 'Hyderabad', 'Kochi', 'Mumbai', 'Pune', 'Coimbatore'].map(
                    (city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Transit Mode
                </label>
                <select
                  value={transitMode}
                  onChange={(e) => setTransitMode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
                >
                  <option value="Private AC Cab">Private AC Cab (Sedan / SUV)</option>
                  <option value="Self-Drive SUV">Self-Drive SUV / Car</option>
                  <option value="Scenic Train">Scenic Train / Mountain Railway</option>
                  <option value="Express Bus">Express AC Sleeper Bus</option>
                  <option value="Flight">Flight + Local Rental</option>
                </select>
              </div>

              <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Destination:</span>
                  <span className="font-bold text-white">{trip.destination.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Estimated Distance:</span>
                  <span className="font-bold text-cyan-400">{trip.route.totalDistanceKm} km</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Drive Time:</span>
                  <span className="font-bold text-emerald-400">{trip.route.estimatedDriveTime}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'places' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Manage which attractions are included in your itinerary and check off places you have already visited.
              </p>

              <div className="space-y-2">
                {selectedPlaces.map((place) => (
                  <div
                    key={place.id}
                    className={`p-3 rounded-2xl border transition flex items-center justify-between ${
                      place.included
                        ? 'bg-slate-800/80 border-slate-700'
                        : 'bg-slate-900/50 border-slate-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePlace(place.id)}
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                          place.included
                            ? 'bg-cyan-500 border-cyan-500 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {place.included && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </button>
                      <div>
                        <h4 className="text-xs font-bold text-white">{place.name}</h4>
                        <div className="flex items-center space-x-2 text-[10px] text-slate-400">
                          <span>{place.category}</span>
                          <span>•</span>
                          <span>Ticket: ₹{place.ticketPrice}</span>
                          {place.timings && (
                            <>
                              <span>•</span>
                              <span>{place.timings}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleVisited(place.id)}
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer flex items-center space-x-1 ${
                        place.visited
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{place.visited ? 'Visited' : 'Mark Visited'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:opacity-95 text-slate-950 font-black text-xs transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-500/20"
            >
              {isSaving ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Update Trip</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

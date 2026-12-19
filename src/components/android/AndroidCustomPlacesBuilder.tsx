import React, { useState } from 'react';
import {
  Sparkles,
  MapPin,
  Clock,
  Coins,
  Plus,
  Trash2,
  Check,
  X,
  Sliders,
  Compass,
  Navigation,
  DollarSign,
  Star,
  Info,
  ChevronDown,
  ChevronUp,
  Tag,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Destination, Place } from '../../types/travel';

interface AndroidCustomPlacesBuilderProps {
  destination: Destination;
  includedPlaceIds: string[];
  customAddedPlaces: Place[];
  onTogglePlace: (placeId: string) => void;
  onRemovePlace: (placeId: string) => void;
  onAddPlace: (placeId: string) => void;
  onAddNewCustomPlace: (place: Partial<Place>) => void;
  onPlanRoute?: () => void;
  onViewBudget?: () => void;
  onSwitchToPackage?: () => void;
  onOpenAttraction?: (place: Place) => void;
}

export const AndroidCustomPlacesBuilder: React.FC<AndroidCustomPlacesBuilderProps> = ({
  destination,
  includedPlaceIds,
  customAddedPlaces,
  onTogglePlace,
  onRemovePlace,
  onAddPlace,
  onAddNewCustomPlace,
  onPlanRoute,
  onViewBudget,
  onSwitchToPackage,
  onOpenAttraction,
}) => {
  const [isAddCustomOpen, setIsAddCustomOpen] = useState<boolean>(false);
  const [newPlaceName, setNewPlaceName] = useState<string>('');
  const [newPlaceCategory, setNewPlaceCategory] = useState<string>('Scenic & Nature');
  const [newPlaceTime, setNewPlaceTime] = useState<string>('2 hours');
  const [newPlaceFee, setNewPlaceFee] = useState<string>('0');
  const [savedSuccessAlert, setSavedSuccessAlert] = useState<boolean>(false);

  // Combine default destination places with user-created custom places
  const allAvailablePlaces: Place[] = [
    ...(destination.places || []),
    ...(customAddedPlaces || []),
  ];

  // Divide into currently included vs available to add
  const includedPlaces = allAvailablePlaces.filter((p) =>
    includedPlaceIds.includes(p.id)
  );
  const excludedPlaces = allAvailablePlaces.filter(
    (p) => !includedPlaceIds.includes(p.id)
  );

  // Parse hours from string like "2 hours", "1.5 hours", "3-4 hrs"
  const parseHours = (timeStr?: string): number => {
    if (!timeStr) return 2;
    const match = timeStr.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[1]) : 2;
  };

  // Dynamic real-time calculations
  const totalHours = includedPlaces.reduce(
    (acc, p) => acc + parseHours(p.timeNeeded),
    0
  );
  const recommendedDays = Math.max(1, Math.ceil(totalHours / 5));
  const totalEntryFees = includedPlaces.reduce(
    (acc, p) => acc + (p.entryFee || 0),
    0
  );

  const baseDailyRate = destination.estimatedBudgetPerDay?.standard || 2500;
  const estimatedCustomBudget =
    baseDailyRate * recommendedDays + totalEntryFees + 1500;

  const handleCreateCustomPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceName.trim()) return;

    const newPlace: Partial<Place> = {
      id: `custom-spot-${Date.now()}`,
      name: newPlaceName.trim(),
      category: newPlaceCategory,
      timeNeeded: newPlaceTime,
      entryFee: parseInt(newPlaceFee, 10) || 0,
      description: `Custom traveler spot added to ${destination.name} itinerary.`,
      rating: 4.8,
      reviewsCount: 1,
      images: [
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
      ],
      highlight: 'Personally customized spot on your travel bucket list.',
      recommendedTimeSlot: 'morning',
    };

    onAddNewCustomPlace(newPlace);
    setNewPlaceName('');
    setNewPlaceFee('0');
    setIsAddCustomOpen(false);
  };

  const handleSaveTrip = () => {
    setSavedSuccessAlert(true);
    setTimeout(() => setSavedSuccessAlert(false), 3000);
  };

  return (
    <div className="space-y-3.5">
      {/* Format Header Card (Solid Color Glass UI) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-950/70 via-slate-900/80 to-emerald-950/70 backdrop-blur-xl border border-emerald-500/30 p-3.5 shadow-[0_8px_32px_rgba(16,185,129,0.15)]">
        <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold shadow-[0_0_10px_rgba(16,185,129,0.3)]">
            <Sliders className="w-3 h-3 text-emerald-300" />
            <span>Format 2: Custom Places Builder</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[9px] font-bold">
            Add & Remove Places
          </span>
        </div>

        <h3 className="text-sm font-extrabold text-white leading-snug">
          Build Your Own {destination.name} Itinerary
        </h3>
        <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
          Add sights, remove unwanted spots, or add your own hidden gems. Real-time duration, transit stops, and budget adapt dynamically!
        </p>

        {/* Dynamic Real-Time Stats Grid (Solid Glass Cards) */}
        <div className="grid grid-cols-4 gap-1.5 mt-3 pt-2.5 border-t border-slate-800/80">
          <div className="p-2 rounded-xl bg-slate-900/90 border border-emerald-500/20 text-center">
            <p className="text-xs font-black text-emerald-300">
              {includedPlaces.length}/{allAvailablePlaces.length}
            </p>
            <p className="text-[8px] text-slate-400">Spots In Trip</p>
          </div>
          <div className="p-2 rounded-xl bg-slate-900/90 border border-cyan-500/20 text-center">
            <p className="text-xs font-black text-cyan-300">
              {totalHours}h
            </p>
            <p className="text-[8px] text-slate-400">~{recommendedDays} Days</p>
          </div>
          <div className="p-2 rounded-xl bg-slate-900/90 border border-amber-500/20 text-center">
            <p className="text-xs font-black text-amber-300">
              ₹{totalEntryFees}
            </p>
            <p className="text-[8px] text-slate-400">Entry Passes</p>
          </div>
          <div className="p-2 rounded-xl bg-slate-900/90 border border-purple-500/20 text-center">
            <p className="text-xs font-black text-purple-300 truncate">
              ₹{estimatedCustomBudget.toLocaleString()}
            </p>
            <p className="text-[8px] text-slate-400">Est. Total</p>
          </div>
        </div>
      </div>

      {/* 1. CURRENTLY INCLUDED PLACES (With "✕ Remove" button) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200 px-1">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>Places in Your Custom Trip ({includedPlaces.length})</span>
          </span>
          <span className="text-[9px] text-emerald-400 font-semibold">Live Selected</span>
        </div>

        {includedPlaces.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-1.5">
            <p className="text-xs text-slate-400">No places selected yet.</p>
            <p className="text-[10px] text-slate-500">
              Add places from the available list below to craft your itinerary.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {includedPlaces.map((place) => (
              <div
                key={place.id}
                className="p-2.5 rounded-2xl bg-slate-900/85 backdrop-blur-md border border-emerald-500/30 hover:border-emerald-400/50 flex items-center justify-between gap-2.5 transition-all shadow-sm"
              >
                <div
                  onClick={() => onOpenAttraction?.(place)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer"
                >
                  <img
                    src={place.images && place.images[0] ? place.images[0] : destination.heroImage}
                    alt={place.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-700/60"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-[11px] font-bold text-white truncate">{place.name}</h4>
                      <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/20 text-emerald-300 text-[8px] font-bold shrink-0">
                        In Trip
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-slate-400 mt-0.5">
                      <span className="text-cyan-300 font-medium">{place.category}</span>
                      <span>•</span>
                      <span>{place.timeNeeded || '2 hrs'}</span>
                      <span>•</span>
                      <span className="text-amber-400 font-semibold">
                        {place.entryFee ? `₹${place.entryFee}` : 'Free Entry'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Remove Button (Solid Rose Glass UI) */}
                <button
                  onClick={() => onRemovePlace(place.id)}
                  title="Remove this place from your destination trip"
                  className="px-2 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 hover:text-rose-200 border border-rose-500/30 font-bold text-[9px] flex items-center gap-1 transition-all active:scale-90 shrink-0 cursor-pointer shadow-[0_0_10px_rgba(244,63,94,0.15)]"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. AVAILABLE PLACES TO ADD (With "+ Add to Trip" button) */}
      {excludedPlaces.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-200 px-1">
            <span className="flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span>Available Places to Add ({excludedPlaces.length})</span>
            </span>
            <span className="text-[9px] text-slate-400 font-medium">Tap to Include</span>
          </div>

          <div className="space-y-2">
            {excludedPlaces.map((place) => (
              <div
                key={place.id}
                className="p-2.5 rounded-2xl bg-slate-900/60 backdrop-blur-md border border-slate-800 hover:border-cyan-500/40 flex items-center justify-between gap-2.5 transition-all"
              >
                <div
                  onClick={() => onOpenAttraction?.(place)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer opacity-75 hover:opacity-100 transition-opacity"
                >
                  <img
                    src={place.images && place.images[0] ? place.images[0] : destination.heroImage}
                    alt={place.name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-700/60 grayscale-[30%]"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[10px] font-bold text-slate-200 truncate">{place.name}</h4>
                    <div className="flex items-center gap-1.5 text-[8px] text-slate-400 mt-0.5">
                      <span className="text-cyan-300">{place.category}</span>
                      <span>•</span>
                      <span>{place.timeNeeded || '2 hrs'}</span>
                      <span>•</span>
                      <span>{place.entryFee ? `₹${place.entryFee}` : 'Free'}</span>
                    </div>
                  </div>
                </div>

                {/* Add to Trip Button (Solid Cyan Glass UI) */}
                <button
                  onClick={() => onAddPlace(place.id)}
                  title="Add this place to your trip"
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-cyan-200 border border-cyan-500/40 font-bold text-[9px] flex items-center gap-1 transition-all active:scale-95 shrink-0 cursor-pointer shadow-[0_0_10px_rgba(6,182,212,0.15)]"
                >
                  <Plus className="w-3 h-3 text-cyan-400" />
                  <span>Add to Trip</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ADD NEW CUSTOM SPOT FORM (Expandable Solid Glass Drawer) */}
      <div className="rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 p-3 space-y-2.5">
        <button
          onClick={() => setIsAddCustomOpen(!isAddCustomOpen)}
          className="w-full flex items-center justify-between text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-cyan-400" />
            <span>+ Add a Custom Place / Spot in {destination.name}</span>
          </span>
          {isAddCustomOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {isAddCustomOpen && (
          <form onSubmit={handleCreateCustomPlace} className="space-y-2.5 pt-2 border-t border-slate-800 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-slate-300 block mb-1">
                Spot / Attraction Name:
              </label>
              <input
                type="text"
                placeholder="e.g. Secret Sunset Cliff, Bamboo Walk, Old Lighthouse"
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[9px] font-semibold text-slate-300 block mb-1">Category:</label>
                <select
                  value={newPlaceCategory}
                  onChange={(e) => setNewPlaceCategory(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-[10px] focus:outline-none"
                >
                  <option value="Scenic & Nature">Scenic</option>
                  <option value="Heritage & History">Heritage</option>
                  <option value="Beaches & Adventure">Adventure</option>
                  <option value="Culture & Food">Food & Bazaar</option>
                  <option value="Viewpoint">Viewpoint</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-semibold text-slate-300 block mb-1">Time Needed:</label>
                <select
                  value={newPlaceTime}
                  onChange={(e) => setNewPlaceTime(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-[10px] focus:outline-none"
                >
                  <option value="1 hour">1 Hour</option>
                  <option value="2 hours">2 Hours</option>
                  <option value="3 hours">3 Hours</option>
                  <option value="4 hours">Half Day (4h)</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-semibold text-slate-300 block mb-1">Entry Fee (₹):</label>
                <input
                  type="number"
                  min="0"
                  value={newPlaceFee}
                  onChange={(e) => setNewPlaceFee(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-[10px] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Add Spot to Itinerary</span>
            </button>
          </form>
        )}
      </div>

      {/* Success alert */}
      {savedSuccessAlert && (
        <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <p className="font-bold">Custom Itinerary Saved!</p>
            <p className="text-[10px] text-emerald-300">
              {includedPlaces.length} places saved to your personalized travel plan.
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons for Custom Itinerary */}
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-2 gap-2">
          {onPlanRoute && (
            <button
              onClick={onPlanRoute}
              className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 text-cyan-300 hover:text-white border border-cyan-500/30 font-bold text-[10px] flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              <Navigation className="w-3 h-3 text-cyan-400" />
              <span>Optimize Route ({includedPlaces.length} stops)</span>
            </button>
          )}

          {onViewBudget && (
            <button
              onClick={onViewBudget}
              className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 text-emerald-300 hover:text-white border border-emerald-500/30 font-bold text-[10px] flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              <DollarSign className="w-3 h-3 text-emerald-400" />
              <span>Budget (₹{estimatedCustomBudget.toLocaleString()})</span>
            </button>
          )}
        </div>

        <button
          onClick={handleSaveTrip}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 text-slate-950" />
          <span>Save Custom Itinerary ({includedPlaces.length} Spots Included)</span>
        </button>

        {onSwitchToPackage && (
          <button
            onClick={onSwitchToPackage}
            className="w-full py-2 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 font-bold text-[10px] flex items-center justify-center gap-1.5 transition-all active:scale-98 cursor-pointer"
          >
            <span>Prefer an all-inclusive tour? View Curated Package →</span>
          </button>
        )}
      </div>
    </div>
  );
};

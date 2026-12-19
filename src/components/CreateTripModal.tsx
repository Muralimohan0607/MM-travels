import React, { useState } from 'react';
import {
  X,
  Compass,
  Calendar,
  Users,
  MapPin,
  Sparkles,
  Check,
} from 'lucide-react';
import { Destination } from '../types/travel';
import { INITIAL_DESTINATIONS } from '../data/travelDatabase';
import { buildSavedTripFromDestination, saveTrip } from '../utils/savedTripService';
import { SavedTrip } from '../types/savedTrip';

interface CreateTripModalProps {
  isOpen: boolean;
  userEmail: string;
  onClose: () => void;
  onTripCreated: (newTrip: SavedTrip) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const CreateTripModal: React.FC<CreateTripModalProps> = ({
  isOpen,
  userEmail,
  onClose,
  onTripCreated,
  onShowMessage,
}) => {
  const [selectedDestId, setSelectedDestId] = useState<string>('coorg');
  const [customDestName, setCustomDestName] = useState('');
  const [days, setDays] = useState(4);
  const [travelers, setTravelers] = useState(2);
  const [tier, setTier] = useState<'budget' | 'standard' | 'luxury'>('standard');
  const [customTitle, setCustomTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      let targetDest: Destination | undefined;

      if (customDestName.trim()) {
        const base = INITIAL_DESTINATIONS[0];
        targetDest = {
          ...base,
          id: `dest-${Date.now()}`,
          name: customDestName.trim(),
          state: 'Karnataka',
          country: 'India',
          heroImage:
            'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
          type: 'Hill Stations',
          rating: 4.8,
          description: `Custom planned holiday to ${customDestName.trim()}`,
          idealDays: days,
        };
      } else {
        targetDest = INITIAL_DESTINATIONS.find((d) => d.id === selectedDestId);
      }

      if (!targetDest) {
        onShowMessage?.('Please select or specify a destination', 'error');
        return;
      }

      const newTrip = buildSavedTripFromDestination(
        targetDest,
        null,
        userEmail,
        customTitle.trim() || undefined
      );

      newTrip.dates.totalDays = days;
      newTrip.travelers.count = travelers;
      newTrip.budget.tier = tier;

      const saved = await saveTrip(userEmail, newTrip);
      onTripCreated(saved);
      onShowMessage?.(`Trip to ${saved.destination.name} saved to your account!`, 'success');
      onClose();
    } catch (err: any) {
      onShowMessage?.(err?.message || 'Failed to create trip', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="create-trip-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="create-trip-modal-content"
        className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 relative text-slate-100 max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Create & Save New Trip</h2>
            <p className="text-xs text-slate-400">Add to account: {userEmail}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Trip Title (Optional)
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Coorg Weekend Mist Retreat"
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Select Destination
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto no-scrollbar p-1">
              {INITIAL_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => {
                    setSelectedDestId(dest.id);
                    setCustomDestName('');
                  }}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center space-x-2 ${
                    selectedDestId === dest.id && !customDestName
                      ? 'bg-cyan-500/20 border-cyan-500/40 text-white'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <div className="truncate">
                    <p className="text-xs font-bold truncate">{dest.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{dest.state}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Or Custom Destination Name
            </label>
            <input
              type="text"
              value={customDestName}
              onChange={(e) => setCustomDestName(e.target.value)}
              placeholder="e.g. Pondicherry, Gokarna, Kodaikanal"
              className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Trip Duration (Days)
              </label>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setDays(Math.max(1, days - 1))}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <span className="flex-1 text-center font-black text-white text-sm">
                  {days} Days
                </span>
                <button
                  type="button"
                  onClick={() => setDays(Math.min(10, days + 1))}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Travelers
              </label>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setTravelers(Math.max(1, travelers - 1))}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <span className="flex-1 text-center font-black text-white text-sm">
                  {travelers}
                </span>
                <button
                  type="button"
                  onClick={() => setTravelers(Math.min(10, travelers + 1))}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Comfort Tier
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['budget', 'standard', 'luxury'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  className={`py-2 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                    tier === t
                      ? 'bg-cyan-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-black text-xs transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-500/20"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating...' : 'Save To Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

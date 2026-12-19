import React, { useState, useEffect } from 'react';
import { Edit3, X, Check, Tag } from 'lucide-react';
import { SavedTrip } from '../types/savedTrip';

interface RenameTripModalProps {
  isOpen: boolean;
  trip: SavedTrip | null;
  onClose: () => void;
  onSave: (tripId: string, newTitle: string) => Promise<void>;
}

export const RenameTripModal: React.FC<RenameTripModalProps> = ({
  isOpen,
  trip,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (trip) {
      setTitle(trip.title);
      setError('');
    }
  }, [trip]);

  if (!isOpen || !trip) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Trip title cannot be empty.');
      return;
    }
    try {
      setIsSubmitting(true);
      setError('');
      await onSave(trip.id, title.trim());
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to rename trip.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="rename-trip-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="rename-trip-modal-content"
        className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4 relative text-slate-100"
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
            <Edit3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Rename Saved Trip</h2>
            <p className="text-xs text-slate-400">{trip.destination.name}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Trip Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Coorg Coffee & Waterfalls Vacation"
              autoFocus
              className="w-full px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition"
            />
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
          </div>

          <div className="p-3 rounded-2xl bg-slate-850/60 border border-slate-800 text-[11px] text-slate-400 flex items-start space-x-2">
            <Tag className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>
              A descriptive title makes it easier to locate itineraries, download associated PDFs, and share with travel companions.
            </span>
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
              disabled={isSubmitting || !title.trim()}
              className="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-black text-xs transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-500/20"
            >
              {isSubmitting ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Name</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

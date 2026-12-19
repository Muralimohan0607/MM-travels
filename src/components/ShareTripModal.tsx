import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Share2,
  Copy,
  Check,
  Download,
  ShieldCheck,
  Calendar,
  Users,
  MapPin,
  FileText,
  ExternalLink,
  Sparkles,
  MessageCircle,
  Mail,
  Send,
  Smartphone,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Destination, TripPlan } from '../types/travel';
import { SharedTripPackage } from '../types/sharedTrip';
import {
  sanitizeTripForSharing,
  publishSharedTrip,
  triggerNativeOrWebShare,
} from '../utils/tripShareService';
import { exportItineraryToPDF } from '../utils/tripPdfGenerator';
import { SafePlaceImage } from './SafePlaceImage';

interface ShareTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripPlan | null;
  destination: Destination | null;
  originCity?: string;
  onShowMessage?: (text: string, type?: 'success' | 'error' | 'info') => void;
  onViewSharedTrip?: (sharedPackage: SharedTripPackage) => void;
}

export const ShareTripModal: React.FC<ShareTripModalProps> = ({
  isOpen,
  onClose,
  trip,
  destination,
  originCity = 'Bengaluru',
  onShowMessage,
  onViewSharedTrip,
}) => {
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [sharedPackage, setSharedPackage] = useState<SharedTripPackage | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && trip && destination) {
      setIsCopied(false);
      setIsPublishing(true);

      // 1. Sanitize to strip all private account info & API keys
      const pkg = sanitizeTripForSharing(trip, destination, originCity);
      setSharedPackage(pkg);
      setShareUrl(pkg.shareUrl);

      // 2. Publish to backend
      publishSharedTrip(pkg)
        .then((res) => {
          if (res.shareUrl) {
            setShareUrl(res.shareUrl);
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsPublishing(false);
        });
    }
  }, [isOpen, trip, destination, originCity]);

  if (!isOpen || !trip || !destination) return null;

  const handleShareNative = async () => {
    if (!sharedPackage) return;
    const res = await triggerNativeOrWebShare(sharedPackage);
    if (res.status === 'shared') {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
      });
      onShowMessage?.(res.message, 'success');
    } else if (res.status === 'copied') {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
      onShowMessage?.('Link copied to clipboard!', 'success');
    } else {
      onShowMessage?.(res.message, 'info');
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 3000);
        onShowMessage?.('Share link copied to clipboard! Ready to paste.', 'success');
      }
    } catch {
      onShowMessage?.(`Share link: ${shareUrl}`, 'info');
    }
  };

  const handleDownloadPDF = async () => {
    if (!sharedPackage) return;
    try {
      setIsDownloadingPdf(true);
      await exportItineraryToPDF(
        sharedPackage.tripPlan,
        destination,
        sharedPackage.budget.vehicleConfig,
        sharedPackage.budget.ticketsConfig,
        originCity,
        true
      );
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
      });
      onShowMessage?.('Trip itinerary PDF downloaded!', 'success');
    } catch (e) {
      console.error('PDF export failed:', e);
      onShowMessage?.('Failed to export PDF', 'error');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const shareText = encodeURIComponent(
    `Check out our ${trip.totalDays}-day travel itinerary for ${destination.name}! View the schedule, attractions, route & budget:`
  );
  const encodedUrl = encodeURIComponent(shareUrl);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base leading-tight">Share Trip Itinerary</h3>
                <p className="text-xs text-slate-400">Android share sheet & secure public link</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
            {/* Security Guarantee Notice */}
            <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-200 leading-relaxed">
                <span className="font-bold text-emerald-300">Privacy Guaranteed: </span>
                Only destination, dates, day schedules, route, attractions & estimated budget are included. Your private account credentials, email, and payment methods are never exposed.
              </div>
            </div>

            {/* Trip Summary Snippet */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-900">
                <SafePlaceImage
                  src={destination.heroImage}
                  alt={destination.name}
                  placeName={destination.name}
                  category={destination.type}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold text-[10px] border border-cyan-500/30">
                    {trip.totalDays} Days
                  </span>
                  <span className="text-[11px] text-amber-300 font-bold">
                    ★ {destination.rating || 4.8}
                  </span>
                </div>
                <h4 className="font-black text-white text-sm truncate mt-0.5">
                  {destination.name}
                </h4>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>{trip.startDate} to {trip.endDate}</span>
                  <span>•</span>
                  <span>{trip.travelersCount} {trip.travelersCount === 1 ? 'traveler' : 'travelers'}</span>
                </p>
                <p className="text-xs font-bold text-emerald-400 mt-1">
                  Budget: ₹{trip.budgetBreakdown.total.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Native Android Share Sheet Button */}
            <button
              id="android-share-sheet-btn"
              onClick={handleShareNative}
              disabled={isPublishing}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 font-black text-sm shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-slate-950 stroke-[2.5]" />
              <span>Share via Android Sheet / Apps</span>
            </button>

            {/* Copy Shareable Link Bar */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span>Shareable Web Link</span>
                {isCopied && <span className="text-emerald-400 font-bold flex items-center gap-1"><Check className="w-3 h-3" /> Copied!</span>}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="share-trip-link-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={handleCopyLink}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500 truncate select-all cursor-pointer"
                />
                <button
                  id="copy-share-trip-link-btn"
                  onClick={handleCopyLink}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                  }`}
                >
                  {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Quick 1-Tap App Shortcuts */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              <a
                href={`https://api.whatsapp.com/send?text=${shareText}%20${encodedUrl}`}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-400 transition text-center"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400 mb-1" />
                <span className="text-[10px] font-semibold">WhatsApp</span>
              </a>

              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${shareText}`}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-400 transition text-center"
              >
                <Send className="w-4 h-4 text-cyan-400 mb-1" />
                <span className="text-[10px] font-semibold">Telegram</span>
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent(`${destination.name} Travel Itinerary`)}&body=${shareText}%20${encodedUrl}`}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-slate-300 hover:text-amber-400 transition text-center"
              >
                <Mail className="w-4 h-4 text-amber-400 mb-1" />
                <span className="text-[10px] font-semibold">Email</span>
              </a>

              <a
                href={`sms:?body=${shareText}%20${encodedUrl}`}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/40 text-slate-300 hover:text-indigo-400 transition text-center"
              >
                <Smartphone className="w-4 h-4 text-indigo-400 mb-1" />
                <span className="text-[10px] font-semibold">SMS</span>
              </a>
            </div>

            {/* Checklist of what is bundled */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                What's Bundled in This Shared Link
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{trip.itinerary.length} Days Itinerary</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Curated Route & Stops</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Attractions & Timings</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Itemized Budget Breakdown</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Printable PDF Dossier</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Packing Recommendations</span>
                </span>
              </div>
            </div>

            {/* Direct Action Buttons: View Preview & Download PDF */}
            <div className="flex items-center gap-2 pt-1">
              {onViewSharedTrip && sharedPackage && (
                <button
                  onClick={() => {
                    onClose();
                    onViewSharedTrip(sharedPackage);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-cyan-300 hover:text-cyan-200 border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Preview Shared Page</span>
                </button>
              )}

              <button
                id="share-modal-download-pdf-btn"
                onClick={handleDownloadPDF}
                disabled={isDownloadingPdf}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isDownloadingPdf ? 'Exporting...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

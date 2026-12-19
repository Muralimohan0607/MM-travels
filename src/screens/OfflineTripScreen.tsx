import React, { useState } from 'react';
import { Destination, TripPlan } from '../types/travel';
import { OfflineTripPackage } from '../types/offlineTrip';
import { FEATURE_ONLINE_STATUS_MATRIX, downloadCachedPdf } from '../utils/offlineTripStorage';
import {
  Wifi,
  WifiOff,
  Download,
  Calendar,
  MapPin,
  Phone,
  ShieldAlert,
  FileText,
  Clock,
  Compass,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ExternalLink,
  Plus,
  RefreshCw,
  Info,
  ChevronRight,
  ArrowLeft,
  Luggage,
  Sparkles,
  Ticket,
  CloudSun,
  Layers,
  HelpCircle,
  Eye,
} from 'lucide-react';

interface OfflineTripScreenProps {
  destinations: Destination[];
  activeTrip: OfflineTripPackage | null;
  offlineTrips: OfflineTripPackage[];
  isEffectiveOffline: boolean;
  isSimulatedOffline: boolean;
  isOnline: boolean;
  isSaving: boolean;
  saveProgress: { step: string; percent: number } | null;
  onToggleSimulatedOffline: (val?: boolean) => void;
  onSelectTrip: (trip: OfflineTripPackage) => void;
  onSaveDestinationForOffline: (dest: Destination, plan?: TripPlan | null) => Promise<void>;
  onDeleteOfflineTrip: (id: string) => Promise<void>;
  onBack: () => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const OfflineTripScreen: React.FC<OfflineTripScreenProps> = ({
  destinations,
  activeTrip,
  offlineTrips,
  isEffectiveOffline,
  isSimulatedOffline,
  isOnline,
  isSaving,
  saveProgress,
  onToggleSimulatedOffline,
  onSelectTrip,
  onSaveDestinationForOffline,
  onDeleteOfflineTrip,
  onBack,
  onShowMessage,
}) => {
  const [selectedTab, setSelectedTab] = useState<'matrix' | 'itinerary' | 'attractions' | 'route' | 'emergency' | 'pdf'>('matrix');
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);
  const [showAddDestinationModal, setShowAddDestinationModal] = useState<boolean>(false);
  const [selectedAttractionModal, setSelectedAttractionModal] = useState<any | null>(null);

  // If no trip is selected but trips exist, default to first trip
  const currentTrip = activeTrip || offlineTrips[0] || null;

  const handleDownloadPdf = () => {
    if (!currentTrip) return;
    const ok = downloadCachedPdf(currentTrip);
    if (ok) {
      onShowMessage?.('Offline 3-page PDF downloaded to your device!', 'success');
    } else {
      onShowMessage?.('Could not download PDF from offline storage.', 'error');
    }
  };

  const handleOpenPdfWindow = () => {
    if (!currentTrip?.pdfDocument?.dataUrl) return;
    const win = window.open();
    if (win) {
      win.document.write(
        `<iframe src="${currentTrip.pdfDocument.dataUrl}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`
      );
    } else {
      downloadCachedPdf(currentTrip);
    }
  };

  const handleQuickSaveCoorg = async () => {
    const coorg = destinations.find((d) => d.name.toLowerCase().includes('coorg')) || destinations[0];
    if (coorg) {
      try {
        await onSaveDestinationForOffline(coorg);
        onShowMessage?.(`Saved ${coorg.name} for 100% offline access!`, 'success');
      } catch (err) {
        onShowMessage?.('Failed to cache trip package.', 'error');
      }
    }
  };

  return (
    <div
      id="android-offline-trip-screen"
      className="flex-1 flex flex-col bg-[#070d18] text-slate-100 overflow-y-auto no-scrollbar pb-24 select-none relative"
    >
      {/* Top Android App Bar */}
      <div className="sticky top-0 z-40 bg-[#070d18]/95 backdrop-blur-xl px-5 pt-3 pb-3 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            id="offline-back-btn"
            onClick={onBack}
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-black text-white tracking-tight">Offline Trip Mode</h1>
              {isEffectiveOffline ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black flex items-center gap-1">
                  <WifiOff className="w-3 h-3" />
                  <span>OFFLINE ACTIVE</span>
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black flex items-center gap-1">
                  <Wifi className="w-3 h-3" />
                  <span>ONLINE • READY</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Cached itineraries, route summaries, emergency SOS & offline PDF
            </p>
          </div>
        </div>

        {/* Offline Simulation Toggle Button */}
        <button
          id="offline-simulate-toggle-btn"
          onClick={() => {
            onToggleSimulatedOffline();
            onShowMessage?.(
              isSimulatedOffline ? 'Simulated Offline Mode turned OFF' : 'Simulated Offline Mode turned ON (Testing zero network)',
              'info'
            );
          }}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 border ${
            isSimulatedOffline
              ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-md shadow-amber-500/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
          }`}
          title="Toggle Simulated Offline Mode to test offline behavior without disconnecting your WiFi"
        >
          {isSimulatedOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-cyan-400" />}
          <span>{isSimulatedOffline ? 'Test Offline: ON' : 'Simulate Offline'}</span>
        </button>
      </div>

      {/* Progress Overlay during Caching Operation */}
      {isSaving && saveProgress && (
        <div className="mx-5 my-3 p-4 rounded-2xl bg-cyan-950/80 border border-cyan-500/40 shadow-xl animate-in fade-in">
          <div className="flex items-center justify-between text-xs font-bold text-cyan-300 mb-1.5">
            <span>Caching Trip for 100% Offline Access</span>
            <span>{saveProgress.percent}%</span>
          </div>
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${saveProgress.percent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>{saveProgress.step}</span>
          </p>
        </div>
      )}

      {/* Important Offline Disclaimer Banner */}
      <div className="mx-5 mt-3 mb-2 p-3 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 text-xs">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <span className="font-black text-amber-300 text-[11px] uppercase tracking-wider block">
              Offline Mode Transparency Guarantee
            </span>
            <p className="text-slate-300 text-[11px] leading-relaxed mt-0.5">
              MG Travels preserves your safety by <strong>never claiming live data while offline</strong>. When disconnected, dynamic GPS traffic, live weather radars, and hotel bookings are paused. Only verified cached itineraries, offline emergency SOS, and your generated PDF are delivered.
            </p>
          </div>
        </div>
      </div>

      {/* Saved Trips Selector Carousel */}
      <div className="px-5 py-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Saved Offline Trips ({offlineTrips.length})
          </span>
          <button
            id="offline-add-dest-btn"
            onClick={() => setShowAddDestinationModal(true)}
            className="text-xs text-cyan-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save Another Destination</span>
          </button>
        </div>

        {offlineTrips.length === 0 ? (
          <div className="p-5 rounded-3xl bg-slate-900/80 border border-dashed border-slate-700 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Download className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">No Trips Saved for Offline Use Yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                Download a complete destination package before your journey. Includes itinerary, places, highway corridor, emergency contacts, and a 3-page PDF passport.
              </p>
            </div>
            <button
              id="offline-save-coorg-starter-btn"
              onClick={handleQuickSaveCoorg}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-95 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Coorg (Kodagu) for Offline</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {offlineTrips.map((trip) => {
              const isSelected = currentTrip?.id === trip.id;
              return (
                <div
                  key={trip.id}
                  onClick={() => onSelectTrip(trip)}
                  className={`min-w-[210px] max-w-[230px] p-3 rounded-2xl border transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-gradient-to-br from-cyan-950/90 via-slate-900 to-indigo-950/80 border-cyan-400 shadow-md shadow-cyan-500/20'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
                      {trip.destinationState}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {trip.estimatedStorageFormatted}
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-sm mt-1.5 truncate">
                    {trip.destinationName}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Saved: {trip.cachedAtFormatted.split(',')[0]}
                  </p>
                  <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>100% Ready</span>
                    </span>
                    <span className="text-cyan-400 font-bold">
                      {trip.itinerary.totalDays} Days
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {currentTrip && (
        <>
          {/* Active Trip Hero Banner */}
          <div className="px-5 py-2">
            <div className="relative rounded-3xl overflow-hidden border border-slate-800 shadow-xl bg-slate-900">
              <div className="h-32 w-full relative">
                <img
                  src={currentTrip.destination.heroImage}
                  alt={currentTrip.destinationName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-emerald-300 border border-emerald-500/40 text-[10px] font-black flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>CACHED ON DEVICE ({currentTrip.estimatedStorageFormatted})</span>
                  </span>

                  <button
                    onClick={() => {
                      if (window.confirm(`Delete offline package for ${currentTrip.destinationName}?`)) {
                        onDeleteOfflineTrip(currentTrip.id);
                        onShowMessage?.(`Removed ${currentTrip.destinationName} from offline storage.`, 'info');
                      }
                    }}
                    className="p-1.5 rounded-full bg-slate-950/80 hover:bg-rose-950/80 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="Delete cached trip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="absolute bottom-2.5 left-4 right-4">
                  <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-semibold">
                    <MapPin className="w-3 h-3" />
                    <span>{currentTrip.destinationState}, {currentTrip.destinationCountry}</span>
                  </div>
                  <h2 className="text-xl font-black text-white tracking-tight leading-tight">
                    {currentTrip.destinationName}
                  </h2>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="p-3 bg-slate-950/90 flex items-center justify-between gap-2 border-t border-slate-800/80">
                <button
                  id="offline-download-pdf-btn"
                  onClick={handleDownloadPdf}
                  className="flex-1 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Offline PDF</span>
                </button>

                <button
                  id="offline-view-pdf-btn"
                  onClick={handleOpenPdfWindow}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 active:scale-95 transition cursor-pointer flex items-center gap-1.5"
                  title="Preview PDF"
                >
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>View PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="px-5 py-2">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 bg-slate-900/90 rounded-2xl border border-slate-800 text-[11px] font-bold">
              <button
                onClick={() => setSelectedTab('matrix')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'matrix' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Data Matrix
              </button>
              <button
                onClick={() => setSelectedTab('itinerary')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'itinerary' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Itinerary
              </button>
              <button
                onClick={() => setSelectedTab('attractions')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'attractions' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Places ({currentTrip.selectedAttractions.length})
              </button>
              <button
                onClick={() => setSelectedTab('route')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'route' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Route
              </button>
              <button
                onClick={() => setSelectedTab('emergency')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'emergency' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Emergency SOS
              </button>
              <button
                onClick={() => setSelectedTab('pdf')}
                className={`py-2 px-1 rounded-xl transition text-center cursor-pointer ${
                  selectedTab === 'pdf' ? 'bg-cyan-500 text-slate-950 font-black shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                PDF Passport
              </button>
            </div>
          </div>

          {/* TAB 1: DATA MATRIX (Cached vs Online Transparency) */}
          {selectedTab === 'matrix' && (
            <div className="px-5 py-2 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>Cached vs. Internet Feature Availability</span>
                  </h3>
                  <span className="text-[10px] text-slate-400">Clear Transparency</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Review what will be available when you have zero mobile signal in mountains, national parks or remote roads:
                </p>
              </div>

              <div className="space-y-2">
                {FEATURE_ONLINE_STATUS_MATRIX.map((feature, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border transition-all ${
                      feature.isAvailableOffline
                        ? 'bg-slate-900/60 border-emerald-500/30'
                        : 'bg-slate-950/60 border-slate-800/80 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {feature.isAvailableOffline ? (
                          <span className="p-1 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="p-1 rounded-full bg-rose-500/20 text-rose-400 shrink-0">
                            <WifiOff className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <h4 className="text-xs font-bold text-white">{feature.name}</h4>
                      </div>

                      {feature.isAvailableOffline ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-black uppercase border border-emerald-500/30 shrink-0">
                          Cached Offline
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[9px] font-black uppercase border border-rose-500/30 shrink-0">
                          Requires Internet
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-300 mt-1.5 pl-6">
                      {feature.offlineExplanation}
                    </p>

                    {!feature.isAvailableOffline && (
                      <p className="text-[10px] text-amber-400/90 mt-1 pl-6 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>{feature.onlineRequirement}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Weather Snapshot Info */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CloudSun className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold text-white">Weather Forecast Snapshot</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                    Static Snapshot
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-white">{currentTrip.weatherSnapshot.temperature}</span>
                    <p className="text-xs text-slate-300">{currentTrip.weatherSnapshot.condition}</p>
                  </div>
                  <div className="text-right text-[10px] text-slate-400">
                    <p>Humidity: {currentTrip.weatherSnapshot.humidity}%</p>
                    <p>Wind: {currentTrip.weatherSnapshot.windSpeed} km/h</p>
                    <p className="text-[9px] text-amber-400 mt-0.5">Recorded: {currentTrip.weatherSnapshot.snapshotTimestamp}</p>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 italic">
                  {currentTrip.weatherSnapshot.disclaimer}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: ITINERARY (Day-by-Day Schedule) */}
          {selectedTab === 'itinerary' && (
            <div className="px-5 py-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Day-by-Day Schedule ({currentTrip.itinerary.totalDays} Days)
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                  100% Cached
                </span>
              </div>

              {/* Day Selector Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {currentTrip.itinerary.itinerary.map((day, idx) => (
                  <button
                    key={day.dayNumber}
                    onClick={() => setSelectedDayIndex(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      selectedDayIndex === idx
                        ? 'bg-cyan-500 text-slate-950 font-black shadow-md shadow-cyan-500/20'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                    }`}
                  >
                    <span>Day {day.dayNumber}</span>
                  </button>
                ))}
              </div>

              {/* Active Day Content */}
              {currentTrip.itinerary.itinerary[selectedDayIndex] && (
                <div className="space-y-3 mt-2">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950/40 border border-cyan-500/30">
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
                      Theme for Day {currentTrip.itinerary.itinerary[selectedDayIndex].dayNumber}
                    </span>
                    <h4 className="text-sm font-black text-white mt-0.5">
                      {currentTrip.itinerary.itinerary[selectedDayIndex].theme}
                    </h4>
                  </div>

                  {/* Day Slots */}
                  {currentTrip.itinerary.itinerary[selectedDayIndex].slots.map((slot, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-cyan-300 text-[10px] font-bold">
                          {slot.timeSlot}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-bold">
                          CACHED
                        </span>
                      </div>

                      <h5 className="text-xs font-bold text-white">{slot.activity}</h5>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{slot.description}</p>

                      {slot.foodSuggestion && (
                        <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[10px] text-amber-300 flex items-center gap-1.5">
                          <span>🍲 Recommended Meal:</span>
                          <span className="text-slate-200 font-medium">{slot.foodSuggestion}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PLACES & SIGHTS */}
          {selectedTab === 'attractions' && (
            <div className="px-5 py-2 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Selected Attractions ({currentTrip.selectedAttractions.length})
                  </h3>
                  <p className="text-[10px] text-slate-400">Offline addresses, GPS coordinates & entry tariffs</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                  Cached
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {currentTrip.selectedAttractions.map((place) => (
                  <div
                    key={place.id}
                    onClick={() => setSelectedAttractionModal(place)}
                    className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black text-white">{place.name}</h4>
                        <span className="text-[10px] text-cyan-400">{place.category}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black border border-emerald-500/30 shrink-0">
                        {place.entryFee === 0 ? 'Free Entry' : `₹${place.entryFee}`}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 line-clamp-2">
                      {place.description}
                    </p>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        <span>{place.timings}</span>
                      </div>
                      <div className="flex items-center gap-1 text-cyan-400 font-bold">
                        <span>Details & Offline Directions →</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ROUTE & CORRIDORS */}
          {selectedTab === 'route' && (
            <div className="px-5 py-2 space-y-3">
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
                      Highway Corridor Overview
                    </span>
                    <h3 className="text-sm font-black text-white">
                      {currentTrip.routeSummary.originCity} → {currentTrip.routeSummary.destinationCity}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                    {currentTrip.routeSummary.highwayCode}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Distance</span>
                    <span className="text-xs font-black text-white">{currentTrip.routeSummary.distanceKm} km</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Drive Time</span>
                    <span className="text-xs font-black text-cyan-300">{currentTrip.routeSummary.drivingTimeEstimated}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Tolls ({currentTrip.routeSummary.tollPlazasCount})</span>
                    <span className="text-xs font-black text-emerald-400">₹{currentTrip.routeSummary.tollEstimatedCost}</span>
                  </div>
                </div>

                {/* Important Traffic Disclaimer */}
                <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    <strong>Notice:</strong> Turn-by-turn live GPS traffic rerouting requires active internet. Use this verified highway corridor and checkpoint list for offline orientation.
                  </span>
                </div>
              </div>

              {/* Corridor Landmarks & Steps */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Corridor Checkpoints & Waypoints
                </h4>

                {currentTrip.routeSummary.corridorSteps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-3"
                  >
                    <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-xs font-black shrink-0">
                      {step.stepNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white">{step.instruction}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                        <span className="text-cyan-400 font-semibold">📍 {step.landmark}</span>
                        <span>•</span>
                        <span>{step.distance}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: EMERGENCY SOS & HOSPITALS */}
          {selectedTab === 'emergency' && (
            <div className="px-5 py-2 space-y-3">
              <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 space-y-2">
                <div className="flex items-center gap-2 text-rose-400">
                  <ShieldAlert className="w-5 h-5 animate-pulse" />
                  <h3 className="text-xs font-black uppercase tracking-wider">
                    Emergency Directory (100% Offline Accessible)
                  </h3>
                </div>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  National emergency calls (112 / 108) operate over cellular voice even with zero mobile data.
                </p>

                {/* Instant Dial Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="tel:112"
                    className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-900/30 active:scale-95 transition"
                  >
                    <Phone className="w-3.5 h-3.5 fill-current" />
                    <span>Call 112 (National)</span>
                  </a>
                  <a
                    href="tel:108"
                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-900/30 active:scale-95 transition"
                  >
                    <Phone className="w-3.5 h-3.5 fill-current" />
                    <span>Call 108 (Ambulance)</span>
                  </a>
                </div>
              </div>

              {/* Nearest District Hospital */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                    Nearest District General Hospital
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">
                    Verified
                  </span>
                </div>
                <h4 className="text-xs font-black text-white">
                  {currentTrip.emergencyInfo.hospitalName}
                </h4>
                <p className="text-[11px] text-slate-300">
                  📍 {currentTrip.emergencyInfo.hospitalLocation}
                </p>
                <div className="pt-1 flex items-center justify-between">
                  <a
                    href={`tel:${currentTrip.emergencyInfo.hospitalPhone.replace(/[^0-9+]/g, '')}`}
                    className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{currentTrip.emergencyInfo.hospitalPhone}</span>
                  </a>
                </div>
              </div>

              {/* Nearest Police Station */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">
                    Nearest Police Station
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9px] font-bold">
                    Law & Order
                  </span>
                </div>
                <h4 className="text-xs font-black text-white">
                  {currentTrip.emergencyInfo.policeStation}
                </h4>
                <div className="pt-1 flex items-center justify-between">
                  <a
                    href={`tel:${currentTrip.emergencyInfo.policePhone.replace(/[^0-9+]/g, '')}`}
                    className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{currentTrip.emergencyInfo.policePhone}</span>
                  </a>
                </div>
              </div>

              {/* 24/7 Helplines */}
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Tourist 24x7 Helpline:</span>
                  <a href="tel:1363" className="text-cyan-400 font-bold">1363</a>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">National Highway Patrol (NHAI):</span>
                  <a href="tel:1033" className="text-cyan-400 font-bold">1033</a>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Women Safety Helpline:</span>
                  <a href="tel:1091" className="text-cyan-400 font-bold">1091</a>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: GENERATED PDF PASSPORT */}
          {selectedTab === 'pdf' && (
            <div className="px-5 py-2 space-y-3">
              <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/60 border border-cyan-500/40 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white">Official 3-Page PDF Passport</h4>
                      <p className="text-[10px] text-slate-400">Stored in Device Storage for Zero-Network Access</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                    Ready
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/90 text-xs space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">File Name:</span>
                    <span className="text-slate-200 font-medium truncate max-w-[200px]">
                      {currentTrip.pdfDocument?.fileName || 'Trip_Passport.pdf'}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Document Size:</span>
                    <span className="text-cyan-300 font-bold">
                      {currentTrip.pdfDocument?.fileSizeFormatted || '1.4 MB'} (3 A4 Pages)
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Includes:</span>
                    <span className="text-emerald-400 font-medium">Itinerary, Tariffs, Highway Route & SOS</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    id="offline-pdf-tab-download-btn"
                    onClick={handleDownloadPdf}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF to Device</span>
                  </button>
                  <button
                    id="offline-pdf-tab-view-btn"
                    onClick={handleOpenPdfWindow}
                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 active:scale-95 transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span>Open Viewer</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal: Save Another Destination */}
      {showAddDestinationModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Save Trip for Offline Access</h3>
                <p className="text-xs text-slate-400">Select a destination to cache before heading off-grid</p>
              </div>
              <button
                onClick={() => setShowAddDestinationModal(false)}
                className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              {destinations.map((dest) => {
                const isAlreadyCached = offlineTrips.some(
                  (t) => t.destinationId.toLowerCase() === dest.id.toLowerCase() || t.destinationName.toLowerCase() === dest.name.toLowerCase()
                );
                return (
                  <div
                    key={dest.id}
                    className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <img
                        src={dest.heroImage}
                        alt={dest.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-white truncate">{dest.name}</h4>
                        <p className="text-[10px] text-cyan-400">{dest.state} State • {dest.idealDays || 3} Days</p>
                      </div>
                    </div>

                    {isAlreadyCached ? (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Saved</span>
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          setShowAddDestinationModal(false);
                          try {
                            await onSaveDestinationForOffline(dest);
                            onShowMessage?.(`Successfully cached ${dest.name} for offline trip mode!`, 'success');
                          } catch {
                            onShowMessage?.('Failed to cache destination.', 'error');
                          }
                        }}
                        disabled={isSaving}
                        className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs active:scale-95 transition cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Attraction Offline Details */}
      {selectedAttractionModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                  {selectedAttractionModal.category}
                </span>
                <h3 className="text-base font-black text-white">{selectedAttractionModal.name}</h3>
              </div>
              <button
                onClick={() => setSelectedAttractionModal(null)}
                className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedAttractionModal.description}
            </p>

            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Entry Tariff:</span>
                <span className="text-emerald-400 font-bold">
                  {selectedAttractionModal.entryFee === 0 ? 'Free' : `₹${selectedAttractionModal.entryFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Hours:</span>
                <span className="text-slate-200 font-medium">{selectedAttractionModal.timings}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Time Needed:</span>
                <span className="text-slate-200 font-medium">{selectedAttractionModal.duration}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">GPS Coordinates:</span>
                <span className="text-cyan-300 font-mono text-[11px]">
                  {selectedAttractionModal.lat?.toFixed(4)}, {selectedAttractionModal.lng?.toFixed(4)}
                </span>
              </div>
            </div>

            {selectedAttractionModal.etiquetteTips && (
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs">
                <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider block mb-1">
                  Visitor Etiquette & Tips:
                </span>
                <ul className="list-disc list-inside text-slate-300 text-[11px] space-y-0.5">
                  {selectedAttractionModal.etiquetteTips.map((tip: string, idx: number) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              onClick={() => setSelectedAttractionModal(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

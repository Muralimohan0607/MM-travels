import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Compass,
  Globe,
  Camera,
  Navigation,
  Sparkles,
  MapPin,
  Clock,
  IndianRupee,
  Star,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Maximize2,
  Minimize2,
  Layers,
  Info,
  ShieldCheck,
  RefreshCw,
  Share2,
  Bookmark,
  Check,
  ArrowRight,
  Headphones,
} from 'lucide-react';
import { Attraction, Place } from '../types/travel';
import { resolveVirtualExploreMeta, VirtualAttractionMeta } from '../data/virtualExplorerRegistry';
import { Photosphere360Viewer } from './Photosphere360Viewer';
import { Virtual3DMapExplorer } from './Virtual3DMapExplorer';
import { AILocalTourGuideModal } from './AILocalTourGuideModal';

interface VirtualDestinationExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  attraction: Attraction | Place | null;
  destinationName?: string;
  allAttractions?: (Attraction | Place)[];
  onAddToTrip?: (attraction: Attraction | Place) => void;
  onPlanRoute?: (attractionName: string) => void;
}

export const VirtualDestinationExplorerModal: React.FC<VirtualDestinationExplorerModalProps> = ({
  isOpen,
  onClose,
  attraction: initialAttraction,
  destinationName = 'India',
  allAttractions = [],
  onAddToTrip,
  onPlanRoute,
}) => {
  const [currentAttraction, setCurrentAttraction] = useState<Attraction | Place | null>(initialAttraction);
  const [activeTab, setActiveTab] = useState<'360' | '3d_map' | 'street_view' | 'ai'>('360');
  const [aiInsights, setAiInsights] = useState<{
    heritage?: string;
    photography?: string;
    lore?: string;
    insiderTips?: string;
  } | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [isCopiedShare, setIsCopiedShare] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showTourGuideModal, setShowTourGuideModal] = useState(false);

  // Sync internal state when initialAttraction changes
  useEffect(() => {
    if (initialAttraction) {
      setCurrentAttraction(initialAttraction);
    }
  }, [initialAttraction]);

  // Resolve coordinates
  const currentCoords = useMemo(() => {
    if (!currentAttraction) return { lat: 12.9716, lng: 77.5946 };
    if ('lat' in currentAttraction && 'lng' in currentAttraction) {
      return { lat: currentAttraction.lat, lng: currentAttraction.lng };
    }
    if ('coordinates' in currentAttraction && currentAttraction.coordinates) {
      return currentAttraction.coordinates;
    }
    return { lat: 12.9716, lng: 77.5946 };
  }, [currentAttraction]);

  // Resolve Virtual Metadata
  const virtualMeta: VirtualAttractionMeta = useMemo(() => {
    if (!currentAttraction) {
      return resolveVirtualExploreMeta('', destinationName, currentCoords);
    }
    const dest =
      ('destinationName' in currentAttraction && currentAttraction.destinationName) ||
      destinationName ||
      'India';
    return resolveVirtualExploreMeta(currentAttraction.name, dest, currentCoords);
  }, [currentAttraction, destinationName, currentCoords]);

  // Fetch or set AI insights
  useEffect(() => {
    if (!currentAttraction) return;

    if (virtualMeta.aiHighlights) {
      setAiInsights(virtualMeta.aiHighlights);
    }

    // Attempt live AI fetch for fresh insights
    setIsLoadingAi(true);
    fetch('/api/virtual-explore/ai-insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        placeName: currentAttraction.name,
        destinationName: ('destinationName' in currentAttraction && currentAttraction.destinationName) || destinationName,
        category: currentAttraction.category || 'Sightseeing',
        coordinates: currentCoords,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.insights) {
          setAiInsights(data.insights);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingAi(false));
  }, [currentAttraction, virtualMeta]);

  // Compute nearby attractions using Haversine formula
  const nearbyList = useMemo(() => {
    if (!currentAttraction || !allAttractions || allAttractions.length === 0) return [];
    const lat1 = currentCoords.lat;
    const lon1 = currentCoords.lng;

    const toRad = (v: number) => (v * Math.PI) / 180;

    return allAttractions
      .filter((item) => item.name !== currentAttraction.name)
      .map((item) => {
        let lat2 = 0;
        let lon2 = 0;
        if ('lat' in item && 'lng' in item) {
          lat2 = item.lat;
          lon2 = item.lng;
        } else if ('coordinates' in item && item.coordinates) {
          lat2 = item.coordinates.lat;
          lon2 = item.coordinates.lng;
        }

        if (lat2 === 0 && lon2 === 0) {
          return { item, distanceKm: 999 };
        }

        const R = 6371; // Earth's radius in km
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distanceKm = Math.round(R * c * 10) / 10;

        return { item, distanceKm };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [currentAttraction, allAttractions, currentCoords]);

  if (!isOpen || !currentAttraction) return null;

  const attractionName = currentAttraction.name;
  const category = currentAttraction.category || 'Sightseeing';
  const resolvedDest =
    ('destinationName' in currentAttraction && currentAttraction.destinationName) || destinationName;

  // Normalized attraction data
  const imageUrl =
    ('imageUrl' in currentAttraction && currentAttraction.imageUrl) ||
    ('images' in currentAttraction && currentAttraction.images?.[0]) ||
    '';
  const rating = currentAttraction.rating || 4.7;
  const entryFee =
    typeof currentAttraction.entryFee === 'number'
      ? currentAttraction.entryFee === 0
        ? 'Free Entry'
        : `₹${currentAttraction.entryFee}`
      : 'Unavailable';
  const timings =
    ('timings' in currentAttraction && currentAttraction.timings) ||
    ('visitingHours' in currentAttraction && currentAttraction.visitingHours) ||
    '6:00 AM - 6:00 PM';
  const duration =
    ('duration' in currentAttraction && currentAttraction.duration) ||
    ('timeNeeded' in currentAttraction && currentAttraction.timeNeeded) ||
    '2 - 3 hours';
  const address =
    ('address' in currentAttraction && currentAttraction.address) ||
    `${attractionName}, ${resolvedDest}, India`;
  const description =
    currentAttraction.description ||
    `${attractionName} is a celebrated travel destination in ${resolvedDest}, renowned for its scenic beauty and rich cultural heritage.`;

  const handleShare = () => {
    const text = `Explore ${attractionName} virtually on MG TRAVELS! Coordinates: ${currentCoords.lat}, ${currentCoords.lng}`;
    navigator.clipboard?.writeText(text);
    setIsCopiedShare(true);
    setTimeout(() => setIsCopiedShare(false), 2200);
  };

  return (
    <AnimatePresence>
      <div
        id="virtual-destination-explorer-modal"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-xl p-2 sm:p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden"
        >
          {/* Header Bar */}
          <div className="px-5 py-3.5 bg-slate-900/95 border-b border-slate-800/90 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 p-0.5 shadow-lg shadow-cyan-500/20 shrink-0 flex items-center justify-center text-slate-950">
                <Compass className="w-5 h-5 text-slate-950" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase tracking-wider">
                    Virtual Destination Explorer
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">•</span>
                  <span className="text-[11px] text-slate-400 truncate hidden sm:inline">{resolvedDest}</span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-white truncate leading-tight mt-0.5">
                  {attractionName}
                </h2>
              </div>
            </div>

            {/* Actions: Share, Save, Close */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={handleShare}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer"
                title="Share Virtual Explorer"
              >
                {isCopiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setIsSaved(!isSaved)}
                className={`p-2 rounded-xl border transition cursor-pointer ${
                  isSaved
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
                title="Bookmark Attraction"
              >
                <Bookmark className="w-4 h-4" />
              </button>

              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer"
                title="Close Virtual Explorer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mode Switcher Nav */}
          <div className="px-5 py-2 bg-slate-950/80 border-b border-slate-800/70 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar shrink-0">
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <button
                onClick={() => setActiveTab('360')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === '360'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>360° Photosphere</span>
              </button>

              <button
                onClick={() => setActiveTab('3d_map')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === '3d_map'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>3D Satellite Map</span>
              </button>

              <button
                onClick={() => setActiveTab('street_view')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'street_view'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Street View</span>
              </button>

              <button
                onClick={() => setActiveTab('ai')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'ai'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>AI Intelligence</span>
              </button>

              <button
                id="virtual-explore-guide-me-btn"
                onClick={() => setShowTourGuideModal(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-md shadow-amber-500/25 hover:shadow-amber-500/45 hover:scale-[1.03] active:scale-[0.96] transition-all duration-200 flex items-center space-x-1.5 cursor-pointer relative overflow-hidden group whitespace-nowrap"
                title="AI Local Tour Guide: Voice narration, authentic history & architecture"
              >
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <Headphones className="w-3.5 h-3.5 text-slate-950 group-hover:rotate-[-6deg] transition-transform duration-200" />
                <span>Guide Me</span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-950/70 animate-ping ml-0.5" />
              </button>
            </div>

            {/* GPS coordinates badge */}
            <div className="hidden md:flex items-center space-x-1 text-[11px] text-slate-400 font-mono bg-slate-900/90 px-2.5 py-1 rounded-lg border border-slate-800">
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span>{currentCoords.lat.toFixed(4)}°N, {currentCoords.lng.toFixed(4)}°E</span>
            </div>
          </div>

          {/* Main Visual Display Viewport */}
          <div className="relative w-full h-[360px] sm:h-[420px] bg-slate-950 overflow-hidden shrink-0">
            {/* 1. 360° Photosphere Mode */}
            {activeTab === '360' && (
              <div className="w-full h-full">
                {virtualMeta.hasVirtual360 && virtualMeta.photosphereUrl ? (
                  <Photosphere360Viewer
                    imageUrl={virtualMeta.photosphereUrl}
                    credit={virtualMeta.photosphereCredit}
                    placeName={attractionName}
                    initialHeading={virtualMeta.defaultHeading || 0}
                    initialPitch={virtualMeta.defaultPitch || 0}
                  />
                ) : (
                  // STRICT RULE: If immersive imagery is unavailable, show "Virtual view unavailable"
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-200 p-8 text-center select-none">
                    <div className="w-16 h-16 rounded-3xl bg-slate-900/90 border border-slate-800 flex items-center justify-center text-cyan-400 mb-4 shadow-xl">
                      <Compass className="w-8 h-8 text-cyan-400 animate-spin-slow" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold mb-2">
                      Geographic Integrity Protocol
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      Virtual view unavailable
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-2 leading-relaxed">
                      Authentic 360° spherical imagery has not been officially captured for this spot. To maintain high data fidelity, fake 360° imagery is strictly prohibited.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                      <button
                        onClick={() => setActiveTab('3d_map')}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/25 hover:scale-105 active:scale-95 transition cursor-pointer flex items-center space-x-2"
                      >
                        <Globe className="w-4 h-4" />
                        <span>Explore 3D Satellite Map</span>
                      </button>
                      <button
                        onClick={() => setActiveTab('ai')}
                        className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 active:scale-95 transition cursor-pointer flex items-center space-x-2"
                      >
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        <span>View AI Intelligence</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. 3D Satellite Map Mode */}
            {activeTab === '3d_map' && (
              <Virtual3DMapExplorer
                attraction={{
                  name: attractionName,
                  lat: currentCoords.lat,
                  lng: currentCoords.lng,
                  destinationName: resolvedDest,
                  category,
                  address,
                }}
                nearbyAttractions={allAttractions as Attraction[]}
                onSelectNearby={(spot) => setCurrentAttraction(spot)}
              />
            )}

            {/* 3. Street View Mode */}
            {activeTab === 'street_view' && (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
                {virtualMeta.hasStreetViewCoordinates && currentCoords.lat !== 0 ? (
                  <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <Navigation className="w-7 h-7" />
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-white">Google Street View & Photospheres</h3>
                      <p className="text-xs text-slate-400">
                        Official street-level panoramas and 360° user-contributed photospheres around this landmark.
                      </p>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-left space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Location:</span>
                        <strong className="text-white">{attractionName}</strong>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Coordinates:</span>
                        <span className="font-mono text-cyan-300">
                          {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">Coverage:</span>
                        <span className="text-emerald-400 font-semibold">Street View / Pano Viewpoint</span>
                      </div>
                    </div>

                    <a
                      href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${currentCoords.lat},${currentCoords.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/30 flex items-center justify-center space-x-2 hover:opacity-95 transition cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-slate-950" />
                      <span>Open Official Street View / Pano</span>
                    </a>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Compass className="w-12 h-12 text-slate-600 mx-auto" />
                    <h3 className="text-lg font-bold text-white">Virtual view unavailable</h3>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Official street-level imagery coordinates are unavailable for this secluded attraction.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 4. AI Intelligence Mode */}
            {activeTab === 'ai' && (
              <div className="w-full h-full overflow-y-auto no-scrollbar p-5 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      MG TRAVELS AI Deep Intelligence
                    </h3>
                  </div>
                  {isLoadingAi && (
                    <span className="text-xs text-cyan-400 flex items-center space-x-1 animate-pulse">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Synthesizing...</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Heritage */}
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-md">
                    <div className="flex items-center space-x-1.5 text-cyan-300 font-bold text-xs">
                      <span>🏛️</span>
                      <span>Architectural & Heritage Backstory</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {aiInsights?.heritage ||
                        `${attractionName} features historical regional architecture reflecting centuries of local heritage in ${resolvedDest}.`}
                    </p>
                  </div>

                  {/* Photography */}
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-md">
                    <div className="flex items-center space-x-1.5 text-amber-300 font-bold text-xs">
                      <span>📸</span>
                      <span>Secret Photography Vantage Points</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {aiInsights?.photography ||
                        'Optimal lighting occurs during the early morning golden hour. Elevated angles offer panoramic vistas without crowds.'}
                    </p>
                  </div>

                  {/* Folklore & Lore */}
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-md">
                    <div className="flex items-center space-x-1.5 text-purple-300 font-bold text-xs">
                      <span>📜</span>
                      <span>Cultural Folklore & Local Legends</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {aiInsights?.lore ||
                        'Generations of local inhabitants consider this sanctuary an auspicious landmark intertwined with regional identity.'}
                    </p>
                  </div>

                  {/* Insider Tips */}
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-1.5 shadow-md">
                    <div className="flex items-center space-x-1.5 text-emerald-300 font-bold text-xs">
                      <span>💡</span>
                      <span>Insider Tips & Etiquette</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {aiInsights?.insiderTips ||
                        'Wear comfortable walking footwear. Morning hours allow relaxed exploration before peak temperatures.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Lower Content Drawer: Details & Nearby Spots */}
          <div className="p-5 bg-slate-900/95 overflow-y-auto no-scrollbar space-y-5 flex-1">
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Category</span>
                <strong className="text-xs text-white truncate block">{category}</strong>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Entry Fee</span>
                <strong className="text-xs text-emerald-400 block">{entryFee}</strong>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Visiting Timings</span>
                <strong className="text-xs text-white truncate block">{timings}</strong>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Duration</span>
                <strong className="text-xs text-cyan-300 block">{duration}</strong>
              </div>
            </div>

            {/* Description & Address */}
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-xs text-slate-300 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
                <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-400">Address: </strong>
                  {address}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{description}</p>
            </div>

            {/* Nearby Attractions Carousel */}
            {nearbyList.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                    <Compass className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Nearby Attractions To Explore</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">{nearbyList.length} spots nearby</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {nearbyList.map(({ item, distanceKm }) => {
                    const spotPhoto =
                      ('imageUrl' in item && item.imageUrl) ||
                      ('images' in item && item.images?.[0]) ||
                      '';
                    return (
                      <div
                        key={item.id}
                        className="bg-slate-950 rounded-2xl border border-slate-800/80 overflow-hidden hover:border-cyan-500/40 transition flex flex-col justify-between p-3 space-y-2"
                      >
                        <div className="flex items-center space-x-2.5">
                          {spotPhoto ? (
                            <img
                              src={spotPhoto}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-600 shrink-0">
                              <Compass className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h5 className="text-xs font-bold text-white truncate">{item.name}</h5>
                            <span className="text-[10px] text-cyan-400 font-semibold block">
                              {distanceKm < 100 ? `${distanceKm} km away` : item.category}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setCurrentAttraction(item);
                            setActiveTab('360');
                          }}
                          className="w-full py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 text-[11px] font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                        >
                          <span>Virtual Explore</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bottom Primary Actions */}
            <div className="flex items-center space-x-3 pt-3 border-t border-slate-800/60">
              {onAddToTrip && (
                <button
                  onClick={() => onAddToTrip(currentAttraction)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 hover:opacity-95 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>Add To Trip Itinerary</span>
                </button>
              )}

              {onPlanRoute && (
                <button
                  onClick={() => onPlanRoute(attractionName)}
                  className="py-3 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <Navigation className="w-4 h-4 text-cyan-400" />
                  <span>Route Directions</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* AI Local Tour Guide Modal */}
      {showTourGuideModal && (
        <AILocalTourGuideModal
          isOpen={showTourGuideModal}
          onClose={() => setShowTourGuideModal(false)}
          attraction={{
            id: currentAttraction.id,
            name: currentAttraction.name,
            category: currentAttraction.category,
            destinationName: resolvedDest,
            coordinates: currentCoords,
            address: address,
            timings: timings,
            duration: duration,
            description: description,
            imageUrl: imageUrl,
            entryFee:
              ('entryFee' in currentAttraction && currentAttraction.entryFee) ||
              ('price' in currentAttraction && currentAttraction.price) ||
              0,
            rating: currentAttraction.rating,
          }}
          onAddToTrip={onAddToTrip}
        />
      )}
    </AnimatePresence>
  );
};

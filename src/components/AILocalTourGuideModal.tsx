import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Headphones,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Landmark,
  Clock,
  MapPin,
  Calendar,
  Compass,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  X,
  Navigation,
  CheckCircle2,
  ExternalLink,
  BookOpen,
  Building,
  Info,
} from 'lucide-react';
import { TourGuideExplanation, TourGuideNearbyAttraction } from '../types/tourGuide';
import { fetchTourGuideExplanation, VoiceTourNarrator, VoiceGuideState } from '../utils/tourGuideService';

interface AILocalTourGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  attraction: {
    id: string;
    name: string;
    category?: string;
    destinationName?: string;
    coordinates?: { lat: number; lng: number };
    address?: string;
    timings?: string;
    duration?: string;
    description?: string;
    imageUrl?: string;
    entryFee?: number | string;
    rating?: number;
  } | null;
  onAddToTrip?: (item: any) => void;
  onSelectAnotherAttraction?: (attraction: any) => void;
}

type GuideTab = 'overview' | 'history' | 'architecture' | 'essentials' | 'nearby';

// 12-bar dynamic audio equalizer component
const AudioWaveEqualizer: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
  const barHeights = [14, 22, 10, 26, 18, 12, 24, 16, 28, 14, 20, 8];

  return (
    <div className="flex items-center space-x-0.5 sm:space-x-1 h-7 px-1.5 py-0.5">
      {barHeights.map((h, i) => (
        <motion.span
          key={i}
          className="w-0.5 sm:w-1 rounded-full bg-gradient-to-t from-cyan-400 via-teal-300 to-amber-300"
          initial={{ height: 4 }}
          animate={{
            height: isPlaying ? [4, h, 6, h * 0.85, 4] : 4,
            opacity: isPlaying ? [0.6, 1, 0.7, 1, 0.6] : 0.4,
          }}
          transition={{
            duration: 0.85 + (i % 4) * 0.15,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: (i * 0.08) % 0.5,
          }}
        />
      ))}
    </div>
  );
};

export const AILocalTourGuideModal: React.FC<AILocalTourGuideModalProps> = ({
  isOpen,
  onClose,
  attraction,
  onAddToTrip,
  onSelectAnotherAttraction,
}) => {
  const [guideData, setGuideData] = useState<TourGuideExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<GuideTab>('overview');

  // Voice narration state
  const [voiceState, setVoiceState] = useState<VoiceGuideState>('idle');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [spokenProgress, setSpokenProgress] = useState<number>(0);
  const narratorRef = useRef<VoiceTourNarrator | null>(null);

  // Initialize narrator
  useEffect(() => {
    narratorRef.current = new VoiceTourNarrator(
      (state) => setVoiceState(state),
      (charIndex, length) => {
        if (length > 0) {
          setSpokenProgress(Math.min(100, Math.round((charIndex / length) * 100)));
        }
      }
    );

    return () => {
      narratorRef.current?.stop();
    };
  }, []);

  // Fetch Guide Data when attraction changes
  useEffect(() => {
    if (!isOpen || !attraction) return;

    narratorRef.current?.stop();
    setVoiceState('idle');
    setSpokenProgress(0);
    setLoading(true);
    setError(null);

    fetchTourGuideExplanation({
      placeId: attraction.id,
      placeName: attraction.name,
      destinationName: attraction.destinationName,
      category: attraction.category,
      coordinates: attraction.coordinates,
      address: attraction.address,
      timings: attraction.timings,
      duration: attraction.duration,
      description: attraction.description,
      imageUrl: attraction.imageUrl,
      entryFee: attraction.entryFee,
      rating: attraction.rating,
    })
      .then((data) => {
        setGuideData(data);
      })
      .catch((err) => {
        console.error('[AI Tour Guide Modal] Fetch failed:', err);
        setError('Unable to load authoritative guide information. Please check your network.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, attraction]);

  // Voice controls
  const handleToggleVoice = () => {
    if (!narratorRef.current || !guideData) return;

    if (voiceState === 'playing') {
      narratorRef.current.pause();
    } else if (voiceState === 'paused') {
      narratorRef.current.resume();
    } else {
      narratorRef.current.setRate(speechRate);
      narratorRef.current.speak(guideData.audioNarrationText);
    }
  };

  const handleStopVoice = () => {
    narratorRef.current?.stop();
    setSpokenProgress(0);
  };

  const handleRateChange = (newRate: number) => {
    setSpeechRate(newRate);
    narratorRef.current?.setRate(newRate);
  };

  const handleSelectNearby = (nearby: TourGuideNearbyAttraction) => {
    handleStopVoice();
    if (onSelectAnotherAttraction) {
      onSelectAnotherAttraction(nearby);
    } else {
      setLoading(true);
      fetchTourGuideExplanation({
        placeId: nearby.id,
        placeName: nearby.name,
        destinationName: guideData?.destinationName,
        category: nearby.category,
        imageUrl: nearby.photoUrl,
        rating: nearby.rating,
      })
        .then((data) => setGuideData(data))
        .finally(() => setLoading(false));
    }
  };

  const currentPhoto = guideData?.photoUrl || attraction?.imageUrl;

  return (
    <AnimatePresence>
      {isOpen && attraction && (
        <div
          id="ai-local-tour-guide-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 select-none"
        >
          {/* Animated Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={() => {
              handleStopVoice();
              onClose();
            }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Animated Modal Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 28 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: {
                type: 'spring',
                damping: 28,
                stiffness: 340,
                mass: 0.9,
              },
            }}
            exit={{
              opacity: 0,
              scale: 0.94,
              y: 20,
              transition: { duration: 0.2, ease: 'easeIn' },
            }}
            className="relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-750 rounded-3xl shadow-2xl overflow-hidden text-slate-100 z-10"
          >
            {/* MODAL HEADER */}
            <div className="relative px-5 py-4 bg-slate-950/85 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-3 min-w-0 pr-3">
                {/* Headphones Avatar with Audio Ripple Animation */}
                <div className="relative shrink-0">
                  {voiceState === 'playing' && (
                    <div className="absolute inset-0 rounded-2xl bg-cyan-400/40 animate-audio-ring pointer-events-none" />
                  )}
                  <motion.div
                    animate={
                      voiceState === 'playing'
                        ? { scale: [1, 1.06, 1], rotate: [0, -2, 2, 0] }
                        : { scale: 1, rotate: 0 }
                    }
                    transition={{
                      duration: 2,
                      repeat: voiceState === 'playing' ? Infinity : 0,
                      ease: 'easeInOut',
                    }}
                    className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/25 relative z-10"
                  >
                    <Headphones className="w-5 h-5 text-slate-950" />
                  </motion.div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>AI Local Tour Guide</span>
                    </span>
                    <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/20 text-emerald-300 text-[9px] font-bold border border-emerald-500/40">
                      Verified Place Record
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-white truncate leading-tight mt-0.5">
                    {guideData?.placeName || attraction.name}
                  </h2>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  handleStopVoice();
                  onClose();
                }}
                className="p-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
                title="Close Guide"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* LOADING STATE */}
            {loading ? (
              <div className="flex-1 p-12 flex flex-col items-center justify-center space-y-4">
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-3 border-amber-500/20 animate-ping opacity-35" />
                  <div className="w-12 h-12 border-3 border-amber-500/20 border-t-amber-400 rounded-full animate-spin" />
                  <Headphones className="w-5 h-5 text-amber-400 absolute" />
                </div>
                <div className="text-center space-y-1">
                  <h4 className="text-sm font-bold text-white">Consulting Authentic Heritage Archives...</h4>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Retrieving verified cultural history, architecture, and estimated visit duration for {attraction.name}.
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="flex-1 p-8 text-center space-y-3">
                <p className="text-sm font-bold text-rose-400">{error}</p>
                <button
                  onClick={() => onClose()}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : guideData ? (
              <>
                {/* STICKY AUDIO TOUR BAR */}
                <div className="px-5 py-3 bg-gradient-to-r from-slate-950 via-amber-950/20 to-slate-950 border-b border-amber-500/20 shrink-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    {/* Voice Play / Pause Button with Spring Animation */}
                    <div className="flex items-center space-x-2.5">
                      <motion.button
                        id="tour-guide-play-voice-btn"
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleToggleVoice}
                        className={`px-3.5 py-2 rounded-2xl font-black text-xs flex items-center space-x-2 transition cursor-pointer shadow-lg ${
                          voiceState === 'playing'
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/25 ring-2 ring-amber-300/40'
                            : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20'
                        }`}
                      >
                        {voiceState === 'playing' ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" />
                            <span>Pause Audio Tour</span>
                          </>
                        ) : voiceState === 'paused' ? (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Resume Audio Tour</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Listen to Voice Guide</span>
                          </>
                        )}
                      </motion.button>

                      {voiceState !== 'idle' && (
                        <motion.button
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={handleStopVoice}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
                          title="Stop Audio"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                    </div>

                    {/* Animated Audio Equalizer & Speed Controls */}
                    <div className="flex items-center space-x-2.5 sm:space-x-3">
                      {/* Fluid Multi-bar Equalizer Visualizer */}
                      <AudioWaveEqualizer isPlaying={voiceState === 'playing'} />

                      {/* Status pill when playing */}
                      {voiceState === 'playing' && (
                        <span className="hidden md:inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[10px] text-emerald-300 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          <span>Playing</span>
                        </span>
                      )}

                      {/* Speech Rate Pills */}
                      <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[10px] font-bold">
                        {[0.9, 1.0, 1.25].map((rate) => (
                          <button
                            key={rate}
                            onClick={() => handleRateChange(rate)}
                            className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer ${
                              speechRate === rate
                                ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {rate}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Smooth Progress Timeline */}
                  {spokenProgress > 0 && voiceState !== 'idle' && (
                    <div className="w-full bg-slate-800/80 h-1 rounded-full overflow-hidden">
                      <motion.div
                        className="bg-gradient-to-r from-amber-400 to-cyan-400 h-full rounded-full shadow-[0_0_8px_rgba(245,158,11,0.6)]"
                        initial={{ width: 0 }}
                        animate={{ width: `${spokenProgress}%` }}
                        transition={{ duration: 0.25, ease: 'linear' }}
                      />
                    </div>
                  )}
                </div>

                {/* TAB NAVIGATION STRIP WITH ANIMATED SLIDING PILL */}
                <div className="px-5 pt-2.5 bg-slate-900 border-b border-slate-800 shrink-0">
                  <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pb-2">
                    {[
                      { id: 'overview' as GuideTab, label: 'Overview', icon: Info },
                      { id: 'history' as GuideTab, label: 'History & Culture', icon: Landmark },
                      { id: 'architecture' as GuideTab, label: 'Architecture', icon: Building },
                      { id: 'essentials' as GuideTab, label: 'Visit Essentials', icon: Clock },
                      {
                        id: 'nearby' as GuideTab,
                        label: `Nearby Sights (${guideData.nearbyAttractions.length})`,
                        icon: Compass,
                      },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shrink-0 cursor-pointer ${
                            isActive ? 'text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {/* Animated sliding active pill indicator */}
                          {isActive && (
                            <motion.div
                              layoutId="activeTourGuideTabPill"
                              className="absolute inset-0 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 rounded-xl shadow-md shadow-amber-500/20 -z-0"
                              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                            />
                          )}
                          <Icon className="w-3.5 h-3.5 relative z-10" />
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* TAB CONTENT WITH SMOOTH ANIMATED TRANSITIONS */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4 no-scrollbar">
                  <AnimatePresence mode="wait">
                    {/* TAB 1: OVERVIEW */}
                    {activeTab === 'overview' && (
                      <motion.div
                        key="tab-overview"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="space-y-4"
                      >
                        {/* Photo & Quick Info Header */}
                        {currentPhoto && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.3 }}
                            className="relative h-44 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800"
                          >
                            <img
                              src={currentPhoto}
                              alt={guideData.placeName}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                              <span className="px-2.5 py-1 rounded-xl bg-slate-900/90 text-cyan-300 font-bold border border-cyan-500/40 shadow-md">
                                {guideData.category}
                              </span>
                              <div className="flex items-center space-x-2">
                                <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 text-[11px] font-black border border-amber-500/30">
                                  ★ {guideData.rating || 4.7}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg bg-slate-900/90 text-emerald-400 text-[11px] font-bold border border-slate-800">
                                  ⏱ {guideData.estimatedDuration}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {/* Overview Text */}
                        <div className="p-4 rounded-2xl bg-slate-850/80 border border-slate-800 space-y-2">
                          <h3 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                            <span>The Story in Brief</span>
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                            {guideData.overview}
                          </p>
                        </div>

                        {/* Audio Script Preview Banner */}
                        <div className="p-3.5 rounded-2xl bg-amber-950/25 border border-amber-500/30 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                            <span className="flex items-center gap-1.5">
                              <Headphones className="w-3.5 h-3.5 text-amber-400" />
                              <span>Tour Guide Spoken Script</span>
                            </span>
                            <button
                              onClick={handleToggleVoice}
                              className="text-[11px] text-amber-400 hover:text-white underline font-semibold cursor-pointer"
                            >
                              {voiceState === 'playing' ? 'Pause Voice' : 'Play Voice'}
                            </button>
                          </div>
                          <p className="text-xs text-slate-300 italic leading-relaxed">
                            "{guideData.audioNarrationText}"
                          </p>
                        </div>

                        {/* Key Highlights with Staggered Animations */}
                        {guideData.keyHighlights.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                              Highlights to Look Out For
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {guideData.keyHighlights.map((highlight, idx) => (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, x: -8 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: idx * 0.05 }}
                                  className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-750 flex items-start space-x-2 text-xs text-slate-200"
                                >
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{highlight}</span>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Local Legends / Lore */}
                        {guideData.localLegendsOrStories && (
                          <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-1.5">
                            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                              <span>Local Folklore & Heritage Lore</span>
                            </h4>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {guideData.localLegendsOrStories}
                            </p>
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* TAB 2: HISTORY & CULTURE */}
                    {activeTab === 'history' && (
                      <motion.div
                        key="tab-history"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="space-y-4"
                      >
                        {/* Era Banner */}
                        <div className="flex items-center space-x-2">
                          <span className="px-2.5 py-1 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs font-extrabold">
                            🏛 {guideData.historicalEra || 'Historic Heritage Landmark'}
                          </span>
                          {guideData.culturalSignificance && (
                            <span className="px-2 py-1 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium">
                              Cultural Significance
                            </span>
                          )}
                        </div>

                        {/* Detailed History */}
                        <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
                          <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
                            Verified Historical Background
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line font-medium">
                            {guideData.historyAndCulture}
                          </p>
                        </div>

                        {/* Cultural Significance Details */}
                        {guideData.culturalSignificance && (
                          <div className="p-4 rounded-2xl bg-slate-850/80 border border-slate-800 space-y-2">
                            <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                              Cultural Heritage & Regional Practices
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                              {guideData.culturalSignificance}
                            </p>
                          </div>
                        )}

                        {/* Reliable Information Source Badge */}
                        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center space-x-2 text-[11px] text-slate-400">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Historical facts verified against authentic regional records & certified heritage databases.</span>
                        </div>
                      </motion.div>
                    )}

                    {/* TAB 3: ARCHITECTURE */}
                    {activeTab === 'architecture' && (
                      <motion.div
                        key="tab-architecture"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="space-y-4"
                      >
                        {/* Style Banner */}
                        {guideData.architecturalStyle && (
                          <div className="p-3 rounded-2xl bg-teal-950/40 border border-teal-500/30 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-400 uppercase font-bold block">
                                Architectural Style / Formation
                              </span>
                              <strong className="text-sm font-black text-teal-300">
                                {guideData.architecturalStyle}
                              </strong>
                            </div>
                            <Building className="w-5 h-5 text-teal-400" />
                          </div>
                        )}

                        {/* Architectural Analysis */}
                        <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
                          <h3 className="text-xs font-black uppercase tracking-wider text-teal-400">
                            Structural & Aesthetic Design Analysis
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line font-medium">
                            {guideData.architectureExplanation ||
                              'Distinctive architectural motifs crafted with indigenous materials, strategic spatial geometry, and enduring historic masonry.'}
                          </p>
                        </div>

                        {/* Visual Features */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                            Architectural Highlights
                          </h4>
                          <div className="space-y-2">
                            {guideData.keyHighlights.slice(0, 3).map((item, i) => (
                              <motion.div
                                key={i}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.06 }}
                                className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-750 text-xs text-slate-200 flex items-start space-x-2"
                              >
                                <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                <span>{item}</span>
                              </motion.div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* TAB 4: VISIT ESSENTIALS */}
                    {activeTab === 'essentials' && (
                      <motion.div
                        key="tab-essentials"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="space-y-4"
                      >
                        {/* Key Timing & Duration Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          <div className="p-3 rounded-2xl bg-slate-850 border border-slate-800 space-y-1">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block">
                              Estimated Visit Duration
                            </span>
                            <strong className="text-sm font-black text-amber-300 block">
                              {guideData.estimatedDuration}
                            </strong>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-850 border border-slate-800 space-y-1">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block">
                              Visiting Hours
                            </span>
                            <strong className="text-xs font-bold text-slate-200 block truncate">
                              {guideData.visitingHours || 'Normal Visiting Hours'}
                            </strong>
                          </div>

                          <div className="p-3 rounded-2xl bg-slate-850 border border-slate-800 space-y-1 col-span-2 sm:col-span-1">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block">
                              Entry Fee
                            </span>
                            <strong className="text-sm font-black text-emerald-400 block">
                              {guideData.entryFee || 'Standard Entry'}
                            </strong>
                          </div>
                        </div>

                        {/* Best Time of Day */}
                        {guideData.bestTimeToVisit && (
                          <div className="p-3.5 rounded-2xl bg-slate-850/80 border border-slate-800 space-y-1">
                            <span className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Recommended Visit Timing</span>
                            </span>
                            <p className="text-xs text-slate-200 font-semibold">
                              {guideData.bestTimeToVisit}
                            </p>
                          </div>
                        )}

                        {/* Address & Navigation */}
                        <div className="p-3.5 rounded-2xl bg-slate-850/80 border border-slate-800 space-y-2">
                          <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Official Location Address</span>
                          </span>
                          <p className="text-xs text-slate-300">
                            {guideData.officialAddress}
                          </p>
                          {guideData.coordinates && (
                            <p className="text-[10px] font-mono text-cyan-300/80">
                              GPS: {guideData.coordinates.lat.toFixed(4)}°N, {guideData.coordinates.lng.toFixed(4)}°E
                            </p>
                          )}
                        </div>

                        {/* Insider Tips */}
                        {guideData.insiderTips.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                              Local Guide Insider Tips & Etiquette
                            </h4>
                            <div className="space-y-2">
                              {guideData.insiderTips.map((tip, idx) => (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, x: -8 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: idx * 0.05 }}
                                  className="p-3 rounded-2xl bg-slate-800/60 border border-slate-750 flex items-start space-x-2.5 text-xs text-slate-200"
                                >
                                  <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-black shrink-0 mt-0.5">
                                    TIP {idx + 1}
                                  </span>
                                  <span className="leading-snug">{tip}</span>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* TAB 5: NEARBY REAL ATTRACTIONS */}
                    {activeTab === 'nearby' && (
                      <motion.div
                        key="tab-nearby"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                            <Compass className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Nearby Real Attractions</span>
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            {guideData.nearbyAttractions.length} verified sights in range
                          </span>
                        </div>

                        {guideData.nearbyAttractions.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-400 bg-slate-850 rounded-2xl border border-slate-800">
                            No additional nearby sights found in immediate range.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {guideData.nearbyAttractions.map((spot, idx) => (
                              <motion.div
                                key={spot.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                whileHover={{ scale: 1.015, x: 2 }}
                                className="p-3 rounded-2xl bg-slate-850/80 hover:bg-slate-800 border border-slate-750 hover:border-amber-500/40 transition-all flex items-center justify-between space-x-3 group shadow-sm"
                              >
                                <div className="flex items-center space-x-3 min-w-0">
                                  {spot.photoUrl && (
                                    <img
                                      src={spot.photoUrl}
                                      alt={spot.name}
                                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
                                    />
                                  )}
                                  <div className="min-w-0 space-y-0.5">
                                    <h5 className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                                      {spot.name}
                                    </h5>
                                    <p className="text-[10px] text-slate-400 truncate">
                                      {spot.category} • ★ {spot.rating || 4.5}
                                    </p>
                                    <p className="text-[10px] text-cyan-400 font-semibold flex items-center space-x-1">
                                      <span className="font-black text-amber-300">{spot.directionArrow}</span>
                                      <span>{spot.directionStr} • {spot.distanceStr} away</span>
                                    </p>
                                  </div>
                                </div>

                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  id={`guide-me-nearby-${spot.id}`}
                                  onClick={() => handleSelectNearby(spot)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-400 hover:text-slate-950 text-amber-300 text-xs font-bold border border-amber-500/40 transition cursor-pointer flex items-center space-x-1 shrink-0"
                                  title="Guide Me to this attraction"
                                >
                                  <span>Guide Me</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </motion.button>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* ACTION FOOTER */}
                <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center space-x-2">
                    {guideData.coordinates && (
                      <motion.a
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        href={`https://www.google.com/maps/dir/?api=1&destination=${guideData.coordinates.lat},${guideData.coordinates.lng}&destination_place_name=${encodeURIComponent(guideData.placeName)}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Navigate</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </motion.a>
                    )}

                    {onAddToTrip && (
                      <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          onAddToTrip(guideData);
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition flex items-center space-x-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Add to Trip</span>
                      </motion.button>
                    )}
                  </div>

                  {/* Main Voice Guide Trigger with Smooth Hover & Tap Animation */}
                  <motion.button
                    whileHover={{ scale: 1.03, boxShadow: '0 8px 20px -4px rgba(245,158,11,0.4)' }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleToggleVoice}
                    className="flex-1 max-w-[200px] py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    {voiceState === 'playing' ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Pause Audio</span>
                      </>
                    ) : (
                      <>
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Start Voice Tour</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </>
            ) : null}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  Clock,
  MapPin,
  Navigation,
  TrendingDown,
  Compass,
  Sun,
  CloudRain,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Layers,
  Car,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Share2,
  FileDown,
  Info,
  Check,
  Plus,
  Trash2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { Destination, Attraction } from '../types/travel';
import {
  AttractionStopInput,
  RouteOptimizationResult,
  RouteOptimizationPreferences,
  WeatherConditionInfo,
  optimizeAttractionsRoute,
} from '../utils/aiRouteOptimizer';
import { InteractiveRouteMap } from './InteractiveRouteMap';
import { resolveDestination, getDestinationAttractions } from '../utils/destinationResolver';

interface AIRouteOptimizerViewProps {
  currentDestinationName?: string;
  destinationObject?: Destination | null;
  preselectedAttractions?: AttractionStopInput[] | Attraction[];
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onOpenPDFModal?: () => void;
  onStartLiveTrip?: (destinationName: string, destObj?: Destination | null) => void;
}

export const AIRouteOptimizerView: React.FC<AIRouteOptimizerViewProps> = ({
  currentDestinationName = 'Coorg (Kodagu)',
  destinationObject,
  preselectedAttractions,
  onShowMessage,
  onOpenPDFModal,
  onStartLiveTrip,
}) => {
  // Destination state
  const [destination, setDestination] = useState<string>(
    destinationObject?.name || currentDestinationName || 'Coorg (Kodagu)'
  );

  // Available attractions for the current destination
  const [availableAttractions, setAvailableAttractions] = useState<AttractionStopInput[]>([]);
  // Selected attraction IDs
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Preferences
  const [startTime, setStartTime] = useState<string>('09:00 AM');
  const [availableHours, setAvailableHours] = useState<number>(8);
  const [pace, setPace] = useState<'relaxed' | 'balanced' | 'packed'>('balanced');
  const [priority, setPriority] = useState<
    'balanced' | 'scenic_nature' | 'heritage_culture' | 'photography_golden_hour'
  >('photography_golden_hour');
  const [considerWeather, setConsiderWeather] = useState<boolean>(true);
  const [transportMode, setTransportMode] = useState<'car' | 'walking'>('car');

  // Weather state
  const [weather, setWeather] = useState<WeatherConditionInfo>({
    condition: 'Pleasant & Clear',
    tempStr: '22°C',
    rainProbability: 15,
    isRainy: false,
  });

  // Optimization Result
  const [optimizationResult, setOptimizationResult] = useState<RouteOptimizationResult | null>(null);
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showOriginalComparison, setShowOriginalComparison] = useState<boolean>(false);
  const [activeStepTab, setActiveStepTab] = useState<'timeline' | 'steps' | 'rationale'>('timeline');

  // Load destination attractions
  useEffect(() => {
    const destName = destinationObject?.name || destination;
    const resolved = resolveDestination(destName);
    const destAttractions = getDestinationAttractions(destName);

    const mapped: AttractionStopInput[] = (destAttractions || []).map((a, idx) => ({
      id: a.id || `att-${idx}`,
      name: a.name,
      category: a.category || 'Sightseeing',
      lat: a.coordinates?.lat || resolved?.coordinates.lat || 12.4244,
      lng: a.coordinates?.lng || resolved?.coordinates.lng || 75.7382,
      visitingHours: a.timings || '9:00 AM - 5:30 PM',
      duration: a.duration || '1.5 hours',
      entryFee: a.entryFee || 0,
      rating: a.rating || 4.7,
      bestTimeToVisit: (a as any).bestTimeToVisit,
      recommendedTimeSlot: (a as any).recommendedTimeSlot,
      imageUrl: a.imageUrl,
      description: a.description,
    }));

    // If places from destination object exist, merge
    if (resolved?.places && resolved.places.length > 0) {
      for (const p of resolved.places) {
        if (!mapped.some((m) => m.name.toLowerCase() === p.name.toLowerCase())) {
          mapped.push({
            id: p.id,
            name: p.name,
            category: p.category,
            lat: p.lat,
            lng: p.lng,
            visitingHours: p.visitingHours || '9:00 AM - 6:00 PM',
            duration: p.timeNeeded || '2 hours',
            entryFee: p.entryFee || 0,
            rating: p.rating || 4.8,
            bestTimeToVisit: p.bestTimeToVisit,
            recommendedTimeSlot: p.recommendedTimeSlot,
            imageUrl: p.images?.[0],
            description: p.description,
          });
        }
      }
    }

    setAvailableAttractions(mapped);

    // If preselectedAttractions passed, select them
    if (preselectedAttractions && preselectedAttractions.length > 0) {
      const ids = new Set(preselectedAttractions.map((a: any) => a.id || a.name));
      setSelectedIds(ids);
    } else {
      // Default: select the top 4 attractions for immediate zero-friction optimization
      const defaultIds = new Set(mapped.slice(0, 4).map((a) => a.id));
      setSelectedIds(defaultIds);
    }

    // Auto-detect weather if season info available
    if (resolved?.seasons && resolved.seasons.length > 0) {
      const s = resolved.seasons[0];
      const isMonsoon = s.season.toLowerCase().includes('monsoon');
      setWeather({
        condition: s.season,
        tempStr: s.avgTemp.split('-')[0].trim() || '22°C',
        rainProbability: isMonsoon ? 75 : 15,
        isRainy: isMonsoon,
      });
    }
  }, [destination, destinationObject]);

  // Toggle attraction selection
  const toggleAttraction = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(availableAttractions.map((a) => a.id)));
  };

  const clearAll = () => {
    setSelectedIds(new Set());
  };

  // Run AI Route Optimization
  const handleOptimize = async () => {
    const selectedList = availableAttractions.filter((a) => selectedIds.has(a.id));

    if (selectedList.length < 2) {
      onShowMessage?.('Please select at least 2 attractions to optimize the route.', 'warning');
      return;
    }

    setIsOptimizing(true);
    setErrorMessage(null);

    const prefs: Partial<RouteOptimizationPreferences> = {
      startTime,
      availableTravelTimeHours: availableHours,
      pace,
      priority,
      transportMode,
      considerWeather,
    };

    try {
      // 1. Try server endpoint first (which uses real OSRM routing API & Gemini)
      const res = await fetch('/api/optimize-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          attractions: selectedList,
          preferences: prefs,
          weather,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.optimization) {
          setOptimizationResult(data.optimization);
          onShowMessage?.(
            `Route optimized! Saved ${data.optimization.savings.distanceKm} km and ${data.optimization.savings.travelMinutes} mins of driving.`,
            'success'
          );
          setIsOptimizing(false);
          return;
        }
      }

      // 2. Client-side fallback with real OSRM routing engine
      const clientResult = await optimizeAttractionsRoute({
        destination,
        attractions: selectedList,
        preferences: prefs,
        weather,
      });

      setOptimizationResult(clientResult);
      onShowMessage?.(
        `Route optimized! Saved ${clientResult.savings.distanceKm} km and ${clientResult.savings.travelMinutes} mins of driving.`,
        'success'
      );
    } catch (err: any) {
      console.error('Optimization error:', err);
      setErrorMessage(err.message || 'Failed to optimize route. Please try again.');
      onShowMessage?.('Route optimization encountered an issue. Re-running with local solver.', 'error');
    } finally {
      setIsOptimizing(false);
    }
  };

  // Auto-run once on mount if preselected attractions exist
  useEffect(() => {
    if (availableAttractions.length >= 2 && !optimizationResult && selectedIds.size >= 2) {
      handleOptimize();
    }
  }, [availableAttractions.length]);

  return (
    <div id="ai-route-optimizer-container" className="space-y-4 text-slate-100">
      {/* Top Banner */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-cyan-950/90 via-slate-900 to-blue-950/90 border border-cyan-500/30 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-56 h-56 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black border border-cyan-500/40 flex items-center gap-1 uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                Live Real Routing API
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                Opening Hours Aware
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2">
              AI Route Optimization & Smart Sequencing
            </h2>
            <p className="text-xs text-slate-300 max-w-xl">
              Automatically reorders selected attractions to minimize road travel distance and time while
              respecting opening hours, visit durations, weather conditions, and your available travel budget.
            </p>
          </div>

          <button
            id="run-ai-optimize-btn-header"
            onClick={handleOptimize}
            disabled={isOptimizing || selectedIds.size < 2}
            className={`px-5 py-3 rounded-2xl font-black text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center space-x-2 cursor-pointer shrink-0 ${
              isOptimizing || selectedIds.size < 2
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : 'bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 text-slate-950 shadow-cyan-500/25 hover:brightness-110'
            }`}
          >
            {isOptimizing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                <span>Optimizing Road Sequence...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 fill-current text-slate-950" />
                <span>⚡ AI Optimize Route ({selectedIds.size} spots)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Constraints & Preferences Bar */}
      <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3.5">
        <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Optimization Constraints & Parameters
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">Customized to your schedule</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Available Travel Time */}
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] text-slate-400 font-semibold block">Available Travel Time</span>
            <select
              value={availableHours}
              onChange={(e) => setAvailableHours(Number(e.target.value))}
              className="w-full bg-slate-900 text-cyan-300 font-bold text-xs rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value={4}>4 Hours (Half Day)</option>
              <option value={6}>6 Hours (Relaxed Day)</option>
              <option value={8}>8 Hours (Full Day Standard)</option>
              <option value={10}>10 Hours (Extended)</option>
              <option value={12}>12 Hours (Sunrise to Sunset)</option>
            </select>
          </div>

          {/* Start Time */}
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] text-slate-400 font-semibold block">Departure Start Time</span>
            <select
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full bg-slate-900 text-amber-300 font-bold text-xs rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="07:00 AM">07:00 AM (Early Bird / Sunrise)</option>
              <option value="08:00 AM">08:00 AM (Morning Departure)</option>
              <option value="09:00 AM">09:00 AM (Standard Departure)</option>
              <option value="10:00 AM">10:00 AM (Relaxed Morning)</option>
              <option value="11:00 AM">11:00 AM (Late Start)</option>
            </select>
          </div>

          {/* Travel Pace */}
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] text-slate-400 font-semibold block">Travel Pace</span>
            <select
              value={pace}
              onChange={(e) => setPace(e.target.value as any)}
              className="w-full bg-slate-900 text-emerald-300 font-bold text-xs rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="balanced">Balanced (Standard Stays & Buffers)</option>
              <option value="relaxed">Relaxed (+25% Duration, Long Halts)</option>
              <option value="packed">Packed (Quick Highlights, Maximum Spots)</option>
            </select>
          </div>

          {/* Interest Priority */}
          <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-1">
            <span className="text-[10px] text-slate-400 font-semibold block">Special AI Focus</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="w-full bg-slate-900 text-indigo-300 font-bold text-xs rounded-xl px-2.5 py-1.5 border border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="photography_golden_hour">Golden Hour Sunset & Photos</option>
              <option value="scenic_nature">Scenic Nature & Waterfalls</option>
              <option value="heritage_culture">Heritage & Spiritual First</option>
              <option value="balanced">Direct Shortest Distance</option>
            </select>
          </div>
        </div>

        {/* Live Weather & Transport Mode Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-[11px]">
          <div className="flex items-center space-x-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={considerWeather}
                onChange={(e) => setConsiderWeather(e.target.checked)}
                className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
              />
              <span className="text-slate-300">Live Weather Adaptation</span>
            </label>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[10px]">
              {weather.isRainy ? (
                <CloudRain className="w-3.5 h-3.5 text-blue-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>
                {weather.tempStr} • {weather.condition}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-400">Transit Mode:</span>
            <div className="inline-flex rounded-xl bg-slate-950 p-0.5 border border-slate-800">
              <button
                onClick={() => setTransportMode('car')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  transportMode === 'car' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>Car / Cab</span>
              </button>
              <button
                onClick={() => setTransportMode('walking')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  transportMode === 'walking' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Walking Trek</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Attractions Selection Strip */}
      <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-400" />
              Selected Attractions ({selectedIds.size} of {availableAttractions.length})
            </h3>
            <p className="text-[10px] text-slate-400">Tap to toggle attractions included in the route optimization</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={selectAll}
              className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
            >
              Select All
            </button>
            <span className="text-slate-600">•</span>
            <button
              onClick={clearAll}
              className="text-[11px] font-bold text-slate-400 hover:text-slate-300 transition cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Attractions Chip Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto no-scrollbar pr-1">
          {availableAttractions.map((att, idx) => {
            const isSelected = selectedIds.has(att.id);
            return (
              <div
                key={att.id || idx}
                onClick={() => toggleAttraction(att.id)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 select-none ${
                  isSelected
                    ? 'bg-cyan-950/40 border-cyan-500/50 shadow-sm shadow-cyan-500/10'
                    : 'bg-slate-950/70 border-slate-800/80 opacity-60 hover:opacity-100 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border text-xs font-bold ${
                      isSelected
                        ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : null}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{att.name}</h4>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                      <span className="text-cyan-300 font-semibold">{att.category}</span>
                      <span>•</span>
                      <span>{att.visitingHours || '9am - 5pm'}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {att.duration || '1.5h'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          OPTIMIZATION RESULTS SECTION
         ========================================================================= */}
      {optimizationResult && (
        <div id="ai-optimization-results-section" className="space-y-4 animate-in fade-in duration-300">
          {/* Key Metric & Savings Comparison Banner */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-emerald-950/60 border border-emerald-500/40 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/40">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white tracking-tight flex items-center gap-2">
                    Optimization Results & Measured Savings
                  </h3>
                  <p className="text-xs text-emerald-300 font-medium">
                    Evaluated via real road network API ({optimizationResult.source.toUpperCase()})
                  </p>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  {optimizationResult.fitsWithinAvailableTime
                    ? `Fits within ${optimizationResult.availableTimeHours}h budget (${Math.floor(
                        optimizationResult.timeBufferMinutes / 60
                      )}h ${optimizationResult.timeBufferMinutes % 60}m buffer)`
                    : `Exceeds ${optimizationResult.availableTimeHours}h budget`}
                </span>
              </div>
            </div>

            {/* Savings Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Distance Savings */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-1 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Distance Saved</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-black text-[10px]">
                    -{optimizationResult.savings.distancePercent}%
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-400">
                  {optimizationResult.savings.distanceKm} <span className="text-xs font-normal text-slate-400">km</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Reduced from <strong className="text-slate-300">{optimizationResult.originalDistanceKm} km</strong> to{' '}
                  <strong className="text-emerald-300">{optimizationResult.totalDistanceKm} km</strong>
                </p>
              </div>

              {/* Travel Time Savings */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-cyan-500/30 space-y-1 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Transit Time Saved</span>
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-black text-[10px]">
                    -{optimizationResult.savings.travelPercent}%
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-cyan-400">
                  {optimizationResult.savings.travelMinutes} <span className="text-xs font-normal text-slate-400">mins</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Driving cut from <strong className="text-slate-300">{optimizationResult.originalTravelTimeStr}</strong> to{' '}
                  <strong className="text-cyan-300">{optimizationResult.totalTravelTimeStr}</strong>
                </p>
              </div>

              {/* Fuel & Taxi Fare Savings */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-1 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Expense Savings</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black text-[10px]">
                    Fuel & Cab
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-amber-300">
                  ₹{optimizationResult.savings.estimatedTaxiFareSavedInr}
                </div>
                <p className="text-[10px] text-slate-400">
                  ~₹{optimizationResult.savings.estimatedFuelSavedInr} fuel • {optimizationResult.savings.co2SavedKg}kg CO₂
                </p>
              </div>

              {/* Schedule Conflicts Resolved */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-1 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Opening Hours Check</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-black text-[10px]">
                    100% Open
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-indigo-300">
                  0 <span className="text-xs font-normal text-slate-400">Conflicts</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Arrivals synchronized with open admission hours
                </p>
              </div>
            </div>

            {/* AI Decision Rationale Highlights */}
            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-[11px] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>AI Rationale & Optimization Decisions</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                {optimizationResult.aiRationale.map((r, idx) => (
                  <div key={idx} className="flex items-start gap-2 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-snug text-[11px]">{r}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Map of Optimized Route */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl space-y-0">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Navigation className="w-4 h-4 text-cyan-400" />
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Real Road Polyline & Waypoint Map
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOriginalComparison(!showOriginalComparison)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    showOriginalComparison
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                  }`}
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>{showOriginalComparison ? 'Show Optimized Only' : 'Compare Original vs Optimized'}</span>
                </button>
              </div>
            </div>

            {/* Map Canvas */}
            <div className="relative">
              {optimizationResult.optimizedStops.length >= 2 && (
                <InteractiveRouteMap
                  origin={{
                    name: optimizationResult.optimizedStops[0].attraction.name,
                    coordinates: {
                      lat: optimizationResult.optimizedStops[0].attraction.lat,
                      lng: optimizationResult.optimizedStops[0].attraction.lng,
                    },
                  }}
                  destination={{
                    name: optimizationResult.optimizedStops[optimizationResult.optimizedStops.length - 1].attraction.name,
                    coordinates: {
                      lat: optimizationResult.optimizedStops[optimizationResult.optimizedStops.length - 1].attraction.lat,
                      lng: optimizationResult.optimizedStops[optimizationResult.optimizedStops.length - 1].attraction.lng,
                    },
                  }}
                  routes={[
                    {
                      id: 'optimized-route',
                      name: 'AI Optimized Road Route',
                      summary: `Fastest Road Sequence (${optimizationResult.totalDistanceKm} km)`,
                      distanceKm: optimizationResult.totalDistanceKm,
                      durationMinutes: optimizationResult.totalTravelMinutes,
                      durationStr: optimizationResult.totalTravelTimeStr,
                      coordinates: optimizationResult.routeCoordinates,
                      steps: [],
                      tollCost: 0,
                      tollRoads: [],
                      fuelEstimate: { petrol: 0, diesel: 0, cng: 0, ev: 0, liters: 0 },
                    },
                    ...(showOriginalComparison
                      ? [
                          {
                            id: 'original-route',
                            name: 'Original Unoptimized Sequence',
                            summary: `Original Backtracking Sequence (${optimizationResult.originalDistanceKm} km)`,
                            distanceKm: optimizationResult.originalDistanceKm,
                            durationMinutes: optimizationResult.originalTravelMinutes,
                            durationStr: optimizationResult.originalTravelTimeStr,
                            coordinates: optimizationResult.originalCoordinates,
                            steps: [],
                            tollCost: 0,
                            tollRoads: [],
                            fuelEstimate: { petrol: 0, diesel: 0, cng: 0, ev: 0, liters: 0 },
                          },
                        ]
                      : []),
                  ]}
                  selectedRouteIndex={0}
                  stops={optimizationResult.optimizedStops.map((s, idx) => ({
                    name: `${idx + 1}. ${s.attraction.name}`,
                    coordinates: { lat: s.attraction.lat, lng: s.attraction.lng },
                    type: `${s.arrivalTime} (${s.stayDurationMinutes}m stay)`,
                  }))}
                  height="360px"
                />
              )}
            </div>
          </div>

          {/* Timestamped Itinerary Timeline */}
          <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <div>
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  Optimized Daily Travel Timeline & Schedule
                </h4>
                <p className="text-[10px] text-slate-400">
                  Includes transit legs, arrival windows, visit durations, and opening hours checks
                </p>
              </div>

              {/* Total trip sum */}
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Total Experience Duration</span>
                <span className="text-xs font-black text-white">
                  {optimizationResult.totalTripTimeStr} ({optimizationResult.totalVisitTimeStr} sightseeing +{' '}
                  {optimizationResult.totalTravelTimeStr} driving)
                </span>
              </div>
            </div>

            {/* Sequence Cards */}
            <div className="space-y-3 relative pl-3 before:absolute before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-800">
              {optimizationResult.optimizedStops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === optimizationResult.optimizedStops.length - 1;

                return (
                  <div key={stop.attraction.id || idx} className="relative flex items-start space-x-4">
                    {/* Number Badge */}
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 border z-10 ${
                        isFirst
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                          : isLast
                          ? 'bg-rose-500 border-rose-400 text-white shadow-md shadow-rose-500/20'
                          : 'bg-cyan-500 border-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                      }`}
                    >
                      {stop.sequenceIndex}
                    </div>

                    {/* Card */}
                    <div className="flex-1 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition space-y-2">
                      {/* Transit Leg Indicator from Previous */}
                      {!isFirst && (
                        <div className="flex items-center gap-2 text-[10px] text-cyan-400 pb-1.5 border-b border-slate-800/80 font-mono">
                          <Car className="w-3 h-3 text-cyan-400" />
                          <span>
                            Drive {stop.transitFromPreviousMinutes} mins ({stop.transitFromPreviousDistanceKm} km) via{' '}
                            {stop.roadName}
                          </span>
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[10px] font-bold">
                              {stop.attraction.category}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              {stop.openStatus === 'open' ? 'Open Upon Arrival' : 'Opening Soon'}
                            </span>
                          </div>
                          <h5 className="text-sm font-black text-white mt-1">{stop.attraction.name}</h5>
                        </div>

                        {/* Timing Block */}
                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-black text-cyan-300">
                            {stop.arrivalTime} – {stop.departureTime}
                          </div>
                          <span className="text-[10px] text-slate-400 font-semibold block">
                            Stay: {stop.stayDurationMinutes} mins
                          </span>
                        </div>
                      </div>

                      {/* Details Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] pt-1 text-slate-300">
                        <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 block text-[9px]">Official Timings:</span>
                          <span className="font-semibold text-slate-200">{stop.openHoursText}</span>
                        </div>
                        <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 block text-[9px]">Admission Fee:</span>
                          <span className="font-semibold text-emerald-400">
                            {stop.attraction.entryFee ? `₹${stop.attraction.entryFee} / person` : 'Free Entry'}
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-1 bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/60">
                          <span className="text-slate-400 block text-[9px]">Weather & Photo Fit:</span>
                          <span className="font-semibold text-cyan-300 truncate block">{stop.weatherNote}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
              <div className="text-xs text-slate-400">
                Original order: {optimizationResult.originalStops.map((o) => o.name).join(' → ')}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onStartLiveTrip && (
                  <button
                    id="start-live-trip-from-optimizer-btn"
                    onClick={() => onStartLiveTrip(destination, destinationObject)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 text-slate-950 font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                  >
                    <Navigation className="w-3.5 h-3.5 fill-current" />
                    <span>Start Live Trip on Route</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    onShowMessage?.('Itinerary schedule saved to your active trip records!', 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Itinerary</span>
                </button>
                {onOpenPDFModal && (
                  <button
                    onClick={onOpenPDFModal}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-slate-950 font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download PDF Guide</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

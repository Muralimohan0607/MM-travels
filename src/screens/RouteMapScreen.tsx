import React, { useState, useEffect } from 'react';
import {
  Route,
  Plane,
  Train,
  Bus,
  Car,
  MapPin,
  Clock,
  IndianRupee,
  Navigation,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Fuel,
  Sparkles,
  Layers,
  AlertCircle,
  Zap,
  Calculator,
} from 'lucide-react';
import { AndroidTopAppBar } from '../components/android/AndroidTopAppBar';
import { InteractiveRouteMap } from '../components/InteractiveRouteMap';
import { AIRouteOptimizerView } from '../components/AIRouteOptimizerView';
import { Destination } from '../types/travel';
import {
  computeRealRoute,
  RealRouteResult,
  RouteOption,
} from '../utils/realRoutingService';
import { getRealTrainBookingUrls } from '../utils/realBookingService';

interface RouteMapScreenProps {
  initialDestination?: string;
  destinationObject?: Destination | null;
  initialTab?: 'transit' | 'optimizer';
  preselectedAttractions?: any[];
  onBack?: () => void;
  onBookTransit?: (mode: string, origin: string, destination: string, cost: number) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onStartLiveTrip?: (destinationName: string, destObj?: Destination | null) => void;
  onOpenBudgetOptimizer?: (destinationName: string) => void;
}

export const RouteMapScreen: React.FC<RouteMapScreenProps> = ({
  initialDestination = 'Coorg (Kodagu)',
  destinationObject,
  initialTab = 'transit',
  preselectedAttractions,
  onBack,
  onBookTransit,
  onShowMessage,
  onStartLiveTrip,
  onOpenBudgetOptimizer,
}) => {
  const [activeTab, setActiveTab] = useState<'transit' | 'optimizer'>(initialTab);
  const [origin, setOrigin] = useState('Bengaluru');
  const [destination, setDestination] = useState(initialDestination);
  const [selectedMode, setSelectedMode] = useState<'bus' | 'flight' | 'train' | 'car'>('car');
  const [fuelType, setFuelType] = useState<'petrol' | 'diesel' | 'cng' | 'ev'>('petrol');
  const [avoidTolls, setAvoidTolls] = useState(false);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  const [routeResult, setRouteResult] = useState<RealRouteResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync if initialDestination or destinationObject changes
  useEffect(() => {
    if (destinationObject?.name) {
      setDestination(destinationObject.name);
    } else if (initialDestination) {
      setDestination(initialDestination);
    }
  }, [initialDestination, destinationObject]);

  // Sync initialTab when passed
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const origins = ['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai', 'Delhi', 'Mangaluru', 'Kochi', 'Pune'];
  const destinations = [
    'Chikmagalur (Coffee Country)',
    'Coorg (Kodagu)',
    'Munnar',
    'Goa (Panaji)',
    'Ooty (Udhagamandalam)',
    'Hampi',
    'Alleppey (Backwaters)',
    'Lepakshi',
    'Manali',
    'Shimla',
    'Rishikesh',
    'Wayanad',
    'Pondicherry',
    'Udaipur',
    'Varanasi',
  ];

  // Fetch real routing
  const fetchRealRoute = async () => {
    setIsLoading(true);
    try {
      // Pass coordinates directly from destinationObject if available to guarantee exact location precision
      const destParam =
        destinationObject?.coordinates && destination === destinationObject.name
          ? destinationObject.coordinates
          : destination;

      const res = await fetch('/api/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin,
          destination: destParam,
          mode: selectedMode,
          avoidTolls,
          fuelType,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.route) {
          const r = data.route;
          setRouteResult({
            origin: {
              name: r.origin,
              coordinates: r.originCoordinates,
            },
            destination: {
              name: r.destination,
              coordinates: r.destinationCoordinates,
            },
            mode: selectedMode,
            distanceKm: r.totalDistanceKm,
            durationStr: r.durationStr,
            durationMinutes: r.totalDistanceKm ? Math.round(r.totalDistanceKm * 1.1) : 180,
            selectedRouteIndex: selectedRouteIdx,
            routes: r.routes || [],
            stops: r.detailedStops || [],
            tolls: r.tolls || { hasTolls: false, estimatedCost: 0, tollCount: 0, fastagAccepted: true, plazaNames: [] },
            fuelCost: r.fuelCost || { petrol: 0, diesel: 0, cng: 0, ev: 0, selectedCost: 0, fuelType: 'petrol', mileageKmPerUnit: 15, unitPrice: 101.94, co2Kg: 0 },
            multiModalTimes: r.multiModalTimes || {
              car: { durationStr: '4h 30m', fare: 3200 },
              bus: { durationStr: '5h 45m', fare: 950 },
              train: { durationStr: '4h 15m', fare: 650 },
              flight: { durationStr: '1h 10m', fare: 4200, available: true },
            },
            source: r.source || 'osrm_live',
          });
          return;
        }
      }

      // Fallback to client-side real routing service
      const clientRoute = await computeRealRoute({
        origin,
        destination: destParam,
        mode: selectedMode,
        avoidTolls,
        fuelType,
      });
      setRouteResult(clientRoute);
    } catch (e) {
      console.warn('Backend route fetch failed, using client routing engine:', e);
      try {
        const clientRoute = await computeRealRoute({
          origin,
          destination,
          mode: selectedMode,
          avoidTolls,
          fuelType,
        });
        setRouteResult(clientRoute);
      } catch (err) {
        console.error('Routing failed:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRealRoute();
  }, [origin, destination, selectedMode, avoidTolls, fuelType]);

  const activeRoute: RouteOption | undefined =
    routeResult?.routes?.[selectedRouteIdx] || routeResult?.routes?.[0];

  const currentDistanceKm = activeRoute?.distanceKm || routeResult?.distanceKm || 0;
  const currentDurationStr =
    selectedMode === 'car'
      ? activeRoute?.durationStr || routeResult?.multiModalTimes?.car?.durationStr || '4h 30m'
      : selectedMode === 'bus'
      ? routeResult?.multiModalTimes?.bus?.durationStr || '5h 30m'
      : selectedMode === 'train'
      ? routeResult?.multiModalTimes?.train?.durationStr || '4h 15m'
      : routeResult?.multiModalTimes?.flight?.durationStr || '1h 15m';

  const currentFare =
    selectedMode === 'car'
      ? routeResult?.multiModalTimes?.car?.fare || Math.round(currentDistanceKm * 14.5 + 450)
      : selectedMode === 'bus'
      ? routeResult?.multiModalTimes?.bus?.fare || Math.round(currentDistanceKm * 3.2)
      : selectedMode === 'train'
      ? routeResult?.multiModalTimes?.train?.fare || Math.round(currentDistanceKm * 1.85)
      : routeResult?.multiModalTimes?.flight?.fare || 4200;

  const modeOptions = [
    {
      id: 'car' as const,
      label: 'Private Car',
      icon: Car,
      estTime: routeResult?.multiModalTimes?.car?.durationStr || '--',
      estCost: routeResult?.multiModalTimes?.car?.fare || 0,
    },
    {
      id: 'bus' as const,
      label: 'Volvo Bus',
      icon: Bus,
      estTime: routeResult?.multiModalTimes?.bus?.durationStr || '--',
      estCost: routeResult?.multiModalTimes?.bus?.fare || 0,
    },
    {
      id: 'train' as const,
      label: 'Express Rail',
      icon: Train,
      estTime: routeResult?.multiModalTimes?.train?.durationStr || '--',
      estCost: routeResult?.multiModalTimes?.train?.fare || 0,
    },
    {
      id: 'flight' as const,
      label: 'Air Flight',
      icon: Plane,
      estTime: routeResult?.multiModalTimes?.flight?.available
        ? routeResult.multiModalTimes.flight.durationStr
        : 'N/A',
      estCost: routeResult?.multiModalTimes?.flight?.available
        ? routeResult.multiModalTimes.flight.fare
        : 0,
    },
  ];

  return (
    <div
      id="android-route-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-10 select-none"
    >
      {/* Top App Bar */}
      <AndroidTopAppBar
        title={activeTab === 'optimizer' ? 'AI Route Optimizer' : 'Multi-Modal Route Planner'}
        subtitle={activeTab === 'optimizer' ? `Smart Attraction Sequencing • ${destination}` : `${origin} → ${destination}`}
        showBack={!!onBack}
        onBack={onBack}
      />

      {/* Mode Switcher Tabs */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 shrink-0">
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
          <button
            id="tab-intercity-corridor"
            onClick={() => setActiveTab('transit')}
            className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'transit'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Intercity Corridor</span>
          </button>
          <button
            id="tab-ai-route-optimizer"
            onClick={() => setActiveTab('optimizer')}
            className={`py-2 px-3 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'optimizer'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>AI Route Optimizer</span>
          </button>
        </div>
      </div>

      {/* AI Budget Optimizer Banner */}
      {onOpenBudgetOptimizer && (
        <div className="px-4 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2 text-xs text-slate-300 min-w-0 pr-2">
            <Calculator className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">Need to cut costs for {destination}?</span>
          </div>
          <button
            id="route-open-budget-btn"
            onClick={() => onOpenBudgetOptimizer(destination)}
            className="px-2.5 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[11px] font-bold border border-cyan-500/40 transition shrink-0 cursor-pointer flex items-center space-x-1"
          >
            <span>Optimize Budget</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {activeTab === 'optimizer' ? (
        <div className="p-4">
          <AIRouteOptimizerView
            currentDestinationName={destination}
            destinationObject={destinationObject}
            preselectedAttractions={preselectedAttractions}
            onShowMessage={onShowMessage}
            onStartLiveTrip={onStartLiveTrip}
          />
        </div>
      ) : (
        <>
          {/* Origin & Destination Selectors */}
          <div className="p-4 bg-slate-900 border-b border-slate-800 space-y-3">
        <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
          {/* Origin */}
          <div className="flex items-center space-x-2.5">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
              A
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold block">From (Origin)</label>
              <select
                value={origin}
                onChange={(e) => {
                  setOrigin(e.target.value);
                  setSelectedRouteIdx(0);
                }}
                className="w-full bg-transparent text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                {origins.map((o) => (
                  <option key={o} value={o} className="bg-slate-900 text-white">
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-px bg-slate-800/80 ml-8" />

          {/* Destination */}
          <div className="flex items-center space-x-2.5">
            <div className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center text-xs font-bold shrink-0">
              B
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-slate-400 uppercase font-semibold block">To (Destination)</label>
                {destinationObject && destination === destinationObject.name && (
                  <span className="text-[9px] text-cyan-400 font-bold">
                    📍 Real Search Coords
                  </span>
                )}
              </div>
              <select
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setSelectedRouteIdx(0);
                }}
                className="w-full bg-transparent text-sm font-bold text-white focus:outline-none cursor-pointer"
              >
                {destinations.map((d) => (
                  <option key={d} value={d} className="bg-slate-900 text-white">
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Transit Mode Selection */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          {modeOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedMode === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => {
                  setSelectedMode(opt.id);
                  setSelectedRouteIdx(0);
                }}
                className={`py-2 px-1 rounded-2xl flex flex-col items-center justify-center transition cursor-pointer border ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="text-[10px] whitespace-nowrap">{opt.label.split(' ')[0]}</span>
                <span className="text-[9px] opacity-80">
                  {opt.estCost > 0 ? `₹${opt.estCost.toLocaleString()}` : opt.estTime}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI 3D Smart Map Header */}
      <div className="px-4 pt-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>AI 3D Smart Map</span>
          </span>
        </div>
        <span className="text-[10px] text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded-full border border-slate-800">
          Real Attractions • Hotels • Food • Transit • Traffic • Weather
        </span>
      </div>

      {/* Real Interactive Map Component */}
      <div className="px-4 pt-1.5">
        {routeResult && routeResult.routes.length > 0 ? (
          <InteractiveRouteMap
            origin={routeResult.origin}
            destination={routeResult.destination}
            routes={routeResult.routes}
            selectedRouteIndex={selectedRouteIdx}
            onSelectRoute={(idx) => setSelectedRouteIdx(idx)}
            stops={routeResult.stops}
            height="340px"
            destinationName={destination}
            onNavigateToPlace={(place) => {
              if (onShowMessage) {
                onShowMessage(`Route calibrated to ${place.name} (${place.subcategory || place.category})`, 'info');
              }
            }}
          />
        ) : (
          <div className="h-72 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400 animate-pulse space-y-2">
            <div className="w-8 h-8 rounded-full border-2 border-cyan-400/40 border-t-cyan-400 animate-spin" />
            <p className="font-semibold text-cyan-300">Calibrating AI 3D Smart Map...</p>
            <p className="text-[11px] text-slate-500">Plotting real attractions, hotels, transit, and live traffic corridors</p>
          </div>
        )}
      </div>

      {/* Transit Overview Banner */}
      <div className="p-4 space-y-4">
        <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-md flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Selected Transport Mode
              </span>
              {routeResult?.source && (
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                  Live Engine
                </span>
              )}
            </div>
            <h4 className="text-base font-black text-white capitalize flex items-center gap-1.5">
              <Navigation className="w-4 h-4 text-cyan-400" />
              {selectedMode} Express Route
            </h4>
            <div className="flex items-center space-x-3 text-xs text-slate-300">
              <span className="flex items-center gap-1 font-bold text-amber-300">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                {currentDurationStr}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-bold text-cyan-300">
                <Route className="w-3.5 h-3.5 text-cyan-400" />
                {currentDistanceKm} km
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Fare</span>
            <p className="text-lg font-black text-emerald-400">
              ₹{currentFare.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Alternate Routes Switcher (When available) */}
        {routeResult && routeResult.routes.length > 1 && (
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Alternate Routes Available
              </h5>
              <span className="text-[10px] text-cyan-400 font-bold">
                {routeResult.routes.length} paths computed
              </span>
            </div>
            <div className="space-y-1.5">
              {routeResult.routes.map((rt, idx) => {
                const isSelected = idx === selectedRouteIdx;
                return (
                  <button
                    key={rt.id || idx}
                    onClick={() => setSelectedRouteIdx(idx)}
                    className={`w-full p-2.5 rounded-xl text-left border flex items-center justify-between transition cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-cyan-400 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{rt.name}</span>
                        {idx === 0 && (
                          <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300 font-bold">
                            Fastest
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400">{rt.summary}</p>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className="text-xs font-bold text-emerald-400">{rt.distanceKm} km</div>
                      <div className="text-[10px] text-slate-400">{rt.durationStr}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tolls & Fuel Cost Details */}
        {selectedMode === 'car' && routeResult && (
          <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5 text-amber-400" />
                Calculated Fuel & Toll Expenses
              </h4>
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <label>Fuel:</label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as any)}
                  className="bg-slate-800 text-cyan-300 font-bold rounded px-1.5 py-0.5 border border-slate-700"
                >
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="cng">CNG</option>
                  <option value="ev">EV</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block font-semibold">Estimated Fuel Cost</span>
                <span className="text-sm font-black text-amber-300">
                  ₹{routeResult.fuelCost.selectedCost.toLocaleString()}
                </span>
                <p className="text-[9px] text-slate-500 mt-0.5">
                  ~{(currentDistanceKm / routeResult.fuelCost.mileageKmPerUnit).toFixed(1)}{' '}
                  {fuelType === 'ev' ? 'kWh' : fuelType === 'cng' ? 'kg' : 'L'} @ ₹
                  {routeResult.fuelCost.unitPrice}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-semibold">FASTag Tolls</span>
                  {routeResult.tolls.hasTolls && (
                    <span className="text-[9px] text-emerald-400 font-bold">Auto FASTag</span>
                  )}
                </div>
                <span className="text-sm font-black text-emerald-400">
                  ₹{routeResult.tolls.estimatedCost.toLocaleString()}
                </span>
                <p className="text-[9px] text-slate-500 mt-0.5">
                  {routeResult.tolls.hasTolls
                    ? `~${routeResult.tolls.tollCount} Express Plazas`
                    : 'Toll-free route'}
                </p>
              </div>
            </div>

            {/* Avoid Tolls Option */}
            <div className="flex items-center justify-between pt-1">
              <label className="text-[11px] text-slate-300 cursor-pointer flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={avoidTolls}
                  onChange={(e) => setAvoidTolls(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
                />
                Avoid Tolls & Expressways
              </label>
              <span className="text-[10px] text-slate-400">
                Carbon: {routeResult.fuelCost.co2Kg} kg CO₂
              </span>
            </div>
          </div>
        )}

        {/* Visual Stops Timeline */}
        <div className="p-4 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Route Waypoints & Stops
            </h4>
            <span className="text-[10px] text-slate-400">
              {routeResult?.stops.length || 2} checkpoints
            </span>
          </div>

          <div className="space-y-4 relative pl-3 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
            {(routeResult?.stops || []).map((stop, idx, arr) => {
              const isFirst = idx === 0;
              const isLast = idx === arr.length - 1;
              const isToll = stop.type.toLowerCase().includes('toll');
              return (
                <div key={idx} className="flex items-start space-x-3 relative">
                  <div
                    className={`w-4 h-4 rounded-full border-2 shrink-0 z-10 mt-0.5 ${
                      isFirst
                        ? 'bg-emerald-500 border-emerald-300'
                        : isLast
                        ? 'bg-rose-500 border-rose-300'
                        : isToll
                        ? 'bg-amber-500 border-amber-300'
                        : 'bg-cyan-500 border-slate-900'
                    }`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-white">{stop.name}</h5>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {stop.timeEstimate || (isFirst ? 'Start' : isLast ? 'Arrival' : 'Halt')}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">{stop.type}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

          {/* Live Trip Button */}
          {onStartLiveTrip && (
            <button
              id="start-live-trip-corridor-btn"
              onClick={() => onStartLiveTrip(destination, destinationObject)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-black text-xs shadow-xl shadow-emerald-500/20 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Navigation className="w-4 h-4 fill-current" />
              <span>Launch LIVE TRIP MODE with Real GPS</span>
            </button>
          )}

          {/* Direct Live Train Booking Button */}
          {selectedMode === 'train' && (
            <a
              href={getRealTrainBookingUrls(origin, destination).primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-xl shadow-amber-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Train className="w-4 h-4" />
              <span>Book Live Train on ConfirmTkt / IRCTC ↗</span>
            </a>
          )}

          {/* Action Button */}
          <button
            onClick={() => {
              if (onBookTransit) {
                onBookTransit(selectedMode, origin, destination, currentFare);
              } else {
                onShowMessage?.(
                  `Booking pass requested for ${selectedMode.toUpperCase()} from ${origin} to ${destination} (₹${currentFare.toLocaleString()})`,
                  'success'
                );
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>Reserve {selectedMode.toUpperCase()} Ticket / Pass</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        </>
      )}
    </div>
  );
};

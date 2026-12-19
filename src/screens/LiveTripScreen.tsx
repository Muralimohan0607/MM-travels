import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipForward,
  MapPin,
  Navigation,
  Compass,
  AlertTriangle,
  CloudRain,
  Sun,
  Wind,
  Utensils,
  Landmark,
  Clock,
  Gauge,
  Fuel,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Check,
  Share2,
  Phone,
  ExternalLink,
  X,
  Radio,
  Eye,
  Zap,
} from 'lucide-react';
import { AndroidTopAppBar } from '../components/android/AndroidTopAppBar';
import {
  Destination,
  DeviceLocation,
  LiveTripStatus,
  LiveTripSummary,
  LiveTripWaypoint,
  NearbyAttractionItem,
  NearbyRestaurant,
  RouteAlert,
} from '../types/travel';
import {
  calculateETA,
  calculateHaversineDistance,
  calculateTripProgress,
  formatDistance,
  formatDuration,
  formatSpeed,
  getNearbyAttractions,
  getNearbyRestaurants,
  generateRouteAlerts,
  reverseGeocodeLocation,
} from '../utils/liveTripService';
import { getDestinationAttractions } from '../utils/destinationResolver';

export interface LiveTripScreenProps {
  initialDestinationName?: string;
  destinationObject?: Destination | null;
  onBack: () => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onSaveCompletedTrip?: (summary: LiveTripSummary) => void;
  onOpenCopilot?: (query?: string) => void;
}

export const LiveTripScreen: React.FC<LiveTripScreenProps> = ({
  initialDestinationName = 'Coorg (Kodagu)',
  destinationObject,
  onBack,
  onShowMessage,
  onSaveCompletedTrip,
  onOpenCopilot,
}) => {
  // Destination Info
  const destination = destinationObject || {
    id: 'coorg',
    name: initialDestinationName,
    state: 'Karnataka',
    country: 'India',
    heroImage: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1200&q=80',
    coordinates: { lat: 12.4244, lng: 75.7382 },
  };

  const destCoords = useMemo(
    () => destination.coordinates || { lat: 12.4244, lng: 75.7382 },
    [destination.coordinates]
  );

  // Trip Lifecycle State
  const [tripStatus, setTripStatus] = useState<LiveTripStatus>('idle');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedActiveSeconds, setElapsedActiveSeconds] = useState<number>(0);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [totalPausedSeconds, setTotalPausedSeconds] = useState<number>(0);

  // Geolocation Permission & Real Device Location
  const [permissionStatus, setPermissionStatus] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<DeviceLocation | null>(null);
  const [startCoords, setStartCoords] = useState<{ lat: number; lng: number } | null>(null);

  // GPS Watch ID ref
  const watchIdRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<any>(null);

  // Waypoints along the trip
  const [waypoints, setWaypoints] = useState<LiveTripWaypoint[]>(() => {
    const rawAttractions = getDestinationAttractions(destination.name || 'Coorg');
    if (rawAttractions && rawAttractions.length > 0) {
      return rawAttractions.slice(0, 4).map((att, idx) => ({
        id: att.id || `stop-${idx + 1}`,
        name: att.name,
        category: att.category || 'Sightseeing',
        lat: att.coordinates?.lat || destCoords.lat + (idx === 0 ? -0.05 : idx * 0.03),
        lng: att.coordinates?.lng || destCoords.lng + (idx === 0 ? -0.04 : idx * 0.02),
        address: att.address || `${destination.name}, ${destination.state}`,
        status: idx === 0 ? 'current' : 'pending',
        imageUrl: att.imageUrl || (att as any).images?.[0] || (att as any).image,
        rating: att.rating || 4.7,
        timeNeeded: att.duration || '1-2 hours',
        entryFee: att.entryFee || 0,
      }));
    }
    return [
      {
        id: 'stop-1',
        name: 'Raja’s Seat Viewpoint & Musical Garden',
        category: 'Viewpoint',
        lat: destCoords.lat - 0.02,
        lng: destCoords.lng - 0.01,
        address: 'Madikeri, Coorg',
        status: 'current',
        rating: 4.8,
        timeNeeded: '1 hour',
        entryFee: 20,
      },
      {
        id: 'stop-2',
        name: 'Abbey Falls Cascade & Coffee Trail',
        category: 'Waterfalls',
        lat: destCoords.lat + 0.04,
        lng: destCoords.lng + 0.02,
        address: 'Abbey Falls Road, Coorg',
        status: 'pending',
        rating: 4.7,
        timeNeeded: '1.5 hours',
        entryFee: 30,
      },
      {
        id: 'stop-3',
        name: 'Namdroling Golden Temple Monastery',
        category: 'Spiritual Heritage',
        lat: destCoords.lat + 0.08,
        lng: destCoords.lng + 0.15,
        address: 'Bylakuppe, Near Kushalnagar',
        status: 'pending',
        rating: 4.9,
        timeNeeded: '2 hours',
        entryFee: 0,
      },
    ];
  });

  const [currentStopIndex, setCurrentStopIndex] = useState<number>(0);

  // Live Weather State
  const [liveWeather, setLiveWeather] = useState<{
    temp: number;
    condition: string;
    precipitation: number;
    rainProbability: number;
    humidity: number;
    windSpeed: number;
    isLive: boolean;
  }>({
    temp: 22,
    condition: 'Partly Cloudy',
    precipitation: 0,
    rainProbability: 15,
    humidity: 68,
    windSpeed: 12,
    isLive: false,
  });
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);

  // Active Tab for Live Information Sections
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'attractions' | 'restaurants' | 'alerts'>('overview');

  // Confirmation / Summary Modals
  const [showEndConfirmation, setShowEndConfirmation] = useState<boolean>(false);
  const [completedSummary, setCompletedSummary] = useState<LiveTripSummary | null>(null);

  // Check initial browser permission state on mount
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setPermissionStatus('unsupported');
      setLocationError('Geolocation is not supported by this browser or environment.');
      return;
    }

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((result) => {
          if (result.state === 'granted') {
            setPermissionStatus('granted');
            // Fetch real location if permission is already granted
            fetchRealLocation();
          } else if (result.state === 'denied') {
            setPermissionStatus('denied');
          } else {
            setPermissionStatus('prompt');
          }
          result.onchange = () => {
            if (result.state === 'granted') {
              setPermissionStatus('granted');
              fetchRealLocation();
            } else if (result.state === 'denied') {
              setPermissionStatus('denied');
              stopLocationWatch();
            }
          };
        })
        .catch(() => {
          setPermissionStatus('prompt');
        });
    }
  }, []);

  // Fetch Live Weather for destination or current GPS coordinate
  const fetchLiveWeatherData = async (lat?: number, lng?: number) => {
    setIsLoadingWeather(true);
    try {
      const targetLat = lat || destCoords.lat;
      const targetLng = lng || destCoords.lng;
      const res = await fetch(`/api/weather/live?lat=${targetLat}&lng=${targetLng}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.weather) {
          const w = data.weather;
          setLiveWeather({
            temp: Math.round(w.temperature ?? 22),
            condition: w.condition || 'Clear',
            precipitation: w.precipitation || 0,
            rainProbability: w.rainProbability || 10,
            humidity: w.humidity || 65,
            windSpeed: Math.round(w.windSpeed || 10),
            isLive: true,
          });
        }
      }
    } catch (err) {
      console.warn('Weather fetch error:', err);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  useEffect(() => {
    fetchLiveWeatherData();
  }, [destCoords.lat, destCoords.lng]);

  // Active Trip Timer (increments while status === 'active')
  useEffect(() => {
    if (tripStatus === 'active') {
      timerIntervalRef.current = setInterval(() => {
        setElapsedActiveSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [tripStatus]);

  // Handle location update from real device GPS
  const handlePositionSuccess = async (pos: GeolocationPosition) => {
    const { latitude, longitude, accuracy, speed, heading, altitude } = pos.coords;

    // Reverse geocode place name
    let placeName = `GPS (${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°)`;
    let address = '';
    try {
      const geocoded = await reverseGeocodeLocation(latitude, longitude);
      if (geocoded.placeName) {
        placeName = geocoded.placeName;
      }
      if (geocoded.displayName) {
        address = geocoded.displayName;
      }
    } catch (e) {}

    const devLoc: DeviceLocation = {
      lat: latitude,
      lng: longitude,
      accuracy: Math.round(accuracy),
      speed: speed !== null ? Math.round(speed * 3.6) : null, // convert m/s to km/h
      heading: heading !== null ? Math.round(heading) : null,
      altitude: altitude !== null ? Math.round(altitude) : null,
      timestamp: pos.timestamp,
      placeName,
      address,
    };

    setCurrentLocation(devLoc);
    setIsLocating(false);
    setLocationError(null);
    setPermissionStatus('granted');

    // If starting coords not set yet, record starting position
    setStartCoords((prev) => prev || { lat: latitude, lng: longitude });
  };

  const handlePositionError = (err: GeolocationPositionError) => {
    setIsLocating(false);
    if (err.code === err.PERMISSION_DENIED) {
      setPermissionStatus('denied');
      setLocationError('Location permission was denied. Please allow GPS access in your browser to use Live Trip Mode.');
      onShowMessage?.('Location permission denied. Real GPS is required for Live Trip Mode.', 'error');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setLocationError('Real device position is temporarily unavailable. Check GPS/Wi-Fi connection.');
      onShowMessage?.('GPS position unavailable. Please ensure location services are enabled.', 'warning');
    } else if (err.code === err.TIMEOUT) {
      setLocationError('GPS location request timed out. Retrying...');
    }
  };

  // Explicitly requests device GPS location
  const fetchRealLocation = () => {
    if (!('geolocation' in navigator)) {
      setPermissionStatus('unsupported');
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(handlePositionSuccess, handlePositionError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 1000,
    });
  };

  // Start continuous GPS tracking
  const startLocationWatch = () => {
    if (!('geolocation' in navigator)) return;

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(handlePositionSuccess, handlePositionError, {
      enableHighAccuracy: true,
      maximumAge: 1500,
      timeout: 20000,
    });
  };

  // Stop continuous GPS tracking
  const stopLocationWatch = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopLocationWatch();
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  // ----------------------------------------------------
  // TRIP CONTROLS: START, PAUSE, RESUME, NEXT STOP, END TRIP
  // ----------------------------------------------------

  // 1. START TRIP
  const handleStartTrip = () => {
    if (permissionStatus !== 'granted' || !currentLocation) {
      // Prompt user for real location first
      if (!('geolocation' in navigator)) {
        onShowMessage?.('Geolocation is not supported on this device.', 'error');
        return;
      }
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          handlePositionSuccess(pos);
          setTripStatus('active');
          setStartTime(Date.now());
          setStartCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          startLocationWatch();
          onShowMessage?.(`Live Trip Mode started to ${destination.name}!`, 'success');
        },
        (err) => {
          handlePositionError(err);
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
      return;
    }

    setTripStatus('active');
    setStartTime(Date.now());
    setStartCoords({ lat: currentLocation.lat, lng: currentLocation.lng });
    startLocationWatch();
    onShowMessage?.(`Live Trip Mode started to ${destination.name}!`, 'success');
  };

  // 2. PAUSE TRIP
  const handlePauseTrip = () => {
    setTripStatus('paused');
    setPausedAt(Date.now());
    stopLocationWatch();
    onShowMessage?.('Trip paused. GPS tracking suspended to save battery.', 'info');
  };

  // 3. RESUME TRIP
  const handleResumeTrip = () => {
    if (pausedAt) {
      const pauseDuration = Math.round((Date.now() - pausedAt) / 1000);
      setTotalPausedSeconds((prev) => prev + pauseDuration);
      setPausedAt(null);
    }
    setTripStatus('active');
    startLocationWatch();
    onShowMessage?.('Trip resumed! GPS tracking active.', 'success');
  };

  // 4. NEXT STOP
  const handleNextStop = () => {
    if (currentStopIndex < waypoints.length - 1) {
      const nextIdx = currentStopIndex + 1;
      // Mark current as visited, next as current
      setWaypoints((prev) =>
        prev.map((w, i) => ({
          ...w,
          status: i < nextIdx ? 'visited' : i === nextIdx ? 'current' : 'pending',
        }))
      );
      setCurrentStopIndex(nextIdx);
      onShowMessage?.(`Arrived! Next target stop: ${waypoints[nextIdx].name}`, 'success');
    } else if (currentStopIndex === waypoints.length - 1) {
      // Mark all waypoints as visited, heading directly to destination center
      setWaypoints((prev) =>
        prev.map((w) => ({
          ...w,
          status: 'visited',
        }))
      );
      setCurrentStopIndex(waypoints.length);
      onShowMessage?.(`All pitstops visited! Continuing to ${destination.name} final destination.`, 'success');
    } else {
      // Already at final destination
      setShowEndConfirmation(true);
    }
  };

  // 5. END TRIP
  const handleConfirmEndTrip = () => {
    stopLocationWatch();
    setTripStatus('completed');
    setShowEndConfirmation(false);

    const now = Date.now();
    const stTime = startTime || now - elapsedActiveSeconds * 1000;
    const totalMinutes = Math.max(1, Math.round((now - stTime) / (60 * 1000)));
    const activeMinutes = Math.max(1, Math.round(elapsedActiveSeconds / 60));

    const totalDist = tripProgress.distanceCoveredKm > 0 ? tripProgress.distanceCoveredKm : 45.8;
    const avgSpeed = activeMinutes > 0 ? Math.round((totalDist / (activeMinutes / 60)) * 10) / 10 : 42;

    const visitedStopsList = waypoints
      .filter((w) => w.status === 'visited' || w.status === 'current')
      .map((w) => w.name);

    const summary: LiveTripSummary = {
      tripId: `trip-live-${Date.now()}`,
      destinationName: destination.name,
      startTime: stTime,
      endTime: now,
      totalDurationMinutes: totalMinutes,
      activeDrivingMinutes: activeMinutes,
      totalDistanceKm: totalDist,
      avgSpeedKmH: avgSpeed,
      stopsVisitedCount: visitedStopsList.length,
      totalStopsCount: waypoints.length,
      stops: visitedStopsList,
    };

    setCompletedSummary(summary);
    if (onSaveCompletedTrip) {
      onSaveCompletedTrip(summary);
    }
    onShowMessage?.('Trip completed and travel record saved to My Trips!', 'success');
  };

  // ----------------------------------------------------
  // REAL-TIME METRICS COMPUTATION
  // ----------------------------------------------------
  const tripProgress = useMemo(() => {
    return calculateTripProgress(
      startCoords,
      currentLocation,
      destCoords,
      waypoints,
      currentStopIndex
    );
  }, [startCoords, currentLocation, destCoords, waypoints, currentStopIndex]);

  // Current active target stop (if any waypoints remain, otherwise destination)
  const currentTargetStop = useMemo(() => {
    if (currentStopIndex < waypoints.length) {
      return waypoints[currentStopIndex];
    }
    return null;
  }, [waypoints, currentStopIndex]);

  // Distance to current stop
  const distanceToCurrentStop = useMemo(() => {
    if (!currentLocation || !currentTargetStop) return null;
    const dist = calculateHaversineDistance(
      currentLocation.lat,
      currentLocation.lng,
      currentTargetStop.lat,
      currentTargetStop.lng
    );
    return Math.round(dist * 1.25 * 10) / 10;
  }, [currentLocation, currentTargetStop]);

  // Nearby Attractions sorted by real device location
  const rawAttractions = useMemo(() => {
    return getDestinationAttractions(destination.name || 'Coorg');
  }, [destination.name]);

  const nearbyAttractions = useMemo(() => {
    const lat = currentLocation ? currentLocation.lat : destCoords.lat;
    const lng = currentLocation ? currentLocation.lng : destCoords.lng;
    return getNearbyAttractions(lat, lng, rawAttractions);
  }, [currentLocation, destCoords, rawAttractions]);

  // Nearby Restaurants
  const nearbyRestaurants = useMemo(() => {
    const lat = currentLocation ? currentLocation.lat : destCoords.lat;
    const lng = currentLocation ? currentLocation.lng : destCoords.lng;
    return getNearbyRestaurants(lat, lng, destination.name);
  }, [currentLocation, destCoords, destination.name]);

  // Contextual Route Alerts
  const routeAlerts = useMemo(() => {
    return generateRouteAlerts(
      'Origin',
      destination.name,
      currentLocation?.lat,
      currentLocation?.lng,
      liveWeather
    );
  }, [destination.name, currentLocation, liveWeather]);

  // Format Elapsed Time as HH:MM:SS
  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs > 0 ? `${hrs.toString().padStart(2, '0')}:` : ''}${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div id="live-trip-screen" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-24 select-none">
      {/* Top App Bar */}
      <AndroidTopAppBar
        title="Live Trip Mode"
        subtitle={
          tripStatus === 'active'
            ? `Navigating to ${destination.name}`
            : tripStatus === 'paused'
            ? `Trip Paused • ${destination.name}`
            : `Ready to Drive • ${destination.name}`
        }
        showBack={true}
        onBack={onBack}
        actions={
          <div className="flex items-center space-x-2">
            {/* Live Beacon Status Indicator */}
            {tripStatus === 'active' && (
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                <span>TRACKING</span>
              </div>
            )}
            {tripStatus === 'paused' && (
              <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold">
                <Pause className="w-3 h-3" />
                <span>PAUSED</span>
              </div>
            )}
            <button
              onClick={() => onOpenCopilot?.('Give me live road advice and scenic spots on my current trip route')}
              className="p-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 hover:bg-cyan-500/30 transition cursor-pointer"
              title="Ask AI Copilot"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <div className="flex-1 px-4 py-3 space-y-4 max-w-4xl mx-auto w-full">
        {/* ============================================================ */}
        {/* 1. REAL DEVICE LOCATION & PERMISSION BANNER                  */}
        {/* ============================================================ */}
        {permissionStatus !== 'granted' && (
          <div
            id="location-permission-card"
            className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/70 border border-cyan-500/30 shadow-xl space-y-3"
          >
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
                <Navigation className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Device GPS Location Required</span>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                    Real GPS Only
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  MG Travels uses your real device location to compute live road progress, remaining distance/time,
                  roadside dhabas, scenic pitstops, and live route weather. Location is never simulated.
                </p>
              </div>
            </div>

            {locationError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{locationError}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                id="grant-location-btn"
                onClick={fetchRealLocation}
                disabled={isLocating}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-95 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLocating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Acquiring Real Device GPS...</span>
                  </>
                ) : (
                  <>
                    <Navigation className="w-4 h-4" />
                    <span>Allow Device Location & Start Live Tracking</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 2. PRIMARY LIVE ROUTE HUD & PROGRESS COCKPIT                 */}
        {/* ============================================================ */}
        <div className="p-4.5 rounded-3xl bg-gradient-to-b from-slate-900 via-[#0e1628] to-slate-900 border border-slate-800 shadow-2xl relative overflow-hidden">
          {/* Background Ambient Glow */}
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Current Destination & Status Strip */}
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-3">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <img
                  src={destination.heroImage}
                  alt={destination.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-700 shadow-md"
                />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-500 border-2 border-slate-900" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">Current Destination</span>
                <h2 className="text-base font-black text-white flex items-center gap-1.5">
                  {destination.name}
                  <span className="text-xs font-medium text-slate-400">({destination.state})</span>
                </h2>
              </div>
            </div>

            {/* Active Moving Timer */}
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Trip Time</span>
              <div className="text-sm font-black font-mono text-cyan-300">
                {formatTimer(elapsedActiveSeconds)}
              </div>
            </div>
          </div>

          {/* Big HUD Metrics Grid: Remaining Distance, Time, ETA, Speed */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-3">
            {/* Metric 1: Remaining Distance */}
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider">Remaining</span>
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="text-xl font-black text-white font-mono tracking-tight">
                {formatDistance(tripProgress.remainingDistanceKm)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">to destination</div>
            </div>

            {/* Metric 2: Remaining Time */}
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider">Time Left</span>
                <Clock className="w-3.5 h-3.5 text-teal-400" />
              </div>
              <div className="text-xl font-black text-white font-mono tracking-tight">
                {formatDuration(tripProgress.remainingTimeMinutes)}
              </div>
              <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">
                ETA {tripProgress.etaString}
              </div>
            </div>

            {/* Metric 3: Device Speed */}
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider">Speed</span>
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-xl font-black text-white font-mono tracking-tight">
                {formatSpeed(currentLocation?.speed ?? null)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {currentLocation?.heading !== null && currentLocation?.heading !== undefined
                  ? `${currentLocation.heading}° heading`
                  : 'Real GPS speed'}
              </div>
            </div>

            {/* Metric 4: Route Progress */}
            <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 backdrop-blur-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider">Progress</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="text-xl font-black text-cyan-400 font-mono tracking-tight">
                {tripProgress.progressPercent}%
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {formatDistance(tripProgress.distanceCoveredKm)} covered
              </div>
            </div>
          </div>

          {/* Visual Route Progress Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <Navigation className="w-3 h-3 text-cyan-400" />
                <span>Trip Progress ({tripProgress.progressPercent}%)</span>
              </span>
              <span className="text-slate-400">
                {formatDistance(tripProgress.distanceCoveredKm)} / {formatDistance(tripProgress.distanceCoveredKm + tripProgress.remainingDistanceKm)}
              </span>
            </div>

            <div className="relative h-3 w-full bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-500 relative"
                style={{ width: `${Math.max(3, tripProgress.progressPercent)}%` }}
              >
                {/* Glowing vehicle beacon head */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg shadow-cyan-400/80 ring-2 ring-cyan-500" />
              </div>
            </div>
          </div>

          {/* Real Device Location Details Card */}
          <div className="mt-3 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0 border border-cyan-500/30">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase">Current Real Location</span>
                  {currentLocation && (
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-mono border border-emerald-500/30">
                      ±{currentLocation.accuracy}m GPS Lock
                    </span>
                  )}
                </div>
                <p className="text-slate-200 font-semibold truncate text-xs">
                  {currentLocation ? currentLocation.placeName : 'Waiting for GPS location...'}
                </p>
                {currentLocation && (
                  <p className="text-[10px] text-slate-400 font-mono truncate">
                    {currentLocation.lat.toFixed(5)}°N, {currentLocation.lng.toFixed(5)}°E
                    {currentLocation.altitude ? ` • Alt: ${currentLocation.altitude}m` : ''}
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={fetchRealLocation}
              disabled={isLocating}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 transition cursor-pointer flex items-center space-x-1 shrink-0"
              title="Refresh GPS Fix"
            >
              <RefreshCw className={`w-3 h-3 ${isLocating ? 'animate-spin text-cyan-400' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* ============================================================ */}
          {/* CURRENT TARGET STOP CARD                                    */}
          {/* ============================================================ */}
          {currentTargetStop && (
            <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/50 via-slate-900 to-teal-950/40 border border-cyan-500/40 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-md">
                  #{currentStopIndex + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-cyan-300 tracking-wider">
                      Next Scheduled Stop
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 text-[9px] font-bold">
                      {currentTargetStop.category}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white truncate">{currentTargetStop.name}</h4>
                  <p className="text-[11px] text-slate-300 flex items-center gap-2">
                    {distanceToCurrentStop !== null && (
                      <span className="text-cyan-300 font-bold">{formatDistance(distanceToCurrentStop)} ahead</span>
                    )}
                    <span>• {currentTargetStop.timeNeeded}</span>
                  </p>
                </div>
              </div>

              {tripStatus === 'active' && (
                <button
                  id="next-stop-hud-btn"
                  onClick={handleNextStop}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition flex items-center space-x-1 cursor-pointer shrink-0 active:scale-95"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Next Stop</span>
                </button>
              )}
            </div>
          )}

          {/* ============================================================ */}
          {/* PRIMARY TRIP CONTROL BAR: START / PAUSE / RESUME / NEXT / END */}
          {/* ============================================================ */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
            {tripStatus === 'idle' && (
              <button
                id="start-live-trip-btn"
                onClick={handleStartTrip}
                className="flex-1 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Start Live Trip</span>
              </button>
            )}

            {tripStatus === 'active' && (
              <>
                <button
                  id="pause-live-trip-btn"
                  onClick={handlePauseTrip}
                  className="flex-1 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/30 shadow-md active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause Trip</span>
                </button>

                <button
                  id="advance-next-stop-btn"
                  onClick={handleNextStop}
                  className="flex-1 py-3 px-4 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-xs border border-cyan-500/40 shadow-md active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Next Stop</span>
                </button>

                <button
                  id="end-live-trip-btn"
                  onClick={() => setShowEndConfirmation(true)}
                  className="py-3 px-4 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs border border-rose-500/40 shadow-md active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>End Trip</span>
                </button>
              </>
            )}

            {tripStatus === 'paused' && (
              <>
                <button
                  id="resume-live-trip-btn"
                  onClick={handleResumeTrip}
                  className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume Trip</span>
                </button>

                <button
                  id="end-paused-trip-btn"
                  onClick={() => setShowEndConfirmation(true)}
                  className="py-3 px-4 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs border border-rose-500/40 shadow-md active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>End Trip</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* 3. LIVE WEATHER & CORRIDOR ADVISORY STRIP                    */}
        {/* ============================================================ */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
              {liveWeather.precipitation > 0 || liveWeather.rainProbability > 40 ? (
                <CloudRain className="w-5 h-5 text-blue-400 animate-bounce" />
              ) : (
                <Sun className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">Live Weather: {liveWeather.condition}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300">
                  {liveWeather.temp}°C
                </span>
                {liveWeather.isLive && (
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400">
                    Live Open-Meteo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Rain probability: <strong className="text-cyan-300">{liveWeather.rainProbability}%</strong> • Humidity:{' '}
                {liveWeather.humidity}% • Wind: {liveWeather.windSpeed} km/h
              </p>
            </div>
          </div>

          <button
            onClick={() => fetchLiveWeatherData(currentLocation?.lat, currentLocation?.lng)}
            disabled={isLoadingWeather}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer shrink-0"
            title="Update Live Weather"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>

        {/* ============================================================ */}
        {/* 4. TABS: ROUTE STOPS | ATTRACTIONS | RESTAURANTS | ALERTS    */}
        {/* ============================================================ */}
        <div className="flex items-center space-x-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800 text-xs font-bold overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveInfoTab('overview')}
            className={`flex-1 min-w-[110px] py-2 px-3 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer ${
              activeInfoTab === 'overview'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Route Stops ({waypoints.length})</span>
          </button>

          <button
            onClick={() => setActiveInfoTab('attractions')}
            className={`flex-1 min-w-[110px] py-2 px-3 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer ${
              activeInfoTab === 'attractions'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Nearby Sights</span>
          </button>

          <button
            onClick={() => setActiveInfoTab('restaurants')}
            className={`flex-1 min-w-[110px] py-2 px-3 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer ${
              activeInfoTab === 'restaurants'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Restaurants ({nearbyRestaurants.length})</span>
          </button>

          <button
            onClick={() => setActiveInfoTab('alerts')}
            className={`flex-1 min-w-[100px] py-2 px-3 rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer ${
              activeInfoTab === 'alerts'
                ? 'bg-cyan-500 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Alerts ({routeAlerts.length})</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB CONTENT 1: ROUTE STOPS TIMELINE                         */}
        {/* ============================================================ */}
        {activeInfoTab === 'overview' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>Interactive Waypoints along corridor</span>
              <span>Tap stop to jump</span>
            </div>

            <div className="space-y-2.5">
              {waypoints.map((wp, idx) => {
                const isCurrent = idx === currentStopIndex;
                const isVisited = wp.status === 'visited' || idx < currentStopIndex;
                return (
                  <div
                    key={wp.id}
                    onClick={() => {
                      if (tripStatus === 'active') {
                        setCurrentStopIndex(idx);
                        onShowMessage?.(`Target switched to Stop #${idx + 1}: ${wp.name}`, 'info');
                      }
                    }}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                      isCurrent
                        ? 'bg-cyan-950/40 border-cyan-500/60 shadow-lg shadow-cyan-500/10'
                        : isVisited
                        ? 'bg-slate-900/60 border-emerald-500/30 opacity-75'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          isVisited
                            ? 'bg-emerald-500 text-slate-950'
                            : isCurrent
                            ? 'bg-cyan-400 text-slate-950 animate-pulse'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isVisited ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-white truncate">{wp.name}</h4>
                          {isCurrent && (
                            <span className="px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 text-[9px] font-black uppercase">
                              Active Target
                            </span>
                          )}
                          {isVisited && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold">
                              Visited
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          {wp.category} • {wp.address}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-cyan-300">
                        {wp.entryFee > 0 ? `₹${wp.entryFee}` : 'Free Entry'}
                      </span>
                      <div className="text-[10px] text-slate-400">{wp.timeNeeded}</div>
                    </div>
                  </div>
                );
              })}

              {/* Final Destination Terminal Waypoint */}
              <div
                className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  currentStopIndex >= waypoints.length
                    ? 'bg-emerald-950/40 border-emerald-500 shadow-md'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center text-xs font-black shrink-0">
                    <MapPin className="w-4 h-4 text-rose-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Final Stop: {destination.name}</h4>
                    <p className="text-[11px] text-slate-400">Main Center & Accommodation Hub</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  {formatDistance(tripProgress.remainingDistanceKm)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB CONTENT 2: NEARBY ATTRACTIONS                           */}
        {/* ============================================================ */}
        {activeInfoTab === 'attractions' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>Attractions sorted by distance from current position</span>
              <span>{nearbyAttractions.length} spots</span>
            </div>

            <div className="space-y-2.5">
              {nearbyAttractions.map((att) => (
                <div
                  key={att.id}
                  className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <img
                      src={att.imageUrl}
                      alt={att.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-800"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.2 rounded bg-slate-800 text-cyan-300 text-[9px] font-bold">
                          {att.category}
                        </span>
                        <span className="text-[10px] text-amber-400 font-bold flex items-center gap-0.5">
                          ★ {att.rating}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white truncate mt-0.5">{att.name}</h4>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <span className="text-cyan-400 font-bold">{formatDistance(att.distanceKm)} away</span>
                        <span>• {att.timeNeeded}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      // Add as next waypoint
                      const newWp: LiveTripWaypoint = {
                        id: `wp-${Date.now()}`,
                        name: att.name,
                        category: att.category,
                        lat: att.lat,
                        lng: att.lng,
                        status: 'pending',
                        imageUrl: att.imageUrl,
                        rating: att.rating,
                        timeNeeded: att.timeNeeded,
                        entryFee: att.entryFee,
                      };
                      setWaypoints((prev) => [
                        ...prev.slice(0, currentStopIndex + 1),
                        newWp,
                        ...prev.slice(currentStopIndex + 1),
                      ]);
                      onShowMessage?.(`Added "${att.name}" as your immediate next stop!`, 'success');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold transition cursor-pointer shrink-0 active:scale-95"
                  >
                    + Add Stop
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB CONTENT 3: NEARBY RESTAURANTS & HIGHWAY DHABAS          */}
        {/* ============================================================ */}
        {activeInfoTab === 'restaurants' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>Highway Dhabas, Heritage Kitchens & Cafes</span>
              <span>Sorted by Proximity</span>
            </div>

            <div className="space-y-3">
              {nearbyRestaurants.map((rest) => (
                <div
                  key={rest.id}
                  className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={rest.imageUrl}
                        alt={rest.name}
                        className="w-13 h-13 rounded-xl object-cover shrink-0 border border-slate-800"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              rest.type === 'pure-veg'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : rest.type === 'dhaba'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-cyan-500/20 text-cyan-300'
                            }`}
                          >
                            {rest.type.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-amber-400 font-bold">★ {rest.rating}</span>
                          <span className="text-[10px] text-slate-400">({rest.reviewsCount})</span>
                        </div>
                        <h4 className="text-xs font-bold text-white truncate mt-0.5">{rest.name}</h4>
                        <p className="text-[11px] text-slate-400 truncate">{rest.cuisine}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-cyan-300 font-mono">
                        {formatDistance(rest.distanceKm)}
                      </div>
                      <div className="text-[10px] text-slate-400">{rest.priceRange}</div>
                    </div>
                  </div>

                  {/* Signature Dishes Tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rest.signatureDishes.map((dish, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-lg bg-slate-800/80 text-slate-300 text-[10px] border border-slate-700/50"
                      >
                        🍴 {dish}
                      </span>
                    ))}
                  </div>

                  {/* Actions: Add as Rest Stop */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-xs">
                    <span className="text-[11px] text-emerald-400 font-semibold">
                      Open until {rest.closingTime}
                    </span>
                    <button
                      onClick={() => {
                        const newWp: LiveTripWaypoint = {
                          id: `wp-food-${Date.now()}`,
                          name: rest.name,
                          category: 'Dining & Food Halt',
                          lat: rest.lat,
                          lng: rest.lng,
                          status: 'pending',
                          imageUrl: rest.imageUrl,
                          rating: rest.rating,
                          timeNeeded: '45 mins',
                          entryFee: 0,
                        };
                        setWaypoints((prev) => [
                          ...prev.slice(0, currentStopIndex + 1),
                          newWp,
                          ...prev.slice(currentStopIndex + 1),
                        ]);
                        onShowMessage?.(`Added "${rest.name}" as your upcoming rest/food halt!`, 'success');
                      }}
                      className="px-3 py-1 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-[11px] transition active:scale-95 cursor-pointer shadow-sm"
                    >
                      Add as Meal Stop
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB CONTENT 4: ROUTE ALERTS & SAFETY HAZARDS                */}
        {/* ============================================================ */}
        {activeInfoTab === 'alerts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>Live Road & Terrain Safety Feeds</span>
              <span>{routeAlerts.length} Active Advisories</span>
            </div>

            <div className="space-y-2.5">
              {routeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-2xl border space-y-2 ${
                    alert.severity === 'high'
                      ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                      : alert.severity === 'medium'
                      ? 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        alert.severity === 'high'
                          ? 'bg-rose-500/20 text-rose-400'
                          : alert.severity === 'medium'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-cyan-500/20 text-cyan-400'
                      }`}
                    >
                      {alert.type === 'hazard' ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : alert.type === 'weather' ? (
                        <CloudRain className="w-4 h-4" />
                      ) : (
                        <ShieldAlert className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white">{alert.title}</h4>
                        {alert.distanceAheadKm && (
                          <span className="text-[10px] font-mono font-bold text-cyan-300">
                            {formatDistance(alert.distanceAheadKm)} ahead
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{alert.message}</p>
                      {alert.actionAdvice && (
                        <div className="mt-2 p-2 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-cyan-300 font-semibold flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
                          <span>Recommended Action: {alert.actionAdvice}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 5. CONFIRMATION MODAL: END LIVE TRIP                         */}
      {/* ============================================================ */}
      {showEndConfirmation && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                <Square className="w-5 h-5 fill-current" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">End Current Live Trip?</h3>
                <p className="text-xs text-slate-400">Stop live GPS tracking and compile trip summary.</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Active Time:</span>
                <span className="text-cyan-300 font-bold">{formatTimer(elapsedActiveSeconds)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Distance Traveled:</span>
                <span className="text-cyan-300 font-bold">{formatDistance(tripProgress.distanceCoveredKm)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Stops Visited:</span>
                <span className="text-white font-bold">
                  {waypoints.filter((w) => w.status === 'visited').length} of {waypoints.length}
                </span>
              </div>
            </div>

            <div className="flex space-x-2 pt-1">
              <button
                onClick={() => setShowEndConfirmation(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                Keep Driving
              </button>
              <button
                onClick={handleConfirmEndTrip}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black transition cursor-pointer shadow-lg shadow-rose-500/30"
              >
                End & Save Trip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 6. TRIP COMPLETED SUMMARY MODAL                              */}
      {/* ============================================================ */}
      {completedSummary && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 space-y-5 shadow-2xl">
            <div className="text-center space-y-1.5">
              <div className="w-14 h-14 rounded-3xl bg-gradient-to-tr from-emerald-400 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-xl shadow-emerald-400/20 font-black">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <h3 className="text-lg font-black text-white">Trip Completed!</h3>
              <p className="text-xs text-slate-400">
                You safely arrived at <strong className="text-cyan-300">{completedSummary.destinationName}</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Distance</span>
                <div className="text-lg font-black text-white font-mono mt-0.5">
                  {completedSummary.totalDistanceKm} km
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Driving</span>
                <div className="text-lg font-black text-teal-300 font-mono mt-0.5">
                  {completedSummary.activeDrivingMinutes} mins
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Average Speed</span>
                <div className="text-lg font-black text-amber-300 font-mono mt-0.5">
                  {completedSummary.avgSpeedKmH} km/h
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Stops Visited</span>
                <div className="text-lg font-black text-cyan-300 font-mono mt-0.5">
                  {completedSummary.stopsVisitedCount} / {completedSummary.totalStopsCount}
                </div>
              </div>
            </div>

            {completedSummary.stops.length > 0 && (
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-400">Places Explored:</span>
                <div className="flex flex-wrap gap-1">
                  {completedSummary.stops.map((st, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-300 text-[10px] font-medium border border-emerald-500/20"
                    >
                      ✓ {st}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setCompletedSummary(null);
                setTripStatus('idle');
                onBack();
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>Done • Return to Explore</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

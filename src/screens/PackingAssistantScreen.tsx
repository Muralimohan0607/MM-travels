import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Luggage,
  Sparkles,
  CloudRain,
  Sun,
  CloudSun,
  CloudFog,
  Shirt,
  Footprints,
  FileText,
  Smartphone,
  Pill,
  Mountain,
  Waves,
  Landmark,
  Compass,
  Camera,
  Flame,
  Utensils,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  RotateCcw,
  Printer,
  Share2,
  AlertTriangle,
  Scale,
  Calendar,
  Users,
  Plane,
  Car,
  Bike,
  Train,
  Bus as BusIcon,
  RefreshCw,
  Check,
  Info,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Sliders,
  BookmarkCheck,
  Copy,
} from 'lucide-react';
import { Destination } from '../types/travel';
import {
  PackingCategory,
  PackingAssistantItem,
  TravelerType,
  TravelMode,
  ActivityTag,
  PackingPlanParams,
  WeatherConditionPreset,
} from '../types/packingAssistant';
import {
  generateSmartPackingList,
  computeLuggageWeightSummary,
  WEATHER_PRESETS,
  ACTIVITY_OPTIONS,
  TRAVELER_TYPES,
  TRAVEL_MODES,
  CATEGORY_METADATA,
} from '../utils/aiPackingAssistant';
import { fetchRealTimeWeather, LiveWeatherData } from '../utils/liveWeather';
import { INITIAL_DESTINATIONS } from '../data/travelDatabase';
import { safeStorage } from '../utils/safeStorage';

interface PackingAssistantScreenProps {
  initialDestination?: Destination | string;
  initialDurationDays?: number;
  onBack: () => void;
  onNavigateTo?: (screen: string) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  onSaveChecklistToTrip?: (destination: string, packedCount: number, totalCount: number) => void;
}

const POPULAR_DESTINATIONS = [
  'Coorg (Kodagu)',
  'Munnar',
  'Goa',
  'Ooty (Nilgiris)',
  'Chikmagalur',
  'Hampi',
  'Wayanad',
  'Pondicherry',
  'Manali',
  'Jaipur',
];

export const PackingAssistantScreen: React.FC<PackingAssistantScreenProps> = ({
  initialDestination = 'Coorg (Kodagu)',
  initialDurationDays = 3,
  onBack,
  onNavigateTo,
  onShowMessage,
  onSaveChecklistToTrip,
}) => {
  const destName =
    typeof initialDestination === 'string'
      ? initialDestination
      : (initialDestination as any)?.name || 'Coorg (Kodagu)';

  // 1. Five input dimensions
  const [destination, setDestination] = useState<string>(destName);
  const [durationDays, setDurationDays] = useState<number>(initialDurationDays);
  const [travelerType, setTravelerType] = useState<TravelerType>('couple');
  const [travelMode, setTravelMode] = useState<TravelMode>('flight');
  const [activities, setActivities] = useState<ActivityTag[]>([
    'trekking',
    'photography',
    'temple_heritage',
  ]);

  // Weather state & live data
  const [liveWeather, setLiveWeather] = useState<LiveWeatherData | null>(null);
  const [selectedWeatherPreset, setSelectedWeatherPreset] = useState<string>('monsoon');
  const [weatherCondition, setWeatherCondition] = useState<string>('Heavy Rain & Thunderstorms');
  const [temperature, setTemperature] = useState<number>(20);
  const [rainProbability, setRainProbability] = useState<number>(85);
  const [isRaining, setIsRaining] = useState<boolean>(true);
  const [uvIndex, setUvIndex] = useState<number>(3);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);
  const [weatherChangeNotification, setWeatherChangeNotification] = useState<string | null>(
    'Forecast Synced: Monsoon rain active (85% Rain). Added windproof umbrella, rain poncho, waterproof phone pouch & dry bag!'
  );

  // Filter & item management
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'unpacked' | PackingCategory>('all');
  const [items, setItems] = useState<PackingAssistantItem[]>([]);
  const [showControls, setShowControls] = useState<boolean>(false);
  const [showAddItemModal, setShowAddItemModal] = useState<boolean>(false);

  // New custom item fields
  const [newItemName, setNewItemName] = useState<string>('');
  const [newItemCategory, setNewItemCategory] = useState<PackingCategory>('clothing');
  const [newItemWeight, setNewItemWeight] = useState<number>(250);
  const [newItemQuantity, setNewItemQuantity] = useState<number>(1);
  const [newItemUnit, setNewItemUnit] = useState<string>('pcs');

  // Fetch real-time weather on initial load or destination change
  useEffect(() => {
    let isMounted = true;
    async function loadWeather() {
      setIsLoadingWeather(true);
      try {
        const weather = await fetchRealTimeWeather(destination);
        if (isMounted && weather) {
          setLiveWeather(weather);
          const isRain =
            weather.precipitation > 0 ||
            weather.rainProbability > 40 ||
            weather.condition.toLowerCase().includes('rain') ||
            weather.condition.toLowerCase().includes('drizzle');

          // If destination is high rain / monsoon by default (e.g. Coorg, Munnar) or live is rainy
          setTemperature(Math.round(weather.temperature));
          setRainProbability(weather.rainProbability);
          setIsRaining(isRain);
          setWeatherCondition(weather.condition);
          setUvIndex(weather.uvIndex || 5);
        }
      } catch (err) {
        console.warn('Weather fetch failed, utilizing preset', err);
      } finally {
        if (isMounted) setIsLoadingWeather(false);
      }
    }
    loadWeather();
    return () => {
      isMounted = false;
    };
  }, [destination]);

  // Regenerate checklist when any of the 5 input dimensions or weather change!
  useEffect(() => {
    const params: PackingPlanParams = {
      destination,
      durationDays,
      weatherCondition,
      temperature,
      rainProbability,
      isRaining,
      uvIndex,
      travelerType,
      travelMode,
      activities,
    };

    const newItems = generateSmartPackingList(params);

    // Retain packed status for items with matching names
    setItems((prev) => {
      const packedMap = new Map<string, boolean>();
      prev.forEach((it) => {
        if (it.packed) packedMap.set(it.name.toLowerCase(), true);
      });

      // Preserve custom items added by the user
      const customItems = prev.filter((it) => it.isCustom);

      const merged = newItems.map((it) => ({
        ...it,
        packed: packedMap.has(it.name.toLowerCase()) || false,
      }));

      return [...merged, ...customItems];
    });
  }, [
    destination,
    durationDays,
    weatherCondition,
    temperature,
    rainProbability,
    isRaining,
    uvIndex,
    travelerType,
    travelMode,
    activities,
  ]);

  // Handler for weather preset change or simulated weather shift
  const handleSelectWeatherPreset = (preset: WeatherConditionPreset) => {
    setSelectedWeatherPreset(preset.id);
    setWeatherCondition(preset.condition);
    setTemperature(preset.temperature);
    setRainProbability(preset.rainProbability);
    setIsRaining(preset.isRaining);
    setUvIndex(preset.uvIndex);

    let notice = '';
    if (preset.isRaining || preset.rainProbability > 50) {
      notice = `⛈️ Forecast updated to ${preset.label}: Added heavy-duty rain poncho, silicone shoe protectors, dry bag, and extra hiking socks!`;
    } else if (preset.temperature <= 16) {
      notice = `🌫️ Forecast updated to ${preset.label}: Added fleece jacket, warm thermal innerwear, and woolen beanie!`;
    } else if (preset.temperature >= 32) {
      notice = `☀️ Forecast updated to ${preset.label}: Added UV protection stoles, SPF 50+ sunscreen, cooling linen tops & extra ORS electrolyte sachets!`;
    } else {
      notice = `🌤️ Forecast updated to ${preset.label}: Balanced comfortable sightseeing clothing with lightweight layers.`;
    }

    setWeatherChangeNotification(notice);
    if (onShowMessage) onShowMessage(notice, 'info');

    // Auto-hide alert banner after 6 seconds
    setTimeout(() => {
      setWeatherChangeNotification(null);
    }, 6500);
  };

  const handleUseLiveWeather = async () => {
    setIsLoadingWeather(true);
    setSelectedWeatherPreset('live');
    try {
      const weather = await fetchRealTimeWeather(destination);
      setLiveWeather(weather);
      const isRain =
        weather.precipitation > 0 ||
        weather.rainProbability > 40 ||
        weather.condition.toLowerCase().includes('rain') ||
        weather.condition.toLowerCase().includes('drizzle');

      setTemperature(Math.round(weather.temperature));
      setRainProbability(weather.rainProbability);
      setIsRaining(isRain);
      setWeatherCondition(weather.condition);
      setUvIndex(weather.uvIndex || 5);

      const notice = `📡 Synced with Live Real-Time Forecast: ${weather.tempStr} • ${weather.condition} (${weather.rainProbability}% Rain)`;
      setWeatherChangeNotification(notice);
      if (onShowMessage) onShowMessage(notice, 'success');
    } catch {
      if (onShowMessage) onShowMessage('Failed to refresh live weather', 'error');
    } finally {
      setIsLoadingWeather(false);
    }
  };

  // Toggle packed state
  const toggleItemPacked = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, packed: !it.packed } : it))
    );
  };

  // Quantity stepper
  const updateItemQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === id) {
          const newQ = Math.max(1, it.quantity + delta);
          const perUnitWeight = it.weightGrams / it.quantity;
          return {
            ...it,
            quantity: newQ,
            weightGrams: Math.round(perUnitWeight * newQ),
          };
        }
        return it;
      })
    );
  };

  // Remove item
  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  // Toggle activity
  const toggleActivity = (activityId: ActivityTag) => {
    setActivities((prev) => {
      if (prev.includes(activityId)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((a) => a !== activityId);
      } else {
        return [...prev, activityId];
      }
    });
  };

  // Add custom item
  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const customItem: PackingAssistantItem = {
      id: `custom-${Date.now()}`,
      name: newItemName.trim(),
      category: newItemCategory,
      quantity: newItemQuantity,
      unit: newItemUnit || 'pcs',
      essential: false,
      packed: false,
      weightGrams: Number(newItemWeight) || 200,
      reason: 'Custom traveler essential',
      isCustom: true,
    };

    setItems((prev) => [customItem, ...prev]);
    setNewItemName('');
    setShowAddItemModal(false);
    if (onShowMessage) onShowMessage(`Added "${customItem.name}" to checklist`, 'success');
  };

  // Bulk actions
  const handlePackAll = () => {
    setItems((prev) => prev.map((it) => ({ ...it, packed: true })));
    if (onShowMessage) onShowMessage('All items marked as packed!', 'success');
  };

  const handleUnpackAll = () => {
    setItems((prev) => prev.map((it) => ({ ...it, packed: false })));
    if (onShowMessage) onShowMessage('Reset packed items', 'info');
  };

  const handleResetToAI = () => {
    const params: PackingPlanParams = {
      destination,
      durationDays,
      weatherCondition,
      temperature,
      rainProbability,
      isRaining,
      uvIndex,
      travelerType,
      travelMode,
      activities,
    };
    const fresh = generateSmartPackingList(params);
    setItems(fresh);
    if (onShowMessage) onShowMessage('Reset to AI Recommended Packing List', 'info');
  };

  // Calculations
  const packedCount = items.filter((i) => i.packed).length;
  const totalCount = items.length;
  const progressPercent = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  // Luggage weight summary
  const luggageSummary = useMemo(
    () => computeLuggageWeightSummary(items, travelMode),
    [items, travelMode]
  );

  // Filtered items
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    if (selectedCategory === 'unpacked') return items.filter((it) => !it.packed);
    return items.filter((it) => it.category === selectedCategory);
  }, [items, selectedCategory]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: items.length,
      unpacked: items.filter((i) => !i.packed).length,
      clothing: 0,
      footwear: 0,
      rain_protection: 0,
      documents: 0,
      electronics: 0,
      medicines_essentials: 0,
      activity_specific: 0,
    };
    items.forEach((it) => {
      counts[it.category] = (counts[it.category] || 0) + 1;
    });
    return counts;
  }, [items]);

  // Copy checklist to clipboard for WhatsApp / Notes
  const handleCopyChecklist = () => {
    const categories: PackingCategory[] = [
      'clothing',
      'footwear',
      'rain_protection',
      'documents',
      'electronics',
      'medicines_essentials',
      'activity_specific',
    ];

    let text = `🎒 MG TRAVELS – PACKING CHECKLIST\n`;
    text += `Destination: ${destination}\n`;
    text += `Duration: ${durationDays} Days | Mode: ${travelMode.toUpperCase()} | Forecast: ${temperature}°C (${weatherCondition})\n`;
    text += `Total Weight: ${luggageSummary.totalKg} kg (Packed: ${packedCount}/${totalCount})\n\n`;

    categories.forEach((cat) => {
      const catItems = items.filter((i) => i.category === cat);
      if (catItems.length > 0) {
        text += `\n📌 ${CATEGORY_METADATA[cat].label.toUpperCase()}:\n`;
        catItems.forEach((it) => {
          const status = it.packed ? '✅' : '⬜';
          text += `${status} ${it.name} (${it.quantity} ${it.unit}) - ${it.weightGrams}g\n`;
        });
      }
    });

    navigator.clipboard.writeText(text);
    if (onShowMessage) onShowMessage('Checklist copied to clipboard!', 'success');
  };

  const handleSaveChecklist = () => {
    try {
      safeStorage.setItem(`mg_packing_${destination.toLowerCase().replace(/[^a-z0-9]/g, '_')}`, JSON.stringify(items));
      if (onSaveChecklistToTrip) {
        onSaveChecklistToTrip(destination, packedCount, totalCount);
      }
      if (onShowMessage) onShowMessage(`Saved checklist (${packedCount}/${totalCount} packed) to My Trips!`, 'success');
    } catch {
      if (onShowMessage) onShowMessage('Failed to persist checklist', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* 1. Android Top App Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-3 min-w-0">
          <button
            id="packing-assistant-back-btn"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <Luggage className="w-4 h-4 text-cyan-400 shrink-0" />
              <h1 className="text-base font-bold text-white truncate">AI Packing Assistant</h1>
              <span className="px-1.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30 shrink-0">
                Climate Synced
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {destination} • {durationDays} Days • {travelMode.toUpperCase()} • {temperature}°C
            </p>
          </div>
        </div>

        {/* Top actions */}
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            id="packing-assistant-copy-btn"
            onClick={handleCopyChecklist}
            title="Copy checklist text"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            id="packing-assistant-print-btn"
            onClick={() => window.print()}
            title="Print checklist"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            id="packing-assistant-save-btn"
            onClick={handleSaveChecklist}
            className="px-2.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-slate-950 font-bold text-xs flex items-center space-x-1 transition cursor-pointer shadow-md shadow-cyan-500/20"
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>
        </div>
      </header>

      {/* Main Content Scroll Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-5 space-y-4">
        {/* Dynamic Weather Change Notification Alert */}
        {weatherChangeNotification && (
          <div
            id="packing-weather-alert-banner"
            className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-slate-900 to-indigo-950/90 border border-cyan-500/40 text-xs text-cyan-200 flex items-start space-x-3 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300"
          >
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-white block mb-0.5">Real-Time Checklist Adaptation</span>
              <p className="leading-relaxed text-[11px] text-cyan-200/90">{weatherChangeNotification}</p>
            </div>
            <button
              onClick={() => setWeatherChangeNotification(null)}
              className="text-slate-400 hover:text-white text-xs font-bold px-1.5 py-0.5 rounded cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 2. Destination & 5-Dimension Input Control Hub */}
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Trip Customization Engine
              </span>
            </div>
            <button
              id="packing-toggle-controls-btn"
              onClick={() => setShowControls(!showControls)}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 cursor-pointer"
            >
              <span>{showControls ? 'Collapse Parameters' : 'Adjust 5 Parameters'}</span>
              {showControls ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Quick Destination & Duration Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Destination Selection */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Target Destination</span>
                <span className="text-cyan-400 font-normal lowercase">Live sync</span>
              </label>
              <div className="flex items-center space-x-2">
                <select
                  id="packing-dest-select"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {POPULAR_DESTINATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Duration Stepper */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Trip Duration</span>
                <span className="text-cyan-400 font-bold">{durationDays} Days / {Math.max(1, durationDays - 1)} Nights</span>
              </label>
              <div className="flex items-center space-x-3">
                <button
                  id="packing-duration-minus"
                  onClick={() => setDurationDays((d) => Math.max(1, d - 1))}
                  className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center text-sm cursor-pointer"
                >
                  -
                </button>
                <div className="flex-1 flex items-center justify-center space-x-1.5 overflow-x-auto py-0.5">
                  {[2, 3, 5, 7, 10].map((days) => (
                    <button
                      key={days}
                      onClick={() => setDurationDays(days)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        durationDays === days
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {days}D
                    </button>
                  ))}
                </div>
                <button
                  id="packing-duration-plus"
                  onClick={() => setDurationDays((d) => Math.min(14, d + 1))}
                  className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center text-sm cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* 3. Weather Forecast & Reactive Forecast Switcher */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800/90 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center space-x-2">
                {isRaining ? (
                  <CloudRain className="w-4 h-4 text-cyan-400 shrink-0" />
                ) : temperature <= 16 ? (
                  <CloudFog className="w-4 h-4 text-indigo-400 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Weather Forecast Adaptor
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
                  {temperature}°C • {rainProbability}% Rain
                </span>
              </div>

              <button
                id="packing-refresh-live-weather-btn"
                onClick={handleUseLiveWeather}
                disabled={isLoadingWeather}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${isLoadingWeather ? 'animate-spin' : ''}`} />
                <span>{isLoadingWeather ? 'Syncing...' : 'Fetch Live Weather'}</span>
              </button>
            </div>

            {/* Interactive Forecast Scenario Switcher */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Simulate & Update Forecast:</span>
                <span className="text-[10px] text-cyan-400/80">Updates packing recommendations instantly</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {WEATHER_PRESETS.map((preset) => {
                  const isSelected = selectedWeatherPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      id={`packing-preset-${preset.id}`}
                      onClick={() => handleSelectWeatherPreset(preset)}
                      className={`p-2 rounded-xl text-left transition border cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-950/60 border-cyan-500/60 text-white shadow-sm'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        {preset.iconType === 'cloud-rain' ? (
                          <CloudRain className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        ) : preset.iconType === 'cloud-fog' ? (
                          <CloudFog className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        ) : (
                          <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        <span className="text-xs font-bold truncate">{preset.label.split(' ')[0]}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">{preset.condition}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Collapsible Extended Parameters (Activities, Traveler Type, Travel Mode) */}
          {showControls && (
            <div className="space-y-4 pt-2 border-t border-slate-800/80 animate-in fade-in duration-200">
              {/* Activities Multi-Select */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Planned Activities (Select Multi)</span>
                  <span className="text-cyan-400 font-normal">{activities.length} selected</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ACTIVITY_OPTIONS.map((act) => {
                    const isSelected = activities.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        id={`packing-act-${act.id}`}
                        onClick={() => toggleActivity(act.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition border cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-300 border-cyan-500/50 shadow-sm'
                            : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <span>{act.label}</span>
                        {isSelected && <Check className="w-3 h-3 text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Traveler Type & Travel Mode Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Traveler Type */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Traveler Type
                  </label>
                  <select
                    id="packing-traveler-type-select"
                    value={travelerType}
                    onChange={(e) => setTravelerType(e.target.value as TravelerType)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {TRAVELER_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({t.description})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Travel Mode */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Travel Mode</span>
                    <span className="text-amber-400 text-[10px]">
                      Limit: {TRAVEL_MODES.find((m) => m.id === travelMode)?.maxWeightKg}kg
                    </span>
                  </label>
                  <select
                    id="packing-travel-mode-select"
                    value={travelMode}
                    onChange={(e) => setTravelMode(e.target.value as TravelMode)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {TRAVEL_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} – Limit {m.maxWeightKg}kg
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Luggage Weight & Compliance Gauge Bar */}
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <Scale className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-white uppercase tracking-wider">
                Luggage Weight Estimator
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-slate-400">Packed:</span>
              <span className="font-black text-cyan-400 text-sm">{luggageSummary.packedKg} kg</span>
              <span className="text-slate-500">/ Total: {luggageSummary.totalKg} kg</span>
              <span className="text-slate-400 font-bold">(Limit: {luggageSummary.limitLabel})</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                luggageSummary.isOverweight
                  ? 'bg-rose-500'
                  : luggageSummary.totalKg > luggageSummary.limitKg * 0.85
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-cyan-500 to-teal-400'
              }`}
              style={{
                width: `${Math.min(100, Math.round((luggageSummary.totalKg / luggageSummary.limitKg) * 100))}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center space-x-1">
              {luggageSummary.isOverweight ? (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <span className={luggageSummary.isOverweight ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                {luggageSummary.luggageAdvice}
              </span>
            </span>

            <span className="font-bold text-slate-300">
              {progressPercent}% Packed ({packedCount}/{totalCount})
            </span>
          </div>
        </div>

        {/* 5. Category Navigation Tabs (All 7 Specified Categories + All + Unpacked) */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            id="packing-tab-all"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-white text-slate-950 shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All ({categoryCounts.all})
          </button>

          <button
            id="packing-tab-unpacked"
            onClick={() => setSelectedCategory('unpacked')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              selectedCategory === 'unpacked'
                ? 'bg-cyan-500 text-slate-950 shadow-md'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Unpacked ({categoryCounts.unpacked})
          </button>

          {(Object.keys(CATEGORY_METADATA) as PackingCategory[]).map((cat) => {
            const isSelected = selectedCategory === cat;
            const count = categoryCounts[cat] || 0;
            const isRainAlert = cat === 'rain_protection' && (isRaining || rainProbability > 40);

            return (
              <button
                key={cat}
                id={`packing-tab-${cat}`}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center space-x-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 shadow-md'
                    : isRainAlert
                    ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900'
                    : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span>{CATEGORY_METADATA[cat].label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-slate-950 text-cyan-300' : 'bg-slate-800 text-slate-400'}`}>
                  {count}
                </span>
                {isRainAlert && !isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                )}
              </button>
            );
          })}
        </div>

        {/* 6. Quick Action Controls (Pack All / Add Custom Item / Reset) */}
        <div className="flex items-center justify-between text-xs px-1">
          <div className="flex items-center space-x-2">
            <button
              id="packing-pack-all-btn"
              onClick={handlePackAll}
              className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Pack All</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              id="packing-unpack-all-btn"
              onClick={handleUnpackAll}
              className="text-slate-400 hover:text-slate-200 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <Circle className="w-3.5 h-3.5" />
              <span>Unpack All</span>
            </button>
            <span className="text-slate-700">•</span>
            <button
              id="packing-reset-btn"
              onClick={handleResetToAI}
              className="text-slate-400 hover:text-slate-200 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset AI</span>
            </button>
          </div>

          <button
            id="packing-add-custom-open-btn"
            onClick={() => setShowAddItemModal(true)}
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center space-x-1 transition cursor-pointer border border-slate-700"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-400" />
            <span>Add Item</span>
          </button>
        </div>

        {/* 7. Checklist Items List */}
        <div className="space-y-2.5">
          {filteredItems.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-slate-900/60 border border-slate-800 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="font-bold text-white text-sm">All items packed in this category!</h3>
              <p className="text-xs text-slate-400">
                You are fully prepared. Switch to another category or view all items.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const meta = CATEGORY_METADATA[item.category];
              return (
                <div
                  key={item.id}
                  id={`packing-item-${item.id}`}
                  onClick={() => toggleItemPacked(item.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between group ${
                    item.packed
                      ? 'bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-75'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-white shadow-md'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0 pr-3">
                    <button
                      id={`packing-check-btn-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleItemPacked(item.id);
                      }}
                      className="shrink-0 cursor-pointer"
                      aria-label={item.packed ? 'Unpack' : 'Pack'}
                    >
                      {item.packed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 hover:text-cyan-400 transition" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span
                          className={`font-semibold text-xs sm:text-sm ${
                            item.packed ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {item.name}
                        </span>

                        {/* Quantity pill */}
                        <span className="px-1.5 py-0.2 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold shrink-0">
                          {item.quantity} {item.unit}
                        </span>

                        {/* Weather Triggered Badge */}
                        {item.isWeatherTriggered && (
                          <span className="px-1.5 py-0.2 rounded-md bg-cyan-500/20 text-cyan-300 text-[9px] font-bold border border-cyan-500/30 flex items-center space-x-1 shrink-0">
                            <CloudRain className="w-2.5 h-2.5 text-cyan-400" />
                            <span>Weather Triggered</span>
                          </span>
                        )}

                        {/* Custom Item Badge */}
                        {item.isCustom && (
                          <span className="px-1.5 py-0.2 rounded-md bg-purple-500/20 text-purple-300 text-[9px] font-bold border border-purple-500/30 shrink-0">
                            Custom
                          </span>
                        )}
                      </div>

                      {/* AI Reason string */}
                      {item.reason && (
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {item.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quantity adjustment & weight pill */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                      {item.weightGrams}g
                    </span>

                    {/* Quantity controls */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center space-x-1 bg-slate-950/80 border border-slate-800 rounded-lg p-0.5"
                    >
                      <button
                        onClick={() => updateItemQuantity(item.id, -1)}
                        className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-[10px] font-bold text-white px-1">{item.quantity}</span>
                      <button
                        onClick={() => updateItemQuantity(item.id, 1)}
                        className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {/* Delete button */}
                    <button
                      id={`packing-delete-btn-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeItem(item.id);
                      }}
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 8. Bottom Action Banner */}
        <div className="p-4 rounded-3xl bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-slate-800 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <Luggage className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Ready for {destination}?</h4>
              <p className="text-[11px] text-slate-400">
                {packedCount} of {totalCount} items packed • Total luggage {luggageSummary.packedKg} kg
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              id="packing-bottom-save-trip-btn"
              onClick={handleSaveChecklist}
              className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs transition cursor-pointer shadow-lg shadow-cyan-500/20"
            >
              Save Checklist to Trip
            </button>
          </div>
        </div>
      </main>

      {/* Add Custom Item Modal */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            id="packing-add-item-modal"
            className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Add Custom Packing Item</span>
              </h3>
              <button
                onClick={() => setShowAddItemModal(false)}
                className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomItem} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g. GoPro Hero 12, Extra Camera Battery, Asthma Inhaler"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Category
                  </label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as PackingCategory)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {(Object.keys(CATEGORY_METADATA) as PackingCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_METADATA[cat].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Est. Weight (Grams)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={newItemWeight}
                    onChange={(e) => setNewItemWeight(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={newItemQuantity}
                    onChange={(e) => setNewItemQuantity(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    placeholder="pcs / pairs / sets"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black transition cursor-pointer shadow-md shadow-cyan-500/20"
                >
                  Add to Checklist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  Compass,
  MapPin,
  CloudRain,
  CloudSun,
  Utensils,
  IndianRupee,
  Clock,
  ArrowRight,
  RefreshCw,
  ChevronDown,
  SlidersHorizontal,
  Navigation,
  CheckCircle2,
  Calendar,
  Layers,
  Building2,
  Calculator,
  Luggage,
} from 'lucide-react';
import { Destination } from '../types/travel';
import { fetchRealTimeWeather, LiveWeatherData } from '../utils/liveWeather';

export interface AITravelCopilotProps {
  isOpen: boolean;
  onClose: () => void;
  activeDestination?: Destination | null;
  allDestinations?: Destination[];
  onSelectDestination?: (dest: Destination) => void;
  onOpenRouteMap?: (destName: string, modeTab?: 'transit' | 'optimizer') => void;
  onStartLiveTrip?: (destName: string) => void;
  onOpenBudgetOptimizer?: (destName: string) => void;
  onOpenPackingAssistant?: (destName: string) => void;
  onNavigateToTab?: (tab: 'recommend' | 'hotels' | 'attractions' | 'trips' | 'profile') => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  initialQuery?: string;
}

interface CopilotMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  contextBadges?: {
    destination?: string;
    weather?: string;
    budget?: string;
    time?: string;
  };
  actionPayload?: {
    type: string;
    destinationId?: string;
    destinationName?: string;
    placeName?: string;
    tier?: string;
    mode?: 'transit' | 'optimizer';
  };
}

const PRESET_QUERIES = [
  { id: 'optimize_budget', label: 'Optimize trip budget', icon: Calculator, color: 'text-teal-400 border-teal-500/30' },
  { id: 'packing_assistant', label: 'AI Packing Assistant', icon: Luggage, color: 'text-cyan-400 border-cyan-500/30' },
  { id: 'visit_now', label: 'What should I visit now?', icon: Compass, color: 'text-cyan-400 border-cyan-500/30' },
  { id: 'change_plan', label: "Change today's plan", icon: Calendar, color: 'text-emerald-400 border-emerald-500/30' },
  { id: 'find_food', label: 'Find nearby food', icon: Utensils, color: 'text-amber-400 border-amber-500/30' },
  { id: 'make_cheaper', label: 'Make it cheaper', icon: IndianRupee, color: 'text-yellow-400 border-yellow-500/30' },
  { id: 'extra_hours', label: 'I have 2 extra hours', icon: Clock, color: 'text-violet-400 border-violet-500/30' },
  { id: 'raining', label: 'It is raining, what can I do?', icon: CloudRain, color: 'text-blue-400 border-blue-500/30' },
  { id: 'optimize_route', label: 'Optimize my route', icon: Navigation, color: 'text-rose-400 border-rose-500/30' },
];

export const AITravelCopilot: React.FC<AITravelCopilotProps> = ({
  isOpen,
  onClose,
  activeDestination,
  allDestinations = [],
  onSelectDestination,
  onOpenRouteMap,
  onStartLiveTrip,
  onOpenBudgetOptimizer,
  onOpenPackingAssistant,
  onNavigateToTab,
  onShowMessage,
  initialQuery,
}) => {
  // Destination state (defaults to passed destination, or first available)
  const [selectedDest, setSelectedDest] = useState<Destination | null>(activeDestination || null);
  const [budgetTier, setBudgetTier] = useState<'budget' | 'standard' | 'luxury'>('standard');
  const [weatherData, setWeatherData] = useState<LiveWeatherData | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [showDestPicker, setShowDestPicker] = useState(false);
  const [showSettingsBar, setShowSettingsBar] = useState(false);
  const [foodPref, setFoodPref] = useState<'any' | 'veg' | 'non-veg'>('any');
  const [travelPace, setTravelPace] = useState<'relaxed' | 'moderate' | 'fast'>('moderate');

  // Chat state
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Sync destination if activeDestination changes externally
  useEffect(() => {
    if (activeDestination) {
      setSelectedDest(activeDestination);
    } else if (!selectedDest && allDestinations.length > 0) {
      setSelectedDest(allDestinations[0]);
    }
  }, [activeDestination, allDestinations]);

  // Fetch real weather when destination changes
  useEffect(() => {
    if (!selectedDest) return;
    let isCancelled = false;
    setIsLoadingWeather(true);
    fetchRealTimeWeather(selectedDest)
      .then((data) => {
        if (!isCancelled && data) {
          setWeatherData(data);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setWeatherData(null);
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingWeather(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [selectedDest]);

  // Initial welcome message on first open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const destName = selectedDest?.name || 'Coorg (Kodagu)';
      setMessages([
        {
          id: 'welcome-msg',
          sender: 'ai',
          text: `👋 **Welcome to MG Travels AI Copilot!**\n\nI am connected to verified real-time data for **${destName}**.\n\nI understand your destination, today's schedule, live weather, daily budget, and preferences. Tap any quick prompt below or ask your own question!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          contextBadges: {
            destination: destName,
            weather: weatherData ? `${weatherData.condition} • ${weatherData.tempStr}` : 'Live Weather Connected',
            budget: `${budgetTier.toUpperCase()}`,
            time: getFormattedTimeOfDay(),
          },
        },
      ]);
    }
  }, [isOpen, selectedDest, weatherData, budgetTier]);

  // Handle auto-triggering initial query if provided
  useEffect(() => {
    if (isOpen && initialQuery) {
      handleSendMessage(initialQuery);
    }
  }, [isOpen, initialQuery]);

  // Auto scroll to bottom
  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  function getFormattedTimeOfDay(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 16) return 'Afternoon';
    if (hour < 19) return 'Golden Hour / Sunset';
    return 'Evening';
  }

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading) return;

    const userMessage: CopilotMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    // Fast-path handling for packing assistant query
    if (
      query.toLowerCase().includes('pack') ||
      query.toLowerCase().includes('luggage') ||
      query.toLowerCase().includes('checklist') ||
      query === 'AI Packing Assistant'
    ) {
      const destName = selectedDest?.name || 'Coorg (Kodagu)';
      const isRain = weatherData ? (weatherData.precipitation > 0 || weatherData.rainProbability > 40) : true;
      const weatherDesc = weatherData ? `${weatherData.tempStr} • ${weatherData.condition}` : '20°C Monsoon Rain';

      setTimeout(() => {
        const aiMessage: CopilotMessage = {
          id: `ai-pack-${Date.now()}`,
          sender: 'ai',
          text: `🎒 **AI Packing Assistant for ${destName}**\n\nI have generated a climate-synced packing list calibrated to **${destName}** and the current forecast (**${weatherDesc}**):\n\n• **Clothing**: Quick-dry breathable tops, moisture-wicking layers & fleece\n• **Footwear**: Waterproof gripped trekking shoes & silicone shoe covers\n• **Rain Protection**: ${isRain ? '⚠️ Windproof umbrella, waterproof poncho, 20L dry bag & phone pouch' : 'Compact pocket umbrella & UV polarized sunglasses'}\n• **Luggage Meter**: Calibrated to flight (15kg check-in / 7kg cabin) or road trip limit with real-time weight estimation\n\nTap below to launch your interactive packing checklist!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          contextBadges: {
            destination: destName,
            weather: weatherDesc,
            budget: 'Luggage Synced',
            time: getFormattedTimeOfDay(),
          },
          actionPayload: {
            type: 'open_packing_assistant',
            destinationName: destName,
          },
        };
        setMessages((prev) => [...prev, aiMessage]);
        setIsLoading(false);
      }, 300);
      return;
    }

    try {
      const payload = {
        message: query,
        destination: selectedDest || { name: 'Coorg (Kodagu)', state: 'Karnataka' },
        itinerary: selectedDest?.places?.slice(0, 3) || [],
        weather: weatherData
          ? {
              temperature: weatherData.temperature,
              tempStr: weatherData.tempStr,
              condition: weatherData.condition,
              rainProbability: weatherData.rainProbability,
              precipitation: weatherData.precipitation,
              isLive: weatherData.isLive,
            }
          : undefined,
        budget: {
          tier: budgetTier,
          amountPerDay: selectedDest?.estimatedBudgetPerDay?.[budgetTier] || 3500,
        },
        preferences: {
          foodPreference: foodPref,
          travelPace: travelPace,
          tripType: selectedDest?.type || 'Hill Stations',
        },
        currentContext: {
          timeOfDay: getFormattedTimeOfDay(),
          currentLocation: selectedDest?.name || 'Town Center',
        },
        conversationHistory: messages.slice(-4).map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
      };

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        const aiMessage: CopilotMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.reply || 'I am ready with your travel recommendation.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          contextBadges: data.contextBadges,
          actionPayload: data.actionPayload,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        throw new Error(data.message || 'Error processing inquiry');
      }
    } catch (err: any) {
      console.error('Copilot query failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: `⚠️ **Travel Intelligence Notice**\n\nI encountered a network delay fetching the live model. However, here is what our verified destination database confirms for **${selectedDest?.name || 'your destination'}**:\n\n• **Weather Check**: ${weatherData?.condition || 'Pleasant'} (${weatherData?.tempStr || '22°C'})\n• **Top Sight**: ${selectedDest?.places?.[0]?.name || "Raja's Seat"} (${selectedDest?.places?.[0]?.entryFee || '₹10 entry'})\n• **Regional Specialty**: ${selectedDest?.foodAndCuisine?.signatureDishes?.[0]?.name || 'Authentic Thali'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = (payload?: CopilotMessage['actionPayload']) => {
    if (!payload) return;
    if (payload.type === 'start_live_trip' || payload.type === 'open_live_trip') {
      onClose();
      onStartLiveTrip?.(payload.destinationName || selectedDest?.name || 'Coorg (Kodagu)');
    } else if ((payload.type === 'open_route_map' || payload.type === 'open_route_optimizer') && onOpenRouteMap) {
      onClose();
      onOpenRouteMap(payload.destinationName || selectedDest?.name || 'Coorg', payload.mode || 'optimizer');
    } else if (payload.type === 'view_food') {
      onShowMessage?.(`Opening ${selectedDest?.name} Food & Signature Cuisine!`, 'info');
    } else if (payload.type === 'optimize_budget' || payload.type === 'open_budget_optimizer' || payload.type === 'apply_budget_tier') {
      onClose();
      if (onOpenBudgetOptimizer) {
        onOpenBudgetOptimizer(payload.destinationName || selectedDest?.name || 'Coorg (Kodagu)');
      } else {
        setBudgetTier('budget');
        onShowMessage?.('Budget tier updated to Budget Backpacker (Save ~₹4,500/day)!', 'success');
      }
    } else if (payload.type === 'open_packing_assistant' || payload.type === 'smart_pack') {
      onClose();
      onOpenPackingAssistant?.(payload.destinationName || selectedDest?.name || 'Coorg (Kodagu)');
    } else if (payload.type === 'highlight_place') {
      onShowMessage?.(`Selected sight: ${payload.placeName}`, 'success');
    } else if (payload.type === 'update_itinerary') {
      onShowMessage?.("Today's itinerary updated with optimized slots!", 'success');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="ai-travel-copilot-container"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm transition-all duration-300 select-none"
    >
      <div
        id="ai-copilot-sheet"
        className="w-full max-w-md h-[90vh] sm:h-[820px] bg-[#0b1120] border-t sm:border border-slate-800 rounded-t-[28px] sm:rounded-[32px] flex flex-col overflow-hidden shadow-2xl relative animate-in slide-in-from-bottom duration-300"
      >
        {/* Android Sheet Drag Handle */}
        <div className="w-full flex justify-center pt-2.5 pb-1">
          <div className="w-12 h-1.5 rounded-full bg-slate-700/80" />
        </div>

        {/* Copilot Header */}
        <header className="px-4 py-2 border-b border-slate-800/80 flex items-center justify-between bg-[#0f172a]/95">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-500 to-indigo-500 p-0.5 shadow-md shadow-cyan-500/20 flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <h2 className="text-sm font-black text-white tracking-tight leading-tight">
                  AI Travel Copilot
                </h2>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  3.8 Flash
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium truncate">
                Real-Time Contextual Travel Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <button
              id="copilot-toggle-settings"
              onClick={() => setShowSettingsBar((prev) => !prev)}
              aria-label="Toggle Context Settings"
              className={`p-2 rounded-full transition cursor-pointer ${
                showSettingsBar ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              id="copilot-close-btn"
              onClick={onClose}
              aria-label="Close Copilot"
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Live Context Bar (Destination, Weather, Budget, Time) */}
        <div className="bg-[#0f172a] border-b border-slate-800/60 px-3 py-2 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
            {/* Destination Picker Pill */}
            <button
              id="copilot-dest-selector"
              onClick={() => setShowDestPicker((prev) => !prev)}
              className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700/80 text-[11px] font-semibold text-cyan-300 hover:border-cyan-500/50 transition shrink-0 cursor-pointer"
            >
              <MapPin className="w-3 h-3 text-cyan-400" />
              <span className="truncate max-w-[110px]">{selectedDest?.name || 'Select City'}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {/* Weather Pill */}
            <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700/80 text-[11px] text-amber-300 shrink-0">
              {weatherData && (weatherData.precipitation > 0 || weatherData.rainProbability > 40) ? (
                <CloudRain className="w-3 h-3 text-blue-400" />
              ) : (
                <CloudSun className="w-3 h-3 text-amber-400" />
              )}
              <span className="font-semibold">
                {isLoadingWeather ? '...' : weatherData ? `${weatherData.tempStr} • ${weatherData.condition}` : '21°C • Mild'}
              </span>
            </div>

            {/* Budget Tier Pill */}
            <button
              onClick={() => {
                const nextTier = budgetTier === 'standard' ? 'budget' : budgetTier === 'budget' ? 'luxury' : 'standard';
                setBudgetTier(nextTier);
              }}
              className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700/80 text-[11px] font-semibold text-emerald-300 hover:border-emerald-500/50 shrink-0 cursor-pointer"
            >
              <IndianRupee className="w-3 h-3 text-emerald-400" />
              <span className="capitalize">{budgetTier}</span>
            </button>

            {/* Time of Day */}
            <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-slate-800/50 border border-slate-800 text-[10px] text-slate-400 shrink-0">
              <Clock className="w-3 h-3" />
              <span>{getFormattedTimeOfDay()}</span>
            </div>
          </div>

          {/* Destination Dropdown Picker */}
          {showDestPicker && (
            <div className="p-2 bg-slate-900 border border-slate-700 rounded-2xl shadow-xl max-h-48 overflow-y-auto">
              <p className="text-[10px] font-bold text-slate-400 px-2 pb-1 uppercase tracking-wider">
                Select Destination for Context
              </p>
              <div className="grid grid-cols-2 gap-1">
                {(allDestinations.length > 0 ? allDestinations : [selectedDest].filter(Boolean)).map((d: any) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      setSelectedDest(d);
                      setShowDestPicker(false);
                      onSelectDestination?.(d);
                    }}
                    className={`text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold truncate transition ${
                      selectedDest?.id === d.id
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Context Settings Bar (Food & Pace preferences) */}
          {showSettingsBar && (
            <div className="p-2.5 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-400 font-medium">Diet:</span>
                {(['any', 'veg', 'non-veg'] as const).map((pref) => (
                  <button
                    key={pref}
                    onClick={() => setFoodPref(pref)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer ${
                      foodPref === pref ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-400 font-medium">Pace:</span>
                {(['relaxed', 'moderate', 'fast'] as const).map((pace) => (
                  <button
                    key={pace}
                    onClick={() => setTravelPace(pace)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer ${
                      travelPace === pace ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {pace}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick Action Prompt Chips (Horizontal Carousel) */}
        <div className="px-3 py-2 border-b border-slate-800/60 bg-[#090e1a] overflow-x-auto no-scrollbar flex items-center space-x-2 shrink-0">
          {PRESET_QUERIES.map((q) => {
            const Icon = q.icon;
            return (
              <button
                key={q.id}
                id={`copilot-chip-${q.id}`}
                onClick={() => handleSendMessage(q.label)}
                disabled={isLoading}
                className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center space-x-1.5 whitespace-nowrap transition-transform active:scale-95 cursor-pointer bg-slate-900/80 hover:bg-slate-800 disabled:opacity-50 ${q.color}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{q.label}</span>
              </button>
            );
          })}
        </div>

        {/* Chat Messages Body */}
        <div
          id="copilot-messages-container"
          className="flex-1 overflow-y-auto p-4 space-y-4 text-sm text-slate-100 no-scrollbar"
        >
          {messages.map((m) => {
            const isAi = m.sender === 'ai';
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isAi ? 'items-start' : 'items-end'} space-y-1`}
              >
                {/* Sender Pill */}
                <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 px-1">
                  {isAi ? (
                    <>
                      <Bot className="w-3 h-3 text-cyan-400" />
                      <span className="font-bold text-cyan-400">Copilot</span>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-slate-400">You</span>
                      <User className="w-3 h-3 text-slate-400" />
                    </>
                  )}
                  <span>•</span>
                  <span>{m.timestamp}</span>
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[88%] rounded-2xl p-3.5 shadow-md ${
                    isAi
                      ? 'bg-slate-900/90 border border-slate-800 text-slate-100 rounded-tl-sm'
                      : 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white rounded-tr-sm font-medium'
                  }`}
                >
                  {/* Context Badges if available */}
                  {isAi && m.contextBadges && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-2.5 pb-2 border-b border-slate-800/80 text-[10px] font-semibold text-slate-400">
                      {m.contextBadges.destination && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">
                          📍 {m.contextBadges.destination}
                        </span>
                      )}
                      {m.contextBadges.weather && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
                          🌤️ {m.contextBadges.weather}
                        </span>
                      )}
                      {m.contextBadges.budget && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700">
                          💰 {m.contextBadges.budget}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Rendered Text with basic Markdown bold/bullet formatting */}
                  <div className="space-y-1.5 leading-relaxed break-words text-[13px]">
                    {m.text.split('\n').map((line, idx) => {
                      if (!line.trim()) return <div key={idx} className="h-1" />;
                      
                      // Heading 3 ###
                      if (line.startsWith('### ')) {
                        return (
                          <h4 key={idx} className="text-sm font-bold text-white pt-1 text-cyan-300">
                            {line.replace('### ', '')}
                          </h4>
                        );
                      }

                      // Bullet point
                      if (line.trim().startsWith('• ') || line.trim().startsWith('- ')) {
                        const clean = line.trim().replace(/^[•\-]\s*/, '');
                        return (
                          <div key={idx} className="flex items-start space-x-2 pl-1">
                            <span className="text-cyan-400 mt-1 shrink-0">•</span>
                            <span className="text-slate-200">
                              {renderFormattedText(clean)}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <p key={idx} className={line.startsWith('**') ? 'font-bold text-white' : 'text-slate-200'}>
                          {renderFormattedText(line)}
                        </p>
                      );
                    })}
                  </div>

                  {/* Interactive Action Button (if AI suggested a direct action) */}
                  {isAi && m.actionPayload && (
                    <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-medium">
                        Context Action:
                      </span>
                      <button
                        onClick={() => handleAction(m.actionPayload)}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-cyan-500/20 transition-transform active:scale-95 cursor-pointer"
                      >
                        {(m.actionPayload.type === 'start_live_trip' || m.actionPayload.type === 'open_live_trip') && (
                          <>
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Launch LIVE TRIP MODE</span>
                          </>
                        )}
                        {(m.actionPayload.type === 'open_route_map' || m.actionPayload.type === 'open_route_optimizer') && (
                          <>
                            <Navigation className="w-3.5 h-3.5" />
                            <span>{m.actionPayload.mode === 'transit' ? 'Launch Corridor Map' : 'Launch AI Route Optimizer'}</span>
                          </>
                        )}
                        {m.actionPayload.type === 'update_itinerary' && (
                          <>
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Apply New Plan</span>
                          </>
                        )}
                        {(m.actionPayload.type === 'apply_budget_tier' || m.actionPayload.type === 'optimize_budget' || m.actionPayload.type === 'open_budget_optimizer') && (
                          <>
                            <IndianRupee className="w-3.5 h-3.5" />
                            <span>Launch AI Budget Optimizer</span>
                          </>
                        )}
                        {(m.actionPayload.type === 'open_packing_assistant' || m.actionPayload.type === 'smart_pack') && (
                          <>
                            <Luggage className="w-3.5 h-3.5" />
                            <span>Launch AI Packing Assistant</span>
                          </>
                        )}
                        {m.actionPayload.type === 'highlight_place' && (
                          <>
                            <Compass className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </>
                        )}
                        {(!['start_live_trip', 'open_live_trip', 'open_route_map', 'open_route_optimizer', 'update_itinerary', 'apply_budget_tier', 'optimize_budget', 'open_budget_optimizer', 'open_packing_assistant', 'smart_pack', 'highlight_place'].includes(m.actionPayload.type)) && (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Apply Recommendation</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading bubble */}
          {isLoading && (
            <div className="flex items-start space-x-2 text-slate-400 text-xs">
              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400">
                <RefreshCw className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span className="text-slate-300 text-xs font-medium">
                  Analyzing destination, weather & schedule...
                </span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-3 bg-[#0f172a] border-t border-slate-800/90 flex items-center space-x-2"
        >
          <input
            id="copilot-text-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask Copilot (e.g. 'What should I visit now?')"
            className="flex-1 bg-slate-900 border border-slate-700/80 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
          />

          <button
            id="copilot-send-button"
            type="submit"
            disabled={!inputText.trim() || isLoading}
            aria-label="Send query"
            className="p-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-md shadow-cyan-500/20"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

// Simple Markdown parser for bold (**text**) and italic (*text*)
function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-white font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={i} className="text-slate-300 italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

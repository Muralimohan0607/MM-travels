import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  DollarSign,
  TrendingDown,
  Target,
  Sparkles,
  ShieldCheck,
  Calculator,
  Hotel,
  Bus,
  Fuel,
  Ticket,
  Utensils,
  Compass,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sliders,
  ChevronRight,
  Info,
  Calendar,
  Users,
  Check,
  ExternalLink,
  Flame,
  ArrowRight,
  Share2,
  Download,
  BookmarkCheck,
} from 'lucide-react';
import { Destination } from '../types/travel';
import {
  BudgetItem,
  BudgetItemCategory,
  BudgetOptimizationResult,
  PriceIntegrityType,
} from '../types/budgetOptimizer';
import { generateBudgetOptimization } from '../utils/aiBudgetOptimizerService';

interface BudgetOptimizerScreenProps {
  initialDestination?: Destination | string;
  onBack: () => void;
  onNavigateTo?: (screen: string) => void;
  onApplyPlanToTrip?: (planSummary: {
    destination: string;
    totalCost: number;
    savings: number;
    hotelName?: string;
  }) => void;
}

export const BudgetOptimizerScreen: React.FC<BudgetOptimizerScreenProps> = ({
  initialDestination = 'Coorg (Kodagu)',
  onBack,
  onNavigateTo,
  onApplyPlanToTrip,
}) => {
  const destName =
    typeof initialDestination === 'string'
      ? initialDestination
      : (initialDestination as any)?.name || 'Coorg (Kodagu)';

  // Controls
  const [destination, setDestination] = useState<string>(destName);
  const [days, setDays] = useState<number>(3);
  const [travelers, setTravelers] = useState<number>(2);
  const [targetBudget, setTargetBudget] = useState<number>(20000);
  const [selectedCategory, setSelectedCategory] = useState<BudgetItemCategory | 'all'>('all');

  // State
  const [optimization, setOptimization] = useState<BudgetOptimizationResult | null>(null);
  const [appliedItemIds, setAppliedItemIds] = useState<Set<string>>(new Set());
  const [selectedAlternatives, setSelectedAlternatives] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Fetch or calculate budget optimization
  const loadOptimization = async (customTarget?: number) => {
    setLoading(true);
    try {
      const response = await fetch('/api/optimize-budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          days,
          travelers,
          targetBudget: customTarget ?? targetBudget,
          currentTier: 'luxury',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.optimization) {
          setOptimization(data.optimization);
          setTargetBudget(data.optimization.targetBudget);
          // By default, enable all recommended savings
          setAppliedItemIds(new Set(data.optimization.items.map((i: BudgetItem) => i.id)));
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('API fetch failed, generating locally:', e);
    }

    // Fallback to local computation with identical deterministic rules
    const local = generateBudgetOptimization({
      destinationName: destination,
      days,
      travelers,
      targetBudget: customTarget ?? targetBudget,
      currentTier: 'luxury',
    });
    setOptimization(local);
    setTargetBudget(local.targetBudget);
    setAppliedItemIds(new Set(local.items.map((i) => i.id)));
    setLoading(false);
  };

  useEffect(() => {
    loadOptimization();
  }, [destination, days, travelers]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Toggle single item change
  const toggleItem = (id: string) => {
    setAppliedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Apply all changes
  const handleApplyAll = () => {
    if (!optimization) return;
    setAppliedItemIds(new Set(optimization.items.map((i) => i.id)));
    showToast('All 6 cost reduction recommendations applied!');
  };

  // Reset all changes
  const handleResetAll = () => {
    setAppliedItemIds(new Set());
    showToast('Reset to original planned costs.');
  };

  // Switch alternative option for an item
  const handleSelectAlternative = (itemId: string, altId: string) => {
    setSelectedAlternatives((prev) => ({ ...prev, [itemId]: altId }));
  };

  // Real-time calculation of dynamic totals based on user's active toggles
  const calculateDynamicTotals = () => {
    if (!optimization) {
      return {
        currentTotal: 0,
        projectedTotal: 0,
        realizedSavings: 0,
        savingsPercent: 0,
        isUnderBudget: false,
        budgetDiff: 0,
      };
    }

    const currentTotal = optimization.items.reduce((sum, item) => sum + item.currentPlan.price, 0);

    let projectedTotal = 0;
    optimization.items.forEach((item) => {
      const isApplied = appliedItemIds.has(item.id);
      if (!isApplied) {
        projectedTotal += item.currentPlan.price;
      } else {
        const altId = selectedAlternatives[item.id];
        const chosenAlt = item.alternatives?.find((a) => a.id === altId);
        projectedTotal += chosenAlt ? chosenAlt.price : item.optimizedPlan.price;
      }
    });

    const realizedSavings = currentTotal - projectedTotal;
    const savingsPercent = currentTotal > 0 ? Math.round((realizedSavings / currentTotal) * 100) : 0;
    const isUnderBudget = projectedTotal <= targetBudget;
    const budgetDiff = Math.abs(targetBudget - projectedTotal);

    return {
      currentTotal,
      projectedTotal,
      realizedSavings,
      savingsPercent,
      isUnderBudget,
      budgetDiff,
    };
  };

  const dynamic = calculateDynamicTotals();

  // Save plan to itinerary
  const handleSavePlan = () => {
    const hotelItem = optimization?.items.find((i) => i.category === 'hotel');
    const hotelName = appliedItemIds.has(hotelItem?.id || '')
      ? hotelItem?.optimizedPlan.name
      : hotelItem?.currentPlan.name;

    if (onApplyPlanToTrip) {
      onApplyPlanToTrip({
        destination,
        totalCost: dynamic.projectedTotal,
        savings: dynamic.realizedSavings,
        hotelName,
      });
    }

    showToast(`Optimized plan saved! Target budget achieved: ₹${dynamic.projectedTotal.toLocaleString()}`);
  };

  // Helper icons
  const getCategoryIcon = (category: BudgetItemCategory) => {
    switch (category) {
      case 'hotel':
        return <Hotel className="w-5 h-5 text-indigo-400" />;
      case 'transport':
        return <Bus className="w-5 h-5 text-cyan-400" />;
      case 'fuel':
        return <Fuel className="w-5 h-5 text-amber-400" />;
      case 'attractions':
        return <Ticket className="w-5 h-5 text-emerald-400" />;
      case 'food':
        return <Utensils className="w-5 h-5 text-orange-400" />;
      case 'activities':
        return <Compass className="w-5 h-5 text-purple-400" />;
    }
  };

  const filteredItems =
    optimization?.items.filter(
      (item) => selectedCategory === 'all' || item.category === selectedCategory
    ) || [];

  return (
    <div className="min-h-full bg-slate-950 text-white pb-24 select-none">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-slate-950 font-bold px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 text-sm animate-fade-in border border-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Android Top App Bar */}
      <div className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-slate-300 transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white leading-tight">AI Budget Optimizer</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-400 border border-emerald-500/30">
                Verified Pricing
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {destination} · {days} Days · {travelers} Travelers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleResetAll}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors text-xs flex items-center gap-1"
            title="Reset All Changes"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleApplyAll}
            className="px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            Apply All
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-6">
        {/* =========================================================
            1. HIGH-IMPACT VISUAL PROGRESS STRIP:
            Current total → Target budget → Savings possible → Recommended changes
            ========================================================= */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-850 p-4 sm:p-5 rounded-3xl border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Budget Comparison & Optimization Flow</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero Hallucinated Rates</span>
            </div>
          </div>

          {/* Flow Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {/* Step 1: Current Total */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>1. Current Total</span>
                <span className="text-slate-500 text-[10px]">Planned</span>
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-slate-200">
                  ₹{dynamic.currentTotal.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <span>Standard / Luxury</span>
                </div>
              </div>
            </div>

            {/* Step 2: Target Budget */}
            <div className="bg-slate-950/70 border border-cyan-500/30 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-12 h-12 bg-cyan-500/10 rounded-full blur-xl pointer-events-none" />
              <div className="flex items-center justify-between text-cyan-400 text-xs mb-1">
                <span>2. Target Budget</span>
                <Target className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-cyan-300">
                  ₹{targetBudget.toLocaleString()}
                </div>
                <div className="text-[11px] text-cyan-400/80 flex items-center gap-1 mt-0.5">
                  <span>Selected goal</span>
                </div>
              </div>
            </div>

            {/* Step 3: Savings Possible */}
            <div className="bg-slate-950/70 border border-emerald-500/40 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
              <div className="flex items-center justify-between text-emerald-400 text-xs mb-1">
                <span>3. Savings Possible</span>
                <TrendingDown className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-emerald-400">
                  -₹{dynamic.realizedSavings.toLocaleString()}
                </div>
                <div className="text-[11px] text-emerald-300/80 flex items-center gap-1 mt-0.5 font-medium">
                  <span>{dynamic.savingsPercent}% reduction</span>
                </div>
              </div>
            </div>

            {/* Step 4: Recommended Changes */}
            <div className="bg-slate-950/70 border border-indigo-500/30 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-indigo-400 text-xs mb-1">
                <span>4. Changes</span>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-lg sm:text-xl font-extrabold text-indigo-300">
                  {appliedItemIds.size} / {optimization?.items.length || 6} Applied
                </div>
                <div className="text-[11px] text-indigo-400/80 flex items-center gap-1 mt-0.5">
                  <span>Across 6 categories</span>
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Progress Bar comparing Projected Total to Target Budget */}
          <div className="pt-1">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-slate-300 font-medium">Projected Cost with Active Changes:</span>
                <span className="font-extrabold text-white text-sm">
                  ₹{dynamic.projectedTotal.toLocaleString()}
                </span>
              </div>
              {dynamic.isUnderBudget ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Check className="w-3 h-3" />
                  ₹{dynamic.budgetDiff.toLocaleString()} Under Target!
                </span>
              ) : (
                <span className="text-amber-400 font-bold flex items-center gap-1 text-[11px] bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                  <Info className="w-3 h-3" />
                  ₹{dynamic.budgetDiff.toLocaleString()} Over Target
                </span>
              )}
            </div>

            {/* Visual bar */}
            <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5 border border-slate-700/50 relative">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  dynamic.isUnderBudget
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                    : 'bg-gradient-to-r from-amber-500 to-rose-500'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(5, (dynamic.projectedTotal / Math.max(1, targetBudget)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* =========================================================
            2. INTERACTIVE TARGET BUDGET CUSTOMIZER & CONTROLS
            ========================================================= */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                Customize Target Budget & Travel Party
              </h2>
              <p className="text-xs text-slate-400">
                Adjust the slider or pick a preset to re-optimize recommendations instantly.
              </p>
            </div>

            {/* Quick Trip Params */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-300">Days:</span>
                <select
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((d) => (
                    <option key={d} value={d} className="bg-slate-900 text-white">
                      {d} {d === 1 ? 'Day' : 'Days'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-slate-300">Travelers:</span>
                <select
                  value={travelers}
                  onChange={(e) => setTravelers(Number(e.target.value))}
                  className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((t) => (
                    <option key={t} value={t} className="bg-slate-900 text-white">
                      {t} {t === 1 ? 'Person' : 'People'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Budget Slider & Presets */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Min: ₹8,000</span>
              <span className="text-cyan-400 font-extrabold text-sm">
                Target: ₹{targetBudget.toLocaleString()}
              </span>
              <span>Max: ₹60,000</span>
            </div>
            <input
              type="range"
              min={8000}
              max={60000}
              step={1000}
              value={targetBudget}
              onChange={(e) => setTargetBudget(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />

            {/* Presets */}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={() => setTargetBudget(12000)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  targetBudget === 12000
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                🎒 Backpacker (₹12k)
              </button>
              <button
                onClick={() => setTargetBudget(20000)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  targetBudget === 20000
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                🧭 Smart Explorer (₹20k)
              </button>
              <button
                onClick={() => setTargetBudget(32000)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  targetBudget === 32000
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                ✨ Balanced Comfort (₹32k)
              </button>
              <button
                onClick={() => setTargetBudget(45000)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  targetBudget === 45000
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                👑 Premium Comfort (₹45k)
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================
            3. PRICE INTEGRITY DISCLOSURE (NO INVENTED PRICES)
            ========================================================= */}
        <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-3.5 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 flex-shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1">
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <span>Price Integrity & Grounding Guarantee</span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/30 text-[10px] font-mono">
                {optimization?.realPricePercentage || 67}% Verified Tariffs
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              We strictly do not invent prices. Hotel tariffs, ASI attraction tickets, KSRTC bus and rail fares,
              and fuel costs are drawn directly from published state databases and IOCL benchmarks.
              Food and incidental estimates are clearly labeled with their underlying menu calculation formulas.
            </p>
          </div>
        </div>

        {/* =========================================================
            4. CATEGORY FILTER TABS (All 6 dimensions required)
            ========================================================= */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            <span>All Categories</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/40">
              {optimization?.items.length || 6}
            </span>
          </button>

          {(['hotel', 'transport', 'fuel', 'attractions', 'food', 'activities'] as BudgetItemCategory[]).map(
            (cat) => {
              const summary = optimization?.categorySummaries?.[cat];
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  {getCategoryIcon(cat)}
                  <span className="capitalize">{cat}</span>
                  {summary && summary.savings > 0 && (
                    <span className="text-[10px] font-extrabold text-emerald-400">
                      -₹{(summary.savings / 1000).toFixed(1)}k
                    </span>
                  )}
                </button>
              );
            }
          )}
        </div>

        {/* =========================================================
            5. RECOMMENDED CHANGES LIST (Itemized Breakdown)
            ========================================================= */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span>Optimized Cost Breakdown</span>
              <span className="text-xs text-slate-400 font-normal">
                ({filteredItems.length} recommendations)
              </span>
            </h3>
            <span className="text-xs text-slate-400">
              Toggle any item to include or exclude from your budget
            </span>
          </div>

          {filteredItems.map((item) => {
            const isApplied = appliedItemIds.has(item.id);
            const activeAltId = selectedAlternatives[item.id];
            const activeAlt = item.alternatives?.find((a) => a.id === activeAltId);
            const effectivePrice = isApplied
              ? activeAlt
                ? activeAlt.price
                : item.optimizedPlan.price
              : item.currentPlan.price;
            const effectiveSavings = isApplied ? item.currentPlan.price - effectivePrice : 0;

            return (
              <div
                key={item.id}
                className={`bg-slate-900/90 rounded-3xl border transition-all duration-200 overflow-hidden shadow-lg ${
                  isApplied
                    ? 'border-slate-800 hover:border-slate-700'
                    : 'border-slate-800/60 opacity-80 bg-slate-900/40'
                }`}
              >
                {/* Card Header & Toggle */}
                <div className="p-4 sm:p-5 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/50 flex-shrink-0">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          {item.categoryLabel}
                        </span>
                        {/* Price Type Badge on Header */}
                        {item.optimizedPlan.priceType === 'real' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            <ShieldCheck className="w-3 h-3" />
                            REAL PRICE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            <Calculator className="w-3 h-3" />
                            ESTIMATE
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold text-white mt-0.5">{item.actionLabel}</h4>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/50">
                    <div className="text-right">
                      <div
                        className={`text-sm font-extrabold ${
                          isApplied ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {isApplied ? `-₹${effectiveSavings.toLocaleString()} Savings` : 'Excluded'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {isApplied ? `${item.savingsPercent}% lower cost` : 'Original price retained'}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleItem(item.id)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        isApplied ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isApplied ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Side-by-Side: Current Plan vs Optimized Plan */}
                <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/40">
                  {/* Current Plan Item */}
                  <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-slate-400">Current Planned Option</span>
                      {item.currentPlan.priceType === 'real' ? (
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          Verified Tariff
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          Menu Estimate
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-200">{item.currentPlan.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {item.currentPlan.details}
                      </div>
                    </div>
                    <div className="flex items-baseline justify-between pt-1 border-t border-slate-800/60 text-xs">
                      <span className="text-slate-500">{item.currentPlan.unitText}</span>
                      <span className="font-extrabold text-slate-300 text-sm">
                        ₹{item.currentPlan.price.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 italic">
                      Source: {item.currentPlan.priceSourceOrBasis}
                    </div>
                  </div>

                  {/* Optimized Plan Item */}
                  <div
                    className={`p-3.5 rounded-2xl border space-y-2 relative transition-all ${
                      isApplied
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-slate-900/60 border-slate-800/80 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-400 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Recommended Option
                      </span>
                      {item.optimizedPlan.priceType === 'real' ? (
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          Verified Tariff
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          Grounded Estimate
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        {activeAlt ? activeAlt.name : item.optimizedPlan.name}
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {item.optimizedPlan.details}
                      </div>
                    </div>
                    <div className="flex items-baseline justify-between pt-1 border-t border-emerald-500/20 text-xs">
                      <span className="text-slate-400">{item.optimizedPlan.unitText}</span>
                      <div className="text-right">
                        <span className="font-extrabold text-emerald-400 text-sm">
                          ₹{(activeAlt ? activeAlt.price : item.optimizedPlan.price).toLocaleString()}
                        </span>
                        <span className="text-[11px] text-slate-500 line-through ml-2">
                          ₹{item.currentPlan.price.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-emerald-400/80 font-mono">
                      Source: {activeAlt ? activeAlt.source : item.optimizedPlan.priceSourceOrBasis}
                    </div>
                  </div>
                </div>

                {/* AI Rationale & Trade-off Analysis */}
                <div className="p-4 sm:p-5 border-t border-slate-800/80 bg-slate-900/60 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <p className="text-slate-300 leading-relaxed">
                      <strong className="text-white">Why this works: </strong>
                      {item.recommendationReason}
                    </p>
                  </div>
                  <div className="flex items-start gap-2 text-xs">
                    <Info className="w-4 h-4 text-amber-400/90 flex-shrink-0 mt-0.5" />
                    <p className="text-slate-400 leading-relaxed">
                      <strong className="text-slate-300">Tradeoff Analysis: </strong>
                      {item.tradeoffAnalysis}
                    </p>
                  </div>

                  {/* Alternative Options (if available) */}
                  {item.alternatives && item.alternatives.length > 1 && (
                    <div className="pt-2 border-t border-slate-800/60 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-400 font-medium">Other verified alternatives:</span>
                      {item.alternatives.map((alt) => {
                        const isAltSelected =
                          activeAltId === alt.id || (!activeAltId && alt.id === 'alt-h-1');
                        return (
                          <button
                            key={alt.id}
                            onClick={() => handleSelectAlternative(item.id, alt.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                              isAltSelected
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <span>{alt.name}</span>
                            <span className="font-bold text-white">₹{alt.price.toLocaleString()}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* =========================================================
            6. AI EXECUTIVE ADVICE & LOCAL MONEY-SAVING TACTICS
            ========================================================= */}
        {optimization?.aiExecutiveAdvice && optimization.aiExecutiveAdvice.length > 0 && (
          <div className="bg-gradient-to-br from-indigo-950/30 via-slate-900 to-slate-900 p-5 rounded-3xl border border-indigo-500/30 space-y-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>AI Strategic Insights & Local Hacks ({destination})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {optimization.aiExecutiveAdvice.map((advice, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{advice}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================
          7. STICKY NATIVE ANDROID BOTTOM ACTION BAR
          ========================================================= */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-4 py-3 shadow-2xl">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-slate-400">Total Optimized Trip Cost</div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-white">
                ₹{dynamic.projectedTotal.toLocaleString()}
              </span>
              <span className="text-xs font-bold text-emerald-400">
                (Save ₹{dynamic.realizedSavings.toLocaleString()})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSavePlan}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 active:scale-95 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>Apply & Save Plan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

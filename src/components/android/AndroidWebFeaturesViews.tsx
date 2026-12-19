import React, { useState, useEffect } from 'react';
import {
  Package,
  Train,
  Bus,
  Car,
  Plane,
  Clock,
  MapPin,
  Calendar,
  Sparkles,
  ShieldAlert,
  Phone,
  Radio,
  CheckCircle2,
  Share2,
  Download,
  Video,
  Camera,
  Music,
  SlidersHorizontal,
  Compass,
  ArrowRight,
  Star,
  DollarSign,
  AlertTriangle,
  Hotel,
  ShieldCheck,
  Check,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  ExternalLink,
  Luggage,
} from 'lucide-react';
import {
  HolidayPackage,
  TransitOption,
  TravelExperience,
  PackingItem,
  EmergencyContact,
  Destination,
} from '../../types/travel';
import {
  PACKAGES_DATABASE,
  TRANSIT_DATABASE,
  EXPERIENCES_DATABASE,
  DEFAULT_PACKING_ITEMS,
  EMERGENCY_CONTACTS_DATABASE,
} from '../../data/travelDatabase';

// =========================================================================
// 1. ANDROID PACKAGES VIEW
// =========================================================================
interface AndroidPackagesViewProps {
  selectedDestination?: Destination | null;
  onBookPackage?: (pkg: HolidayPackage) => void;
  onSelectDestination?: (destId: string) => void;
}

export const AndroidPackagesView: React.FC<AndroidPackagesViewProps> = ({
  selectedDestination,
  onBookPackage,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<string>('All');
  const [bookedPackageId, setBookedPackageId] = useState<string | null>(null);

  const themes = ['All', 'Weekend Getaway', 'Honeymoon', 'Adventure Trek', 'Spiritual & Heritage'];

  const filteredPackages = PACKAGES_DATABASE.filter((pkg) => {
    if (selectedTheme !== 'All' && pkg.theme !== selectedTheme) return false;
    if (selectedDestination) {
      const match =
        pkg.destinationId.toLowerCase() === selectedDestination.id.toLowerCase() ||
        pkg.destinationName.toLowerCase().includes(selectedDestination.name.toLowerCase());
      // If none match specific, still show all packages
      return match || true;
    }
    return true;
  });

  const handleBook = (pkg: HolidayPackage) => {
    if (onBookPackage) {
      onBookPackage(pkg);
    } else {
      setBookedPackageId(pkg.id);
      setTimeout(() => setBookedPackageId(null), 3000);
    }
  };

  return (
    <div className="p-3 space-y-3">
      {/* Header Solid Glass Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/70 via-slate-900/80 to-cyan-950/70 backdrop-blur-xl border border-cyan-500/30">
        <div className="flex items-center gap-1.5 text-cyan-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
          <Package className="w-3.5 h-3.5" />
          <span>All-Inclusive Holiday Packages</span>
        </div>
        <h3 className="text-sm font-bold text-white">Curated Travel Packages</h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          Resort stays, private cab transfers, priority VIP sightseeing tickets & daily meals.
        </p>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mt-2.5 no-scrollbar">
          {themes.map((theme) => (
            <button
              key={theme}
              onClick={() => setSelectedTheme(theme)}
              className={`px-2.5 py-1 rounded-full text-[9px] font-bold shrink-0 transition-all cursor-pointer ${
                selectedTheme === theme
                  ? 'bg-cyan-500 text-slate-950 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>

      {bookedPackageId && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>Package booked! Confirmation voucher added to profile.</span>
        </div>
      )}

      {/* Package Cards List */}
      <div className="space-y-3">
        {filteredPackages.map((pkg) => (
          <div
            key={pkg.id}
            className="rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 overflow-hidden hover:border-cyan-500/40 transition-all shadow-sm"
          >
            <div className="relative h-28 w-full">
              <img src={pkg.heroImage} alt={pkg.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              <div className="absolute top-2 left-2 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/80 text-slate-950 text-[9px] font-extrabold backdrop-blur-md">
                  {pkg.badge || 'Featured'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-950/70 text-slate-200 border border-slate-700 text-[8px] font-semibold">
                  {pkg.theme}
                </span>
              </div>
              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">{pkg.title}</h4>
                  <p className="text-[9px] text-cyan-300">{pkg.destinationName} • {pkg.state}</p>
                </div>
                <div className="flex items-center gap-1 text-[9px] text-amber-400 font-bold bg-slate-950/80 px-1.5 py-0.5 rounded-md border border-slate-800">
                  <Star className="w-2.5 h-2.5 fill-amber-400" />
                  <span>{pkg.rating}</span>
                </div>
              </div>
            </div>

            <div className="p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" />
                  <span>{pkg.durationDays}D / {pkg.durationNights}N</span>
                </div>
                <div className="flex items-center gap-1">
                  <Hotel className="w-3 h-3 text-emerald-400" />
                  <span>{pkg.hotelStarRating}★ Resort Stay</span>
                </div>
                <div className="flex items-center gap-1">
                  <Car className="w-3 h-3 text-amber-400" />
                  <span>Private Cab</span>
                </div>
              </div>

              {/* Inclusions summary */}
              <div className="space-y-1">
                {(pkg.inclusions || []).slice(0, 3).map((inc, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[9px] text-slate-300">
                    <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{inc}</span>
                  </div>
                ))}
              </div>

              {/* Price & Book Button */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[8px] text-slate-400 block uppercase">Price Per Person</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-sm font-extrabold text-cyan-300">₹{pkg.pricePerPerson.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-500 line-through">₹{pkg.originalPricePerPerson.toLocaleString()}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleBook(pkg)}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-[10px] shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  Book Package
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// =========================================================================
// 2. ANDROID TRANSIT & FLIGHTS VIEW
// =========================================================================
interface AndroidTransitViewProps {
  selectedDestination?: Destination | null;
}

export const AndroidTransitView: React.FC<AndroidTransitViewProps> = ({
  selectedDestination,
}) => {
  const [transitType, setTransitType] = useState<'all' | 'flight' | 'train' | 'bus' | 'cab'>('all');
  const [bookedId, setBookedId] = useState<string | null>(null);

  const filteredTransit = TRANSIT_DATABASE.filter((t) => {
    if (transitType !== 'all' && t.type !== transitType) return false;
    return true;
  });

  return (
    <div className="p-3 space-y-3">
      {/* Header Glass Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900/80 to-teal-950/70 backdrop-blur-xl border border-emerald-500/30">
        <div className="flex items-center gap-1.5 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
          <Plane className="w-3.5 h-3.5" />
          <span>Flights & Multi-Modal Transit</span>
        </div>
        <h3 className="text-sm font-bold text-white">
          Travel Connections to {selectedDestination ? selectedDestination.name : 'All Destinations'}
        </h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          Real-time trains, Vande Bharat Express, air routes, Volvo coaches, and private intercity sedans.
        </p>

        {/* Transit Mode Switcher */}
        <div className="grid grid-cols-5 gap-1 pt-2.5">
          {[
            { id: 'all', label: 'All', icon: Compass },
            { id: 'flight', label: 'Flight', icon: Plane },
            { id: 'train', label: 'Train', icon: Train },
            { id: 'bus', label: 'Bus', icon: Bus },
            { id: 'cab', label: 'Cab', icon: Car },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = transitType === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setTransitType(mode.id as any)}
                className={`py-1.5 px-1 rounded-xl flex flex-col items-center gap-0.5 text-[9px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                    : 'bg-slate-850 text-slate-400 hover:text-white border border-slate-700/60'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transit Options List */}
      <div className="space-y-2">
        {filteredTransit.map((t) => (
          <div
            key={t.id}
            className="p-3 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-emerald-500/40 transition-all space-y-2"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                  {t.type === 'flight' && <Plane className="w-3.5 h-3.5" />}
                  {t.type === 'train' && <Train className="w-3.5 h-3.5" />}
                  {t.type === 'bus' && <Bus className="w-3.5 h-3.5" />}
                  {t.type === 'cab' && <Car className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">{t.operatorName} ({t.flightTrainNumber})</h4>
                  <p className="text-[9px] text-slate-400">{t.classType} • {t.duration} • {t.stops}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-extrabold text-emerald-400">₹{t.price.toLocaleString()}</span>
                <span className="text-[8px] text-slate-500 block">{t.seatsAvailable} seats left</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] text-slate-300 bg-slate-950/60 px-2.5 py-1.5 rounded-xl border border-slate-850">
              <span className="text-cyan-300 font-semibold">{t.origin} ({t.departureTime})</span>
              <span className="text-slate-500">➔</span>
              <span className="text-emerald-300 font-semibold">{t.destination} ({t.arrivalTime})</span>
              <span className="text-slate-400">{t.mealIncluded ? 'Meal Incl.' : 'No Meal'}</span>
            </div>

            <div className="flex items-center justify-between pt-1 text-[9px]">
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400">
                {t.baggage || 'IRCTC / Direct Booking'}
              </span>
              <button
                onClick={() => {
                  setBookedId(t.id);
                  setTimeout(() => setBookedId(null), 3000);
                }}
                className={`px-3 py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer border ${
                  bookedId === t.id
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border-emerald-500/40'
                }`}
              >
                {bookedId === t.id ? 'Seat Reserved ✓' : `Book ${t.classType}`}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// =========================================================================
// 3. ANDROID EXPERIENCES & ACTIVITIES VIEW
// =========================================================================
export const AndroidExperiencesView: React.FC = () => {
  const [bookedExpId, setBookedExpId] = useState<string | null>(null);

  return (
    <div className="p-3 space-y-3">
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/70 via-slate-900/80 to-rose-950/70 backdrop-blur-xl border border-amber-500/30">
        <div className="flex items-center gap-1.5 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
          <Camera className="w-3.5 h-3.5" />
          <span>Curated Travel Experiences</span>
        </div>
        <h3 className="text-sm font-bold text-white">Adventure & Cultural Tours</h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          Scuba diving, plantation walks, sunset sailing, paragliding, and heritage culinary tastings.
        </p>
      </div>

      {bookedExpId && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>Experience slot reserved! Details saved in profile.</span>
        </div>
      )}

      <div className="space-y-2.5">
        {EXPERIENCES_DATABASE.map((exp) => (
          <div
            key={exp.id}
            className="rounded-2xl bg-slate-900/80 backdrop-blur-md border border-slate-800 overflow-hidden hover:border-amber-500/40 transition-all"
          >
            <div className="relative h-24 w-full">
              <img src={exp.imageUrl} alt={exp.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[8px] font-extrabold">
                {exp.category}
              </span>
              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white">
                <h4 className="text-xs font-bold truncate">{exp.title}</h4>
                <div className="flex items-center gap-1 text-[9px] text-amber-400 font-bold">
                  <Star className="w-2.5 h-2.5 fill-amber-400" />
                  <span>{exp.rating}</span>
                </div>
              </div>
            </div>

            <div className="p-2.5 space-y-2 text-xs">
              <p className="text-[9px] text-slate-300 leading-relaxed">
                {exp.highlights ? exp.highlights.join(' • ') : exp.locationSpot}
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[9px] text-slate-400">
                <span>⏱️ {exp.duration}</span>
                <span>👨‍🏫 {exp.instructor}</span>
                <span className="text-emerald-400 font-bold">₹{exp.pricePerPerson.toLocaleString()}/person</span>
              </div>
              <button
                onClick={() => {
                  setBookedExpId(exp.id);
                  setTimeout(() => setBookedExpId(null), 3000);
                }}
                className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] transition-all cursor-pointer"
              >
                {bookedExpId === exp.id ? '✓ Slot Reserved!' : 'Reserve Slot'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// =========================================================================
// 4. ANDROID PACKING CHECKLIST VIEW
// =========================================================================
interface AndroidPackingViewProps {
  destination?: Destination | null;
}

export const AndroidPackingView: React.FC<AndroidPackingViewProps> = ({ destination }) => {
  const [items, setItems] = useState<PackingItem[]>(DEFAULT_PACKING_ITEMS);
  const [newItemName, setNewItemName] = useState<string>('');

  const togglePacked = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, packed: !it.packed } : it))
    );
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const newItem: PackingItem = {
      id: `pack-${Date.now()}`,
      category: 'Clothing',
      name: newItemName.trim(),
      essential: true,
      packed: false,
      weightGrams: 200,
    };
    setItems((prev) => [...prev, newItem]);
    setNewItemName('');
  };

  const packedCount = items.filter((i) => i.packed).length;
  const progressPercent = Math.round((packedCount / (items.length || 1)) * 100);

  return (
    <div className="p-3 space-y-3">
      {/* Header Glass Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-950/70 via-slate-900/80 to-indigo-950/70 backdrop-blur-xl border border-purple-500/30">
        <div className="flex items-center gap-1.5 text-purple-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
          <Luggage className="w-3.5 h-3.5" />
          <span>Smart Packing Assistant</span>
        </div>
        <h3 className="text-sm font-bold text-white">
          Luggage Checklist for {destination ? destination.name : 'Your Trip'}
        </h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          Climate-tailored essentials for {destination?.climate || 'moderate'} conditions.
        </p>

        {/* Progress Bar */}
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between text-[9px] font-bold text-slate-300">
            <span>Packing Progress</span>
            <span className="text-purple-300">{packedCount} of {items.length} packed ({progressPercent}%)</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Custom Item Input */}
      <form onSubmit={handleAddItem} className="flex gap-1.5">
        <input
          type="text"
          placeholder="Add custom packing item..."
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-purple-400"
        />
        <button
          type="submit"
          className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
        >
          Add
        </button>
      </form>

      {/* Packing Items List */}
      <div className="space-y-1.5">
        {items.map((it) => (
          <div
            key={it.id}
            onClick={() => togglePacked(it.id)}
            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer select-none ${
              it.packed
                ? 'bg-purple-950/30 border-purple-500/30 opacity-60'
                : 'bg-slate-900/80 border-slate-800 hover:border-purple-500/40'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                  it.packed
                    ? 'bg-purple-500 border-purple-400 text-slate-950'
                    : 'border-slate-600 bg-slate-950'
                }`}
              >
                {it.packed && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
              <span className={`text-xs ${it.packed ? 'line-through text-slate-400' : 'text-slate-200'}`}>
                {it.name}
              </span>
            </div>
            <span className="text-[8px] text-slate-500 uppercase font-semibold">{it.category}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// =========================================================================
// 5. ANDROID TRAVEL SOS & EMERGENCY SAFETY VIEW
// =========================================================================
interface AndroidSOSViewProps {
  destination?: Destination | null;
}

export const AndroidSOSView: React.FC<AndroidSOSViewProps> = ({ destination }) => {
  const [sirenActive, setSirenActive] = useState<boolean>(false);
  const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

  const toggleSiren = () => {
    if (!sirenActive) {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(1400, ctx.currentTime + 0.3);
        osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setAudioCtx(ctx);
        setSirenActive(true);
      } catch {
        setSirenActive(!sirenActive);
      }
    } else {
      if (audioCtx) {
        audioCtx.close();
        setAudioCtx(null);
      }
      setSirenActive(false);
    }
  };

  return (
    <div className="p-3 space-y-3">
      {/* SOS Alert Glass Card */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/80 via-slate-900/90 to-red-950/80 backdrop-blur-xl border border-rose-500/40">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5 text-rose-300 text-[10px] font-extrabold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>Emergency & Tourist Safety</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[8px] font-bold">
            24/7 National Hub
          </span>
        </div>
        <h3 className="text-sm font-bold text-white">Emergency Assistance Hub</h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          One-tap emergency dialing, medical aid, police dispatch, and offline safety siren.
        </p>

        {/* SOS Siren Toggle Button */}
        <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white">Emergency Alarm Siren</p>
            <p className="text-[9px] text-slate-400">High-decibel local alert sound</p>
          </div>
          <button
            onClick={toggleSiren}
            className={`px-3 py-1.5 rounded-xl font-extrabold text-[10px] flex items-center gap-1.5 transition-all cursor-pointer ${
              sirenActive
                ? 'bg-rose-600 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.7)]'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{sirenActive ? 'Stop Siren' : 'Sound Siren'}</span>
          </button>
        </div>
      </div>

      {/* 1-Tap Quick Dial Grid */}
      <div className="grid grid-cols-2 gap-2">
        <a
          href="tel:112"
          className="p-3 rounded-xl bg-slate-900 border border-rose-500/30 hover:border-rose-400 flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-white">112</p>
            <p className="text-[9px] text-slate-400">National Police & SOS</p>
          </div>
        </a>

        <a
          href="tel:108"
          className="p-3 rounded-xl bg-slate-900 border border-emerald-500/30 hover:border-emerald-400 flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-white">108</p>
            <p className="text-[9px] text-slate-400">Ambulance & Medical</p>
          </div>
        </a>

        <a
          href="tel:1363"
          className="p-3 rounded-xl bg-slate-900 border border-cyan-500/30 hover:border-cyan-400 flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-white">1363</p>
            <p className="text-[9px] text-slate-400">Tourist Safety Line</p>
          </div>
        </a>

        <a
          href="tel:1091"
          className="p-3 rounded-xl bg-slate-900 border border-purple-500/30 hover:border-purple-400 flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-white">1091</p>
            <p className="text-[9px] text-slate-400">Women Safety</p>
          </div>
        </a>
      </div>

      {/* Emergency Contacts List */}
      <div className="space-y-1.5">
        <h4 className="text-xs font-bold text-slate-200 px-1">Nearby Emergency Assistance</h4>
        {EMERGENCY_CONTACTS_DATABASE.slice(0, 5).map((c) => (
          <div
            key={c.id}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs gap-2"
          >
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white text-xs truncate">{c.name}</p>
              <p className="text-[9px] text-slate-400">{c.category} • {c.availableHours}</p>
              <p className="text-[8px] text-slate-500 line-clamp-1">{c.description}</p>
            </div>
            <a
              href={`tel:${c.number}`}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30 shrink-0 whitespace-nowrap"
            >
              Call {c.number}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};

// =========================================================================
// 6. ANDROID REELS & CREATOR STUDIO VIEW
// =========================================================================
interface AndroidReelsViewProps {
  destination?: Destination | null;
}

export const AndroidReelsView: React.FC<AndroidReelsViewProps> = ({ destination }) => {
  return (
    <div className="p-3 space-y-3">
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-pink-950/70 via-slate-900/80 to-purple-950/70 backdrop-blur-xl border border-pink-500/30">
        <div className="flex items-center gap-1.5 text-pink-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
          <Video className="w-3.5 h-3.5" />
          <span>Creator Studio & Reels</span>
        </div>
        <h3 className="text-sm font-bold text-white">
          Viral Instagram & TikTok Spots in {destination ? destination.name : 'Top Destinations'}
        </h3>
        <p className="text-[10px] text-slate-300 mt-0.5">
          Golden hour timing, best camera angles, viral trending audio suggestions, and composition prompts.
        </p>
      </div>

      <div className="space-y-2.5">
        {[
          {
            spot: 'Misty Clifftop Sunset Point',
            time: '5:15 PM - 6:00 PM (Golden Hour)',
            angle: 'Ultra-wide 0.5x low-angle looking towards horizon',
            audio: 'Trending Ambient Lo-Fi Mountain Flute',
            hashtags: '#IncredibleIndia #TravelReel #Wanderlust #Aesthetic',
          },
          {
            spot: 'Monolithic Water Tank & Temple Reflection',
            time: '7:00 AM - 8:30 AM (Silky Morning Mist)',
            angle: 'Centered symmetry shot with water reflection',
            audio: 'Sacred Chants & Temple Bells Remix',
            hashtags: '#HeritageVibes #AncientArchitecture #Spiritual',
          },
          {
            spot: 'Lush Pine & Coffee Canopy Trail',
            time: '4:00 PM (Volumetric God Rays)',
            angle: 'Slow-motion walk-away tracking gimbal shot',
            audio: 'Cinematic Piano Swell',
            hashtags: '#CoffeeCountry #Greenery #NatureWalk #TravelGram',
          },
        ].map((spot, i) => (
          <div key={i} className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5 text-xs">
            <h4 className="font-bold text-white flex items-center justify-between">
              <span>{spot.spot}</span>
              <span className="text-[8px] text-pink-400 font-bold px-1.5 py-0.5 rounded-md bg-pink-500/20">
                Viral Spot
              </span>
            </h4>
            <p className="text-[10px] text-amber-300">⏰ Optimal Time: {spot.time}</p>
            <p className="text-[10px] text-slate-300">📐 Angle: {spot.angle}</p>
            <p className="text-[10px] text-cyan-300">🎵 Sound Tag: {spot.audio}</p>
            <p className="text-[9px] text-slate-400 font-mono">{spot.hashtags}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

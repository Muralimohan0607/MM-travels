import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Check,
  Star,
  Hotel,
  Car,
  Utensils,
  Camera,
  Coins,
  ChevronDown,
  ChevronUp,
  Tag,
  Gift,
  ArrowRight,
  Luggage,
} from 'lucide-react';
import { Destination, HolidayPackage, Place } from '../../types/travel';
import { PACKAGES_DATABASE } from '../../data/travelDatabase';

interface AndroidCuratedPackageCardProps {
  destination: Destination;
  onBookPackage?: (pkg: HolidayPackage) => void;
  onSwitchToCustom?: () => void;
  onOpenAttraction?: (place: Place) => void;
}

export const AndroidCuratedPackageCard: React.FC<AndroidCuratedPackageCardProps> = ({
  destination,
  onBookPackage,
  onSwitchToCustom,
  onOpenAttraction,
}) => {
  const [expandedDayWise, setExpandedDayWise] = useState<boolean>(false);
  const [bookingConfirmed, setBookingConfirmed] = useState<boolean>(false);
  const [travelersCount, setTravelersCount] = useState<number>(2);

  // Find existing package in database or create dynamic curated package for ANY destination
  const existingPkg = PACKAGES_DATABASE.find(
    (p) =>
      p.destinationId.toLowerCase() === destination.id.toLowerCase() ||
      p.destinationName.toLowerCase().includes(destination.name.toLowerCase()) ||
      destination.name.toLowerCase().includes(p.destinationName.toLowerCase())
  );

  const durationDays = existingPkg?.durationDays || destination.idealDays || 4;
  const durationNights = existingPkg?.durationNights || Math.max(1, durationDays - 1);
  const pricePerPerson =
    existingPkg?.pricePerPerson ||
    (destination.estimatedBudgetPerDay?.standard
      ? destination.estimatedBudgetPerDay.standard * durationDays + 2500
      : 14999);
  const originalPrice =
    existingPkg?.originalPricePerPerson || Math.round(pricePerPerson * 1.35);

  const packageTitle =
    existingPkg?.title ||
    `${destination.name} Complete ${durationDays}D/${durationNights}N All-Inclusive Discovery`;

  const packageInclusions = existingPkg?.inclusions || [
    `${durationNights} Nights Luxury 4-Star Resort stay with Swimming Pool & Garden/Valley View`,
    `Private AC Cab for all local sightseeing, pickup, and departure transfers`,
    `VIP Fast-Track Entry tickets for all key sights (skip ticket lines)`,
    `Daily Buffet Breakfast and Authentic Regional Dinner Platter`,
    `Certified Local English & Regional Storyteller Guide throughout tour`,
    `Complimentary Welcome Drink, Refreshments & Guided Walking Trail`,
  ];

  const curatedPlaces = (destination.places || []).slice(0, 5);

  const handleBookClick = () => {
    const pkgToBook: HolidayPackage = existingPkg || {
      id: `pkg-${destination.id}-${durationDays}d`,
      title: packageTitle,
      slug: `${destination.id}-curated-${durationDays}d`,
      destinationId: destination.id,
      destinationName: destination.name,
      state: destination.state,
      durationDays,
      durationNights,
      pricePerPerson,
      originalPricePerPerson: originalPrice,
      rating: 4.9,
      reviewsCount: 380,
      heroImage: destination.heroImage,
      galleryImages: destination.galleryImages || [destination.heroImage],
      theme: 'Weekend Getaway',
      tier: 'standard',
      pickupDropLocation: `${destination.name} Hub / Nearest Airport / Station`,
      hotelStarRating: 4,
      badge: 'Curated All-Inclusive',
      inclusions: packageInclusions,
      exclusions: ['Personal shopping & alcoholic beverages', 'Camera fee at specific monuments'],
      dayWiseSchedule: [
        {
          day: 1,
          title: `Arrival, Check-in & Scenic Sunset Excursion`,
          summary: `Chauffeur airport/station pickup, luxury resort check-in, welcome drink, and golden hour sunset vista.`,
          morningActivity: 'Private Chauffeur Pickup and airport reception',
          afternoonActivity: 'Resort Welcome, room check-in & leisurely garden stroll',
          eveningActivity: 'Sunset Viewpoint Visit & Candlelight dinner',
          mealsIncluded: ['Dinner'],
          stayHotel: `Grand ${destination.name} Resort & Spa`,
        },
        {
          day: 2,
          title: `Heritage Citadels & Iconic Landmarks`,
          summary: `Full day guided sightseeing covering celebrated heritage temples, museums, and historical wonders.`,
          morningActivity: 'Guided Monument Tour with Fast-track VIP Entry',
          afternoonActivity: 'Artisan Handloom Market & Traditional Regional Feast',
          eveningActivity: 'Sound & Light show at heritage complex',
          mealsIncluded: ['Breakfast', 'Dinner'],
          stayHotel: `Grand ${destination.name} Resort & Spa`,
        },
        {
          day: 3,
          title: `Nature Trails, Waterfalls & Local Flavors`,
          summary: `Explore breathtaking natural reservoirs, lush plantation estates, and culinary street stalls.`,
          morningActivity: 'Lush Nature Walk & Fresh Mountain Air',
          afternoonActivity: 'Freshwater Lake / Waterfall & Regional Spice Tasting',
          eveningActivity: 'Bonfire High Tea & Sunset photography',
          mealsIncluded: ['Breakfast', 'Dinner'],
          stayHotel: `Grand ${destination.name} Resort & Spa`,
        },
        {
          day: 4,
          title: `Souvenir Shopping & Departure`,
          summary: `Leisurely breakfast, checkout, local handicraft shopping, and transfer to airport or train terminal.`,
          morningActivity: 'Buffet Breakfast & Scenic sunrise contemplation',
          afternoonActivity: 'Local Handicrafts Shopping & Keepsake souvenirs',
          eveningActivity: 'Departure Transfer to Airport or Railway Station',
          mealsIncluded: ['Breakfast'],
          stayHotel: 'Departure Day',
        },
      ],
      customizableAddons: [],
      availableDates: ['Sep 15, 2026', 'Oct 02, 2026', 'Oct 20, 2026', 'Nov 12, 2026'],
      cancellationPolicy: '100% Free cancellation up to 7 days prior to departure date.',
    };

    if (onBookPackage) {
      onBookPackage(pkgToBook);
    } else {
      setBookingConfirmed(true);
      setTimeout(() => setBookingConfirmed(false), 3500);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Format Header Card with Solid Glass UI */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950/70 via-slate-900/80 to-cyan-950/70 backdrop-blur-xl border border-cyan-500/30 p-3.5 shadow-[0_8px_32px_rgba(6,182,212,0.15)]">
        <div className="absolute -top-10 -right-10 w-28 h-28 bg-cyan-500/20 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[10px] font-bold shadow-[0_0_10px_rgba(6,182,212,0.3)]">
            <Sparkles className="w-3 h-3 text-cyan-300" />
            <span>Format 1: Curated Package</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[9px] font-bold">
            Save ₹{(originalPrice - pricePerPerson).toLocaleString()} vs Solo
          </span>
        </div>

        <h3 className="text-sm font-extrabold text-white leading-snug">{packageTitle}</h3>
        <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
          Pre-curated all-inclusive vacation with 4-Star resort stay, dedicated private cab, priority VIP passes, and daily dining.
        </p>

        {/* Pricing and Duration Ribbon */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-end justify-between">
          <div>
            <span className="text-[9px] text-slate-400 block uppercase tracking-wider font-semibold">Fixed Package Price</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base font-black text-cyan-300">₹{pricePerPerson.toLocaleString()}</span>
              <span className="text-[10px] text-slate-500 line-through">₹{originalPrice.toLocaleString()}</span>
              <span className="text-[9px] text-slate-400">/ person</span>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-[10px] font-bold text-amber-400 justify-end">
              <Clock className="w-3 h-3" />
              <span>{durationDays}D / {durationNights}N</span>
            </div>
            <span className="text-[9px] text-slate-400">All-Inclusive</span>
          </div>
        </div>
      </div>

      {/* Package Core Inclusions Grid (Solid Color Glass UI) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200 px-1">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>What’s Included in This Package</span>
          </span>
          <span className="text-[9px] text-emerald-400 font-semibold">100% Guaranteed</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-cyan-500/25 flex items-start gap-2 shadow-sm">
            <div className="w-6 h-6 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
              <Hotel className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-white leading-tight">4-Star Resort</p>
              <p className="text-[8px] text-slate-400">{durationNights} Nights with Pool & Wifi</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-emerald-500/25 flex items-start gap-2 shadow-sm">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <Car className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-white leading-tight">Private AC Sedan</p>
              <p className="text-[8px] text-slate-400">All transfers & sightseeing</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-amber-500/25 flex items-start gap-2 shadow-sm">
            <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Tag className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-white leading-tight">VIP Fast Passes</p>
              <p className="text-[8px] text-slate-400">Skip all ticket lines</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/80 backdrop-blur-md border border-rose-500/25 flex items-start gap-2 shadow-sm">
            <div className="w-6 h-6 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <Utensils className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-white leading-tight">Daily Meals</p>
              <p className="text-[8px] text-slate-400">Buffet Breakfast & Dinners</p>
            </div>
          </div>
        </div>
      </div>

      {/* Must-Visit Spots Included in This Curated Package */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200 px-1">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            <span>Pre-Selected Sights Included ({curatedPlaces.length})</span>
          </span>
          <span className="text-[9px] text-cyan-400 font-medium">All Entry Included</span>
        </div>

        <div className="space-y-1.5">
          {curatedPlaces.map((place, idx) => (
            <div
              key={place.id || idx}
              onClick={() => onOpenAttraction?.(place)}
              className="p-2 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-800 hover:border-cyan-500/40 flex items-center justify-between gap-2.5 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={place.images && place.images[0] ? place.images[0] : destination.heroImage}
                  alt={place.name}
                  className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700/60"
                />
                <div className="min-w-0">
                  <h4 className="text-[10px] font-bold text-white truncate">{place.name}</h4>
                  <div className="flex items-center gap-1.5 text-[8px] text-slate-400">
                    <span className="text-cyan-300 font-medium">{place.category}</span>
                    <span>•</span>
                    <span>{place.timeNeeded || '2 hrs'}</span>
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[8px] font-bold">
                  ✓ Included
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Day-Wise Schedule Preview Toggle */}
      <div className="rounded-2xl bg-slate-900/70 backdrop-blur-md border border-slate-800 p-3 space-y-2">
        <button
          onClick={() => setExpandedDayWise(!expandedDayWise)}
          className="w-full flex items-center justify-between text-xs font-bold text-cyan-300 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Day-by-Day Itinerary Schedule ({durationDays} Days)</span>
          </span>
          {expandedDayWise ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {expandedDayWise && (
          <div className="space-y-2 pt-2 border-t border-slate-800/80 text-[10px]">
            {[
              { day: 1, title: 'Arrival, Check-in & Scenic Lake/Sunset', timing: 'Day 1' },
              { day: 2, title: 'Heritage Monuments, Fortresses & Guided Tour', timing: 'Day 2' },
              { day: 3, title: 'Waterfalls, Nature Trails & Spice Estate Walk', timing: 'Day 3' },
              { day: 4, title: 'Local Handicraft Bazaar & Departure Transfer', timing: 'Day 4' },
            ].slice(0, durationDays).map((d) => (
              <div key={d.day} className="p-2 rounded-xl bg-slate-950/70 border border-slate-850 flex items-start gap-2">
                <div className="w-5 h-5 rounded-md bg-cyan-500/20 text-cyan-300 font-bold text-[9px] flex items-center justify-center shrink-0 mt-0.5">
                  D{d.day}
                </div>
                <div>
                  <p className="font-bold text-white">{d.title}</p>
                  <p className="text-[8px] text-slate-400">Includes breakfast, chauffeur sightseeing, and guide.</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Confirmation Alert if activated */}
      {bookingConfirmed && (
        <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <p className="font-bold">Package Booked Successfully!</p>
            <p className="text-[10px] text-emerald-300">Confirmation voucher sent to your profile and email.</p>
          </div>
        </div>
      )}

      {/* Booking Action Buttons (Solid Color Glass Theme) */}
      <div className="space-y-2 pt-1">
        <button
          onClick={handleBookClick}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-500 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-[0_0_20px_rgba(6,182,212,0.35)] flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
        >
          <Gift className="w-3.5 h-3.5 text-slate-950" />
          <span>Book Complete Package (₹{(pricePerPerson * travelersCount).toLocaleString()} for {travelersCount} Travelers)</span>
        </button>

        {onSwitchToCustom && (
          <button
            onClick={onSwitchToCustom}
            className="w-full py-2 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-850 text-cyan-300 hover:text-white border border-cyan-500/30 font-bold text-[10px] flex items-center justify-center gap-1.5 transition-all active:scale-98 cursor-pointer"
          >
            <span>Prefer to pick your own sights? Customize Places →</span>
          </button>
        )}
      </div>
    </div>
  );
};

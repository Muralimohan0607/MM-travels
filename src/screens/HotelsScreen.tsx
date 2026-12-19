import React, { useState, useEffect } from 'react';
import { Hotel } from '../types/travel';
import {
  Building2,
  Star,
  MapPin,
  Wifi,
  Coffee,
  Sparkles,
  Search,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Filter,
  ExternalLink,
} from 'lucide-react';
import { getRealHotelBookingUrls } from '../utils/realBookingService';

interface HotelsScreenProps {
  initialDestinationId?: string;
  onBookHotel: (hotel: Hotel) => void;
}

export const HotelsScreen: React.FC<HotelsScreenProps> = ({
  initialDestinationId = 'all',
  onBookHotel,
}) => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [selectedDest, setSelectedDest] = useState<string>(initialDestinationId);
  const [searchQuery, setSearchQuery] = useState('');
  const [minRating, setMinRating] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);

  const destinationOptions = [
    { id: 'all', label: 'All Places' },
    { id: 'coorg', label: 'Coorg' },
    { id: 'munnar', label: 'Munnar' },
    { id: 'goa', label: 'Goa' },
    { id: 'ooty', label: 'Ooty' },
    { id: 'hampi', label: 'Hampi' },
    { id: 'kerala-backwaters', label: 'Alleppey' },
  ];

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/hotels')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.hotels) {
          setHotels(data.hotels);
        }
      })
      .catch(() => {
        // Fallback
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 3) return;
    const timer = setTimeout(() => {
      fetch(`/api/hotels/${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.hotels) && data.hotels.length > 0) {
            setHotels((prev) => {
              const existingIds = new Set(prev.map((h) => h.id));
              const newItems = data.hotels.filter((h: Hotel) => !existingIds.has(h.id));
              return newItems.length > 0 ? [...prev, ...newItems] : prev;
            });
          }
        })
        .catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredHotels = hotels.filter((h) => {
    const matchesDest = selectedDest === 'all' || h.destinationId.toLowerCase() === selectedDest.toLowerCase();
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRating = minRating === 0 || h.rating >= minRating;
    return matchesDest && matchesSearch && matchesRating;
  });

  return (
    <div
      id="android-hotels-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-8 select-none"
    >
      {/* Header */}
      <div className="px-5 pt-4 pb-2">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tight">Verified Stays & Resorts</h1>
            <p className="text-xs text-slate-400">Handpicked boutique villas, heritage estates & retreats</p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="px-5 py-2 space-y-2.5">
        <div className="relative rounded-2xl bg-slate-900 border border-slate-800 flex items-center px-3.5 py-2.5">
          <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search hotel name or landmark..."
            className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        {/* Destination Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-1">
          {destinationOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSelectedDest(opt.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedDest === opt.id
                  ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hotels Count */}
      <div className="px-5 pt-2 pb-1 flex items-center justify-between text-xs text-slate-400">
        <span>Showing {filteredHotels.length} verified stays</span>
        <button
          onClick={() => setMinRating(minRating === 4.5 ? 0 : 4.5)}
          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
            minRating > 0 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Star className="w-3 h-3 fill-current text-amber-400" />
          <span>4.5★+ Only</span>
        </button>
      </div>

      {/* Hotels Cards List */}
      <div className="px-5 space-y-4 pt-2">
        {isLoading ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-8 h-8 border-3 border-indigo-500/20 border-t-indigo-400 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Loading verified hotel availability...</p>
          </div>
        ) : filteredHotels.length === 0 ? (
          <div className="p-8 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
            <Building2 className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">Stays Unavailable</p>
            <p className="text-xs text-slate-500">No verified hotels found for the selected filter or destination.</p>
          </div>
        ) : (
          filteredHotels.map((hotel) => (
            <div
              key={hotel.id}
              id={`hotel-card-${hotel.id}`}
              className="rounded-3xl bg-slate-900/90 border border-slate-800/90 overflow-hidden shadow-lg"
            >
              {/* Image */}
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={hotel.image}
                  alt={hotel.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                {/* Rating & Verified */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-emerald-400 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>MG Verified Stay</span>
                  </span>
                  <div className="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 shadow-md">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{hotel.rating}</span>
                  </div>
                </div>

                {/* Bottom title */}
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="flex items-center space-x-1 text-slate-300 text-xs">
                    <MapPin className="w-3 h-3 text-cyan-400" />
                    <span>{hotel.location}</span>
                  </div>
                  <h3 className="text-base font-bold text-white leading-tight mt-0.5">
                    {hotel.name}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 bg-slate-900/70 border-t border-slate-800/60">
                {/* Amenities */}
                <div className="flex flex-wrap gap-1.5">
                  {hotel.amenities?.slice(0, 4).map((amenity, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>

                {/* Pricing & Booking CTA */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/40">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Per Night</span>
                    <p className="text-base font-black text-emerald-400">
                      ₹{hotel.pricePerNight.toLocaleString()}
                      <span className="text-xs font-normal text-slate-400"> + taxes</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={getRealHotelBookingUrls(hotel.name, hotel.destinationName).primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700 hover:border-cyan-500/40 font-bold text-[11px] flex items-center gap-1 transition cursor-pointer"
                      title="Open on official Booking.com"
                    >
                      <span>Booking.com</span>
                      <ExternalLink className="w-3 h-3 text-cyan-400" />
                    </a>
                    <button
                      onClick={() => onBookHotel(hotel)}
                      className="py-2 px-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 active:scale-95 transition cursor-pointer"
                    >
                      Book Stay
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

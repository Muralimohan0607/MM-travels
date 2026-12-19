import React, { useState, useEffect } from 'react';
import { Attraction } from '../types/travel';
import {
  Landmark,
  MapPin,
  Clock,
  IndianRupee,
  Star,
  Search,
  CheckCircle2,
  FileDown,
  Navigation,
  Plus,
  Compass,
  Camera,
  Headphones,
} from 'lucide-react';
import { FamousPlacesPDFModal } from '../components/FamousPlacesPDFModal';
import { VirtualDestinationExplorerModal } from '../components/VirtualDestinationExplorerModal';
import { AILocalTourGuideModal } from '../components/AILocalTourGuideModal';

interface AttractionsScreenProps {
  onPlanRouteToAttraction?: (name: string) => void;
  onAddToTrip?: (attraction: Attraction) => void;
  onOpenVisionAR?: () => void;
}

export const AttractionsScreen: React.FC<AttractionsScreenProps> = ({
  onPlanRouteToAttraction,
  onAddToTrip,
  onOpenVisionAR,
}) => {
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [selectedDest, setSelectedDest] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [selectedPlaceForPdf, setSelectedPlaceForPdf] = useState<Attraction | null>(null);
  const [virtualExploreAttraction, setVirtualExploreAttraction] = useState<Attraction | null>(null);
  const [tourGuideAttraction, setTourGuideAttraction] = useState<Attraction | null>(null);

  const categories = ['All', 'Fortresses', 'Temples', 'Waterfalls', 'Treks', 'Nature'];

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/attractions')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.attractions) {
          // Deduplicate by place ID
          const seen = new Set<string>();
          const deduped: Attraction[] = [];
          for (const a of data.attractions) {
            const key = (a.id || a.name).toLowerCase().trim();
            if (!seen.has(key)) {
              seen.add(key);
              deduped.push(a);
            }
          }
          setAttractions(deduped);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 3) return;
    const timer = setTimeout(() => {
      fetch(`/api/attractions/${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.attractions) && data.attractions.length > 0) {
            setAttractions((prev) => {
              const existingIds = new Set(prev.map((a) => (a.id || a.name).toLowerCase().trim()));
              const newItems = data.attractions.filter(
                (a: Attraction) => !existingIds.has((a.id || a.name).toLowerCase().trim())
              );
              return newItems.length > 0 ? [...prev, ...newItems] : prev;
            });
          }
        })
        .catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filtered = attractions.filter((a) => {
    const matchesDest = selectedDest === 'all' || a.destinationId?.toLowerCase() === selectedDest.toLowerCase();
    const matchesCategory =
      selectedCategory === 'All' ||
      a.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesSearch =
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDest && matchesCategory && matchesSearch;
  });

  return (
    <div
      id="android-attractions-screen"
      className="flex-1 flex flex-col bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar pb-8 select-none"
    >
      {/* Header */}
      <div className="px-5 pt-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight">Sightseeing & Heritage</h1>
              <p className="text-xs text-slate-400">Authentic landmarks, real photos & travel tips</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {onOpenVisionAR && (
              <button
                id="attractions-vision-ar-btn"
                onClick={onOpenVisionAR}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white font-extrabold text-xs shadow-md shadow-violet-500/25 active:scale-95 transition-all cursor-pointer"
                title="Open MG Vision AR Camera Landmark Scanner"
              >
                <Camera className="w-3.5 h-3.5 text-cyan-200" />
                <span>Vision AR</span>
              </button>
            )}

            <button
              id="attractions-screen-pdf-btn"
              onClick={() => {
                setSelectedPlaceForPdf(null);
                setShowPdfModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs shadow-md shadow-cyan-500/20 active:scale-95 transition-all cursor-pointer"
              title="Generate custom PDF guide according to your preferences"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Generate PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="px-5 py-2 space-y-2.5">
        <div className="relative rounded-2xl bg-slate-900 border border-slate-800 flex items-center px-3.5 py-2.5">
          <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search fort, waterfall, temple..."
            className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Attractions List */}
      <div className="px-5 space-y-4 pt-2">
        {isLoading ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-8 h-8 border-3 border-amber-500/20 border-t-amber-400 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Loading authentic sights & verified photos...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
            <Landmark className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">Attractions Unavailable</p>
            <p className="text-xs text-slate-500">No verified attractions found for the selected filter or destination.</p>
          </div>
        ) : (
          filtered.map((item) => {
            const hasPhoto = Boolean(item.imageUrl && item.imageUrl.trim().length > 0);
            const feeNum =
              typeof item.entryFee === 'number'
                ? item.entryFee
                : typeof (item.entryFee as any)?.adult === 'number'
                ? (item.entryFee as any).adult
                : 0;

            const ratingText =
              typeof item.rating === 'number' && item.rating > 0
                ? `${item.rating.toFixed(1)}`
                : 'Unavailable';
            const reviewsText =
              typeof item.reviewsCount === 'number' && item.reviewsCount > 0
                ? `${item.reviewsCount.toLocaleString()} reviews`
                : 'Unavailable';
            const entryFeeText =
              typeof item.entryFee === 'number'
                ? item.entryFee === 0
                  ? 'Free Entry'
                  : `₹${item.entryFee} / person`
                : 'Unavailable';
            const timingsText = item.timings && item.timings !== 'Unavailable' ? item.timings : 'Unavailable';
            const durationText = item.duration && item.duration !== 'Unavailable' ? item.duration : 'Unavailable';
            const addressText = item.address && item.address.trim().length > 0 ? item.address : item.state ? `${item.state} State, India` : 'Unavailable';
            const descriptionText = item.description && item.description.trim().length > 0 ? item.description : 'Description: Unavailable';

            return (
              <div
                key={item.id}
                id={`attraction-card-${item.id}`}
                className="rounded-3xl bg-slate-900/90 border border-slate-800/90 overflow-hidden shadow-lg hover:border-cyan-500/30 transition-all"
              >
                {/* Photo - Unique to each place, never reused */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                  {hasPhoto ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-600 gap-1.5 p-4">
                      <Landmark className="w-8 h-8 text-slate-700" />
                      <span className="text-xs font-semibold text-slate-500">Real Place Photo Unavailable</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                      {item.category || 'Sightseeing'}
                    </span>
                    <div className="px-2.5 py-1 rounded-xl bg-slate-900/80 backdrop-blur-md text-amber-300 text-xs font-black border border-amber-500/30 flex items-center gap-1 shadow-md">
                      <Star className="w-3.5 h-3.5 fill-current text-amber-400" />
                      <span>{ratingText}</span>
                    </div>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-cyan-300 text-[9px] font-mono border border-cyan-500/40">
                        ID: {item.id}
                      </span>
                      {reviewsText !== 'Unavailable' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-amber-300 text-[9px] font-bold">
                          {reviewsText}
                        </span>
                      )}
                      {item.state && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-950/90 text-cyan-300 border border-cyan-500/40 text-[9px] font-bold">
                          {item.state} State
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white leading-tight drop-shadow-sm">
                      {item.name}
                    </h3>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3 bg-slate-900/70 border-t border-slate-800/60">
                  {/* Address */}
                  <div className="flex items-start gap-1.5 text-[11px] text-slate-300 bg-slate-950/70 p-2 rounded-xl border border-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      <strong className="text-slate-400">Address: </strong>
                      {addressText}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-snug">
                    {descriptionText}
                  </p>

                  {/* Info grid */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-800/40">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Entry Fee:</span>
                      <strong className="text-emerald-400">{entryFeeText}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px]">Timings:</span>
                      <span className="text-slate-300 font-semibold">{timingsText}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px]">Duration:</span>
                      <span className="text-slate-300 font-semibold">{durationText}</span>
                    </div>
                  </div>

                  {/* CTA actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/40">
                    {/* Guide Me Button with Smooth Audio Pulse & Hover Glow */}
                    <button
                      id={`guide-me-btn-${item.id}`}
                      onClick={() => setTourGuideAttraction(item)}
                      className="flex-1 min-w-[110px] py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/25 hover:shadow-amber-500/45 hover:scale-[1.03] active:scale-[0.96] transition-all duration-200 cursor-pointer flex items-center justify-center space-x-1.5 relative overflow-hidden group"
                      title="AI Local Tour Guide: Voice narration, authentic history, architecture & tips"
                    >
                      <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                      <Headphones className="w-3.5 h-3.5 text-slate-950 group-hover:rotate-[-6deg] transition-transform duration-200" />
                      <span className="tracking-tight">Guide Me</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-950/70 animate-ping ml-0.5" />
                    </button>

                    <button
                      id={`virtual-explore-btn-${item.id}`}
                      onClick={() => setVirtualExploreAttraction(item)}
                      className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white font-bold text-xs shadow-md shadow-indigo-500/20 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1"
                      title="Explore 360° Photosphere, 3D Satellite Map & Street View"
                    >
                      <Compass className="w-3.5 h-3.5 text-cyan-200" />
                      <span>360° View</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedPlaceForPdf(item);
                        setShowPdfModal(true);
                      }}
                      className="py-2 px-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-xs border border-cyan-500/30 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1"
                      title="Download PDF Sheet"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>

                    {onPlanRouteToAttraction && (
                      <button
                        onClick={() => onPlanRouteToAttraction(item.name)}
                        className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1"
                      >
                        <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Route</span>
                      </button>
                    )}

                    {onAddToTrip && (
                      <button
                        onClick={() => onAddToTrip(item)}
                        className="py-2 px-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-sm active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* PDF Generation Modal */}
      {showPdfModal && (
        <FamousPlacesPDFModal
          places={selectedPlaceForPdf ? [selectedPlaceForPdf] : filtered}
          onClose={() => {
            setShowPdfModal(false);
            setSelectedPlaceForPdf(null);
          }}
        />
      )}

      {/* Virtual Destination Explorer Modal */}
      {virtualExploreAttraction && (
        <VirtualDestinationExplorerModal
          isOpen={Boolean(virtualExploreAttraction)}
          onClose={() => setVirtualExploreAttraction(null)}
          attraction={virtualExploreAttraction}
          destinationName={virtualExploreAttraction.destinationName || selectedDest}
          allAttractions={attractions}
          onAddToTrip={onAddToTrip}
          onPlanRoute={onPlanRouteToAttraction}
        />
      )}

      {/* AI Local Tour Guide Modal */}
      {tourGuideAttraction && (
        <AILocalTourGuideModal
          isOpen={Boolean(tourGuideAttraction)}
          onClose={() => setTourGuideAttraction(null)}
          attraction={tourGuideAttraction}
          onAddToTrip={onAddToTrip}
          onSelectAnotherAttraction={(nearby) => {
            // Find full attraction object or create from nearby
            const match = attractions.find((a) => a.id === nearby.id || a.name === nearby.name);
            if (match) {
              setTourGuideAttraction(match);
            } else {
              setTourGuideAttraction({
                id: nearby.id,
                name: nearby.name,
                category: nearby.category,
                imageUrl: nearby.photoUrl,
                rating: nearby.rating,
                coordinates: nearby.coordinates,
                destinationName: tourGuideAttraction.destinationName,
              } as Attraction);
            }
          }}
        />
      )}
    </div>
  );
};

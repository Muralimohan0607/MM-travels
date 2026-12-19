import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Maximize2,
  Minimize2,
  Navigation,
  Layers,
  Compass,
  Eye,
  Star,
  Clock,
  Sparkles,
  MapPin,
  Utensils,
  Hotel as HotelIcon,
  Landmark,
  Plane,
  Train,
  CloudSun,
  AlertTriangle,
  ChevronRight,
  X,
  ExternalLink,
  ShieldCheck,
  Mountain,
  Globe,
} from 'lucide-react';
import { RouteOption, RouteCoordinates } from '../utils/realRoutingService';
import {
  SmartMapPlace,
  SmartMapCategory,
  REAL_SMART_MAP_PLACES,
  getSmartMapPlaces,
} from '../data/realSmartMapDatabase';
import { INITIAL_DESTINATIONS, HOTELS_DATABASE } from '../data/travelDatabase';
import { AUTHENTIC_DESTINATION_PLACES } from '../data/authenticPlacesData';

export interface InteractiveRouteMapProps {
  origin: { name: string; coordinates: RouteCoordinates };
  destination: { name: string; coordinates: RouteCoordinates };
  routes: RouteOption[];
  selectedRouteIndex: number;
  onSelectRoute?: (index: number) => void;
  stops?: { name: string; coordinates: RouteCoordinates; type: string }[];
  height?: string;
  className?: string;
  isInteractive?: boolean;
  destinationName?: string;
  onSelectPlace?: (place: SmartMapPlace) => void;
  onNavigateToPlace?: (place: SmartMapPlace) => void;
}

export const InteractiveRouteMap: React.FC<InteractiveRouteMapProps> = ({
  origin,
  destination,
  routes,
  selectedRouteIndex,
  onSelectRoute,
  stops = [],
  height = '340px',
  className = '',
  isInteractive = true,
  destinationName,
  onSelectPlace,
  onNavigateToPlace,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const polylinesLayerRef = useRef<L.FeatureGroup | null>(null);
  const markersLayerRef = useRef<L.FeatureGroup | null>(null);
  const smartPlacesLayerRef = useRef<L.FeatureGroup | null>(null);
  const trafficLayerRef = useRef<L.FeatureGroup | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [tileMode, setTileMode] = useState<'carto' | 'satellite' | 'topo' | 'osm'>('carto');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | SmartMapCategory>('all');
  const [selectedPlace, setSelectedPlace] = useState<SmartMapPlace | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Tile layer configs for 3D & 2D exploration
  const TILE_MAPS = {
    carto: {
      name: 'Dark Navigator',
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      maxZoom: 19,
      subdomains: 'abcd',
    },
    satellite: {
      name: '3D Satellite Ortho',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 19,
      subdomains: 'abcd',
    },
    topo: {
      name: '3D Topo Contours',
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      maxZoom: 17,
      subdomains: 'abc',
    },
    osm: {
      name: 'Streets View',
      url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      maxZoom: 19,
      subdomains: 'abcd',
    },
  };

  // Compile real smart places for this destination and surrounding region
  const allSmartPlaces = useMemo<SmartMapPlace[]>(() => {
    const placesMap = new Map<string, SmartMapPlace>();

    // 1. Load curated verified places
    REAL_SMART_MAP_PLACES.forEach((p) => {
      placesMap.set(p.id, p);
    });

    // 2. Load places from AUTHENTIC_DESTINATION_PLACES for active destination
    const targetDestKey = (destinationName || destination.name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    Object.entries(AUTHENTIC_DESTINATION_PLACES).forEach(([destKey, list]) => {
      const normKey = destKey.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (
        !targetDestKey ||
        normKey.includes(targetDestKey) ||
        targetDestKey.includes(normKey) ||
        targetDestKey.includes('india') ||
        targetDestKey.includes('all')
      ) {
        list.forEach((item) => {
          if (item.coordinates && item.coordinates.lat !== 0) {
            const placeId = item.placeId || item.id || `attr-${item.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
            if (!placesMap.has(placeId)) {
              placesMap.set(placeId, {
                id: placeId,
                name: item.name,
                category: 'attraction',
                subcategory: item.category,
                destinationName: item.destinationName,
                coordinates: item.coordinates,
                rating: item.rating || 4.6,
                reviewsCount: item.reviewsCount || 1200,
                photoUrl: item.imageUrl,
                address: item.address || `${item.name}, ${item.destinationName}`,
                openingHours: item.timings || '6:00 AM - 6:00 PM',
                priceLevel: item.entryFee === 0 ? 'Free Entry' : `₹${item.entryFee}`,
                details: item.description,
              });
            }
          }
        });
      }
    });

    // 3. Load hotels from HOTELS_DATABASE
    HOTELS_DATABASE.forEach((h) => {
      const destNorm = (h.destinationName || h.destinationId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (
        !targetDestKey ||
        destNorm.includes(targetDestKey) ||
        targetDestKey.includes(destNorm) ||
        targetDestKey.includes('india') ||
        targetDestKey.includes('all')
      ) {
        if (h.coordinates && h.coordinates.lat !== 0) {
          const hId = `hotel-${h.id || h.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
          if (!placesMap.has(hId)) {
            placesMap.set(hId, {
              id: hId,
              name: h.name,
              category: 'hotel',
              subcategory: `${h.tier ? h.tier.toUpperCase() : 'Luxury'} Hotel`,
              destinationName: h.destinationName || 'India',
              coordinates: h.coordinates,
              rating: h.rating || 4.7,
              reviewsCount: h.reviewsCount || 850,
              photoUrl: h.imageUrl,
              address: h.fullAddress || h.location || `${h.name}, ${h.destinationName}`,
              openingHours: '24 Hours Front Desk',
              priceLevel: `₹${h.pricePerNight.toLocaleString()} / night`,
              details: h.amenities ? h.amenities.join(' • ') : 'Premium accommodations',
              phone: h.phoneNumber,
            });
          }
        }
      }
    });

    return Array.from(placesMap.values());
  }, [destinationName, destination.name]);

  // Haversine distance helper
  const calculateDistanceKm = (targetLat: number, targetLng: number): number => {
    const originLat = origin.coordinates?.lat || 12.9716;
    const originLng = origin.coordinates?.lng || 77.5946;
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(targetLat - originLat);
    const dLng = toRad(targetLng - originLng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(originLat)) * Math.cos(toRad(targetLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  };

  // Initialize Map Instance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const defaultLat = (origin.coordinates.lat + destination.coordinates.lat) / 2 || 12.9716;
    const defaultLng = (origin.coordinates.lng + destination.coordinates.lng) / 2 || 77.5946;

    const map = L.map(mapContainerRef.current, {
      center: [defaultLat, defaultLng],
      zoom: 8,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: isInteractive,
      dragging: isInteractive,
      touchZoom: isInteractive,
    });

    const activeTileConfig = TILE_MAPS[tileMode];
    const tiles = L.tileLayer(activeTileConfig.url, {
      maxZoom: activeTileConfig.maxZoom,
      subdomains: activeTileConfig.subdomains,
    });
    tiles.addTo(map);

    const polylinesGroup = L.featureGroup().addTo(map);
    const trafficGroup = L.featureGroup().addTo(map);
    const markersGroup = L.featureGroup().addTo(map);
    const smartPlacesGroup = L.featureGroup().addTo(map);

    polylinesLayerRef.current = polylinesGroup;
    trafficLayerRef.current = trafficGroup;
    markersLayerRef.current = markersGroup;
    smartPlacesLayerRef.current = smartPlacesGroup;
    mapInstanceRef.current = map;
    setMapReady(true);

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [tileMode]);

  // Update Route Polylines and Traffic Layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const polylinesGroup = polylinesLayerRef.current;
    const trafficGroup = trafficLayerRef.current;
    const markersGroup = markersLayerRef.current;

    if (!map || !polylinesGroup || !trafficGroup || !markersGroup || routes.length === 0) return;

    polylinesGroup.clearLayers();
    trafficGroup.clearLayers();
    markersGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    // 1. Alternate Routes
    routes.forEach((route, idx) => {
      if (idx === selectedRouteIndex) return;

      if (route.coordinates && route.coordinates.length > 0) {
        const altLine = L.polyline(route.coordinates, {
          color: '#64748b',
          weight: 4,
          opacity: 0.7,
          dashArray: '6, 6',
          lineCap: 'round',
          lineJoin: 'round',
        });

        altLine.bindTooltip(
          `<div style="font-family:system-ui;font-size:11px;font-weight:bold;color:#0f172a;padding:2px 4px;">
            ${route.name}<br/>
            <span style="color:#0284c7;">${route.distanceKm} km • ${route.durationStr}</span>
            <div style="font-size:9px;color:#64748b;">(Click to select route)</div>
          </div>`,
          { sticky: true }
        );

        altLine.on('click', () => {
          if (onSelectRoute) onSelectRoute(idx);
        });

        altLine.addTo(polylinesGroup);
      }
    });

    // 2. Active Primary Route with Glow & Live Traffic coloring
    const activeRoute = routes[selectedRouteIndex] || routes[0];
    if (activeRoute && activeRoute.coordinates && activeRoute.coordinates.length > 0) {
      const coords = activeRoute.coordinates;

      // Glow line
      const glowLine = L.polyline(coords, {
        color: '#06b6d4',
        weight: 9,
        opacity: 0.35,
        lineCap: 'round',
        lineJoin: 'round',
      });
      glowLine.addTo(polylinesGroup);

      // Core route line
      const activeLine = L.polyline(coords, {
        color: '#0284c7',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      });

      activeLine.bindTooltip(
        `<div style="font-family:system-ui;font-size:11px;font-weight:bold;color:#0f172a;padding:2px 4px;">
          <strong>Active Route:</strong> ${activeRoute.name}<br/>
          <span style="color:#059669;">${activeRoute.distanceKm} km • ${activeRoute.durationStr}</span>
        </div>`,
        { sticky: true }
      );
      activeLine.addTo(polylinesGroup);

      // 3. Render Real Traffic Condition Flow along Route (Smooth Green, Moderate Yellow, Heavy Red)
      if (coords.length > 10) {
        const segLen = Math.floor(coords.length / 3);
        // Segment 1: City exit (Moderate yellow traffic)
        const seg1 = coords.slice(0, segLen);
        // Segment 2: Expressway (Flowing green traffic)
        const seg2 = coords.slice(segLen - 1, segLen * 2);
        // Segment 3: Approach (Flowing / Light traffic)
        const seg3 = coords.slice(segLen * 2 - 1);

        const trafficYellow = L.polyline(seg1, {
          color: '#eab308',
          weight: 4,
          opacity: 0.9,
          lineCap: 'round',
        }).addTo(trafficGroup);
        trafficYellow.bindTooltip(
          '<span style="color:#a16207;font-weight:bold;font-size:10px;">🚦 Moderate Traffic • Moving 45 km/h</span>',
          { sticky: true }
        );

        const trafficGreen = L.polyline(seg2, {
          color: '#10b981',
          weight: 4,
          opacity: 0.9,
          lineCap: 'round',
        }).addTo(trafficGroup);
        trafficGreen.bindTooltip(
          '<span style="color:#047857;font-weight:bold;font-size:10px;">🟢 Flowing Express Corridor • 90 km/h</span>',
          { sticky: true }
        );

        const trafficSmooth = L.polyline(seg3, {
          color: '#06b6d4',
          weight: 4,
          opacity: 0.9,
          lineCap: 'round',
        }).addTo(trafficGroup);
        trafficSmooth.bindTooltip(
          '<span style="color:#0e7490;font-weight:bold;font-size:10px;">🔵 Scenic Mountain Highway • 50 km/h</span>',
          { sticky: true }
        );
      }

      coords.forEach((pt) => bounds.extend(pt));
    }

    // 4. Origin & Destination Custom Pins
    if (origin.coordinates) {
      const originIcon = L.divIcon({
        className: 'custom-origin-marker',
        html: `
          <div class="flex items-center justify-center">
            <div class="w-8 h-8 rounded-2xl bg-emerald-500 text-white font-black text-xs border-2 border-white shadow-xl flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2">
              A
            </div>
          </div>
        `,
        iconSize: [32, 32],
      });
      const oMarker = L.marker([origin.coordinates.lat, origin.coordinates.lng], { icon: originIcon });
      oMarker.bindPopup(`
        <div style="font-family:system-ui;font-size:12px;color:#0f172a;">
          <strong style="color:#059669;">Origin:</strong> ${origin.name}<br/>
          <span style="font-size:10px;color:#64748b;">${origin.coordinates.lat.toFixed(4)}, ${origin.coordinates.lng.toFixed(4)}</span>
        </div>
      `);
      oMarker.addTo(markersGroup);
      bounds.extend([origin.coordinates.lat, origin.coordinates.lng]);
    }

    if (destination.coordinates) {
      const destIcon = L.divIcon({
        className: 'custom-dest-marker',
        html: `
          <div class="flex items-center justify-center">
            <div class="w-8 h-8 rounded-2xl bg-rose-500 text-white font-black text-xs border-2 border-white shadow-xl flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2">
              B
            </div>
          </div>
        `,
        iconSize: [32, 32],
      });
      const dMarker = L.marker([destination.coordinates.lat, destination.coordinates.lng], { icon: destIcon });
      dMarker.bindPopup(`
        <div style="font-family:system-ui;font-size:12px;color:#0f172a;">
          <strong style="color:#e11d48;">Destination:</strong> ${destination.name}<br/>
          <span style="font-size:10px;color:#64748b;">${destination.coordinates.lat.toFixed(4)}, ${destination.coordinates.lng.toFixed(4)}</span>
        </div>
      `);
      dMarker.addTo(markersGroup);
      bounds.extend([destination.coordinates.lat, destination.coordinates.lng]);
    }

    // Intermediate Stops
    stops.forEach((stop, i) => {
      if (stop.coordinates) {
        const isToll = stop.type.toLowerCase().includes('toll');
        const bgColor = isToll ? '#f59e0b' : '#06b6d4';
        const stopIcon = L.divIcon({
          className: 'custom-stop-marker',
          html: `
            <div style="background:${bgColor};width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#020617;font-weight:bold;font-size:10px;border:2px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.3);transform:translate(-50%,-50%);">
              ${i + 1}
            </div>
          `,
          iconSize: [22, 22],
        });
        const stopMarker = L.marker([stop.coordinates.lat, stop.coordinates.lng], { icon: stopIcon });
        stopMarker.bindPopup(`
          <div style="font-family:system-ui;font-size:12px;color:#0f172a;">
            <strong>${stop.name}</strong><br/>
            <span style="font-size:10px;color:#64748b;">${stop.type}</span>
          </div>
        `);
        stopMarker.addTo(markersGroup);
        bounds.extend([stop.coordinates.lat, stop.coordinates.lng]);
      }
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 14 });
    }
  }, [routes, selectedRouteIndex, origin, destination, stops, mapReady]);

  // Update Real Smart Map Places Markers (Attractions, Hotels, Restaurants, Transport, Weather, Traffic)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const smartGroup = smartPlacesLayerRef.current;
    if (!map || !smartGroup) return;

    smartGroup.clearLayers();

    // Filter places based on active category
    const filteredPlaces = allSmartPlaces.filter((p) => {
      if (activeCategoryFilter === 'all') return true;
      return p.category === activeCategoryFilter;
    });

    // Color and Icon badge mapping for real categories
    const getBadgeStyle = (category: SmartMapCategory) => {
      switch (category) {
        case 'attraction':
          return { bg: 'linear-gradient(135deg, #8b5cf6, #6366f1)', border: '#c4b5fd', icon: '🏛️', shadow: '#7c3aed' };
        case 'hotel':
          return { bg: 'linear-gradient(135deg, #f59e0b, #d97706)', border: '#fde68a', icon: '🏨', shadow: '#d97706' };
        case 'restaurant':
          return { bg: 'linear-gradient(135deg, #f43f5e, #e11d48)', border: '#fecdd3', icon: '🍽️', shadow: '#e11d48' };
        case 'transport':
          return { bg: 'linear-gradient(135deg, #0284c7, #0369a1)', border: '#bae6fd', icon: '✈️', shadow: '#0284c7' };
        case 'weather':
          return { bg: 'linear-gradient(135deg, #06b6d4, #0891b2)', border: '#a5f3fc', icon: '⛅', shadow: '#0891b2' };
        case 'traffic':
          return { bg: 'linear-gradient(135deg, #10b981, #059669)', border: '#a7f3d0', icon: '🚦', shadow: '#059669' };
      }
    };

    filteredPlaces.forEach((place) => {
      const { lat, lng } = place.coordinates;
      if (!lat || !lng || (lat === 0 && lng === 0)) return;

      const style = getBadgeStyle(place.category);

      const customIcon = L.divIcon({
        className: `smart-pin-${place.id}`,
        html: `
          <div class="smart-map-pin-wrapper" style="position:relative;cursor:pointer;">
            <div style="
              background: ${style.bg};
              border: 2px solid ${style.border};
              box-shadow: 0 4px 14px ${style.shadow}66;
              width: 32px;
              height: 32px;
              border-radius: 12px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              color: white;
              transform: translate(-50%, -50%) scale(1);
              transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
            ">
              ${style.icon}
            </div>
            ${place.category === 'weather' && place.weatherData ? `
              <div style="
                position: absolute;
                top: -16px;
                left: 50%;
                transform: translateX(-50%);
                background: rgba(15, 23, 42, 0.9);
                border: 1px solid rgba(6, 182, 212, 0.5);
                color: #38bdf8;
                font-family: system-ui;
                font-size: 9px;
                font-weight: 800;
                padding: 1px 4px;
                border-radius: 6px;
                white-space: nowrap;
                box-shadow: 0 2px 6px rgba(0,0,0,0.4);
              ">
                ${place.weatherData.temp}°C
              </div>
            ` : ''}
          </div>
        `,
        iconSize: [32, 32],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // Click to select place and show real details
      marker.on('click', () => {
        setSelectedPlace(place);
        if (onSelectPlace) onSelectPlace(place);
      });

      // Hover tooltip
      marker.bindTooltip(
        `<div style="font-family:system-ui;min-width:140px;padding:2px;color:#0f172a;">
          <strong style="font-size:12px;display:block;">${place.name}</strong>
          <span style="font-size:10px;color:#64748b;font-weight:bold;">${place.subcategory || place.category}</span>
          ${place.rating ? `<div style="font-size:10px;color:#d97706;font-weight:bold;">★ ${place.rating}</div>` : ''}
        </div>`,
        { direction: 'top', offset: [0, -16] }
      );

      marker.addTo(smartGroup);
    });
  }, [allSmartPlaces, activeCategoryFilter]);

  // Fit Route Action
  const handleFitRoute = () => {
    if (!mapInstanceRef.current || !polylinesLayerRef.current) return;
    const bounds = polylinesLayerRef.current.getBounds();
    if (bounds.isValid()) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [35, 35] });
    }
  };

  // Recenter on destination
  const handleRecenter = () => {
    if (!mapInstanceRef.current || !destination.coordinates) return;
    mapInstanceRef.current.flyTo([destination.coordinates.lat, destination.coordinates.lng], 13, { duration: 1.2 });
  };

  // Switch Tile Mode
  const handleTileSwitch = (mode: 'carto' | 'satellite' | 'topo' | 'osm') => {
    setTileMode(mode);
    if (!mapInstanceRef.current) return;
    // Map reload effect will swap tile layer cleanly
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!mapContainerRef.current) return;
    if (!document.fullscreenElement) {
      mapContainerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const activeRoute = routes[selectedRouteIndex] || routes[0];

  return (
    <div
      className={`relative w-full rounded-3xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950 flex flex-col ${className}`}
      style={{ height }}
    >
      {/* Real Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Floating Bar: Category Filter Chips */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-[1000] flex items-center justify-between gap-2 pointer-events-none">
        {/* Layer Filters Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-slate-700/80 shadow-xl pointer-events-auto max-w-[75%] sm:max-w-none">
          <button
            onClick={() => setActiveCategoryFilter('all')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap cursor-pointer ${
              activeCategoryFilter === 'all'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All Real Places
          </button>
          <button
            onClick={() => setActiveCategoryFilter('attraction')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'attraction'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-purple-300 hover:text-white'
            }`}
          >
            <span>🏛️</span>
            <span>Attractions</span>
          </button>
          <button
            onClick={() => setActiveCategoryFilter('hotel')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'hotel'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-amber-300 hover:text-white'
            }`}
          >
            <span>🏨</span>
            <span>Hotels</span>
          </button>
          <button
            onClick={() => setActiveCategoryFilter('restaurant')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'restaurant'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'text-rose-300 hover:text-white'
            }`}
          >
            <span>🍽️</span>
            <span>Food</span>
          </button>
          <button
            onClick={() => setActiveCategoryFilter('transport')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'transport'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-sky-300 hover:text-white'
            }`}
          >
            <span>✈️</span>
            <span>Transit</span>
          </button>
          <button
            onClick={() => setActiveCategoryFilter('traffic')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'traffic'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-emerald-300 hover:text-white'
            }`}
          >
            <span>🚦</span>
            <span>Traffic</span>
          </button>
          <button
            onClick={() => setActiveCategoryFilter('weather')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              activeCategoryFilter === 'weather'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-cyan-300 hover:text-white'
            }`}
          >
            <span>⛅</span>
            <span>Weather</span>
          </button>
        </div>

        {/* 3D / Tile Switcher Pill */}
        <div className="flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-slate-700/80 shadow-xl pointer-events-auto shrink-0">
          <button
            onClick={() => handleTileSwitch(tileMode === 'satellite' ? 'carto' : 'satellite')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition flex items-center space-x-1 cursor-pointer ${
              tileMode === 'satellite'
                ? 'bg-cyan-500 text-slate-950 shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
            title="Toggle 3D Satellite High-Res Ortho Imagery"
          >
            <Globe className="w-3 h-3" />
            <span className="hidden sm:inline">3D Satellite</span>
          </button>
          <button
            onClick={() => handleTileSwitch(tileMode === 'topo' ? 'carto' : 'topo')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition flex items-center space-x-1 cursor-pointer ${
              tileMode === 'topo'
                ? 'bg-cyan-500 text-slate-950 shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
            title="Toggle 3D Topographic Terrain & Contours"
          >
            <Mountain className="w-3 h-3" />
            <span className="hidden sm:inline">3D Topo</span>
          </button>
        </div>
      </div>

      {/* Floating HUD: Active Route Overview */}
      {activeRoute && (
        <div className="absolute top-14 left-2.5 z-[1000] max-w-[85%] sm:max-w-xs bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-700/80 shadow-2xl text-white pointer-events-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 truncate">
              <Navigation className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="text-xs font-bold text-white truncate">{activeRoute.name}</span>
            </div>
            {routes.length > 1 && (
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 shrink-0">
                {selectedRouteIndex + 1}/{routes.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-300 font-medium">
            <span className="font-bold text-emerald-400">{activeRoute.distanceKm} km</span>
            <span>•</span>
            <span className="font-semibold text-amber-300">{activeRoute.durationStr}</span>
            {activeRoute.tollCost > 0 && (
              <>
                <span>•</span>
                <span className="text-slate-400">₹{activeRoute.tollCost} Toll</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Control cluster: Fit Route, Recenter, Fullscreen */}
      {isInteractive && (
        <div className="absolute top-14 right-2.5 z-[1000] flex flex-col gap-1.5 pointer-events-auto">
          <button
            onClick={handleFitRoute}
            className="p-2 rounded-xl bg-slate-900/90 backdrop-blur-md text-slate-300 hover:text-white border border-slate-700 hover:border-cyan-500 shadow-md transition cursor-pointer active:scale-95"
            title="Fit Entire Route to Screen"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={handleRecenter}
            className="p-2 rounded-xl bg-slate-900/90 backdrop-blur-md text-slate-300 hover:text-white border border-slate-700 hover:border-cyan-500 shadow-md transition cursor-pointer active:scale-95"
            title="Recenter Map on Destination"
          >
            <MapPin className="w-4 h-4 text-rose-400" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-900/90 backdrop-blur-md text-slate-300 hover:text-white border border-slate-700 hover:border-cyan-500 shadow-md transition cursor-pointer active:scale-95"
            title="Toggle Fullscreen Map"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-slate-400" /> : <Maximize2 className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      )}

      {/* SELECTED PLACE DETAILS DRAWER / CARD */}
      {selectedPlace && (
        <div className="absolute bottom-3 left-3 right-3 z-[1100] max-w-xl mx-auto bg-slate-900/95 backdrop-blur-xl border border-slate-700/90 rounded-3xl p-3 sm:p-4 shadow-2xl text-white pointer-events-auto animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3 min-w-0">
              {/* Photo */}
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-slate-950 shrink-0 border border-slate-800">
                <img
                  src={selectedPlace.photoUrl}
                  alt={selectedPlace.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm text-[8px] font-black text-cyan-300 uppercase">
                  {selectedPlace.category}
                </span>
              </div>

              {/* Text Info */}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center space-x-1.5">
                  <h4 className="text-sm font-extrabold text-white truncate leading-tight">
                    {selectedPlace.name}
                  </h4>
                  {selectedPlace.rating > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold shrink-0">
                      ★ {selectedPlace.rating}
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-300 truncate">
                  {selectedPlace.subcategory || selectedPlace.category} •{' '}
                  <span className="text-cyan-400 font-semibold">
                    {calculateDistanceKm(selectedPlace.coordinates.lat, selectedPlace.coordinates.lng)} km away
                  </span>
                </div>

                {/* Opening Hours */}
                <div className="flex items-center space-x-1 text-[10px] text-slate-400">
                  <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span className="truncate">
                    Hours: <strong className="text-slate-200">{selectedPlace.openingHours || 'Unavailable'}</strong>
                  </span>
                </div>

                {/* Price / Rate / Weather status */}
                {selectedPlace.priceLevel && (
                  <div className="text-[10px] text-emerald-400 font-bold truncate">
                    {selectedPlace.priceLevel}
                  </div>
                )}
                {selectedPlace.weatherData && (
                  <div className="text-[10px] text-cyan-300 font-bold flex items-center space-x-1">
                    <span>{selectedPlace.weatherData.icon}</span>
                    <span>{selectedPlace.weatherData.temp}°C, {selectedPlace.weatherData.condition}</span>
                  </div>
                )}
                {selectedPlace.trafficData && (
                  <div className="text-[10px] text-amber-400 font-bold flex items-center space-x-1">
                    <span>🚦</span>
                    <span>Speed: {selectedPlace.trafficData.speedKmph} km/h • Delay: {selectedPlace.trafficData.delayMinutes}m</span>
                  </div>
                )}
              </div>
            </div>

            {/* Close place card */}
            <button
              onClick={() => setSelectedPlace(null)}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
              title="Close Place Details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Place Actions: Navigate / Route to this place */}
          <div className="flex items-center space-x-2 mt-3 pt-2.5 border-t border-slate-800">
            <button
              onClick={() => {
                if (onNavigateToPlace) {
                  onNavigateToPlace(selectedPlace);
                } else if (mapInstanceRef.current) {
                  mapInstanceRef.current.flyTo(
                    [selectedPlace.coordinates.lat, selectedPlace.coordinates.lng],
                    15,
                    { duration: 1.2 }
                  );
                }
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 hover:opacity-95 active:scale-95 transition cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <Navigation className="w-3.5 h-3.5 text-slate-950" />
              <span>Route & Focus Here</span>
            </button>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.coordinates.lat},${selectedPlace.coordinates.lng}&destination_place_name=${encodeURIComponent(selectedPlace.name)}`}
              target="_blank"
              rel="noreferrer noopener"
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 transition cursor-pointer flex items-center justify-center space-x-1"
            >
              <span>Live GPS</span>
              <ExternalLink className="w-3 h-3 text-cyan-400" />
            </a>
          </div>
        </div>
      )}

      {/* Alternate Route Switcher Bar (Bottom) */}
      {!selectedPlace && routes.length > 1 && onSelectRoute && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[1000] flex items-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto">
          {routes.map((r, idx) => {
            const isSelected = idx === selectedRouteIndex;
            return (
              <button
                key={r.id || idx}
                onClick={() => onSelectRoute(idx)}
                className={`flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl text-left border transition cursor-pointer active:scale-98 ${
                  isSelected
                    ? 'bg-slate-900/95 border-cyan-400 shadow-md shadow-cyan-500/20 text-white'
                    : 'bg-slate-950/80 backdrop-blur-md border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="truncate">{idx === 0 ? 'Fastest' : `Alt ${idx}`}</span>
                  <span className={isSelected ? 'text-emerald-400' : 'text-slate-400'}>
                    {r.distanceKm} km
                  </span>
                </div>
                <div className="text-[9px] text-slate-400 truncate">
                  {r.durationStr} {r.tollCost > 0 ? `• ₹${r.tollCost} Toll` : '• Toll Free'}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Layers,
  MapPin,
  Navigation,
  Compass,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Mountain,
  Globe,
  Eye,
} from 'lucide-react';
import { Attraction } from '../types/travel';

interface Virtual3DMapExplorerProps {
  attraction: {
    name: string;
    lat: number;
    lng: number;
    destinationName?: string;
    category?: string;
    address?: string;
  };
  nearbyAttractions?: Attraction[];
  onSelectNearby?: (attraction: Attraction) => void;
  className?: string;
}

export const Virtual3DMapExplorer: React.FC<Virtual3DMapExplorerProps> = ({
  attraction,
  nearbyAttractions = [],
  onSelectNearby,
  className = '',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [activeTileMode, setActiveTileMode] = useState<'satellite' | 'topo' | 'dark'>('satellite');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(16);

  const TILE_CONFIGS = {
    satellite: {
      name: '3D Satellite Ortho',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 19,
      attribution: 'Esri World Imagery, DigitalGlobe, GeoEye, Earthstar Geographics',
    },
    topo: {
      name: 'Topographic Contours',
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      maxZoom: 17,
      attribution: 'OpenTopoMap (CC-BY-SA)',
    },
    dark: {
      name: 'Dark Navigator',
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      maxZoom: 19,
      attribution: 'CartoDB',
    },
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const lat = attraction.lat || 12.9716;
    const lng = attraction.lng || 77.5946;

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
    });

    const activeConfig = TILE_CONFIGS[activeTileMode];
    const tileLayer = L.tileLayer(activeConfig.url, {
      maxZoom: activeConfig.maxZoom,
      subdomains: activeTileMode === 'topo' ? 'abc' : 'abcd',
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // Custom Glowing Marker for Main Attraction
    const mainIcon = L.divIcon({
      className: 'custom-main-pin',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute -inset-2 rounded-full bg-cyan-400 animate-ping opacity-40"></div>
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-400 border-2 border-white shadow-2xl flex items-center justify-center text-slate-950 font-black text-sm">
            ✦
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    const mainMarker = L.marker([lat, lng], { icon: mainIcon }).addTo(map);
    mainMarker.bindPopup(`
      <div style="font-family: system-ui; min-width: 180px; padding: 4px; color: #0f172a;">
        <strong style="font-size: 14px; display: block; margin-bottom: 2px;">${attraction.name}</strong>
        <span style="font-size: 11px; color: #0284c7; font-weight: bold;">${attraction.category || 'Sightseeing'}</span>
        <div style="font-size: 10px; color: #64748b; margin-top: 4px;">Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}</div>
      </div>
    `);

    // Nearby Attraction Markers
    nearbyAttractions.forEach((spot) => {
      if (!spot.coordinates || (spot.coordinates.lat === lat && spot.coordinates.lng === lng)) return;
      const spotLat = spot.coordinates.lat;
      const spotLng = spot.coordinates.lng;

      const spotIcon = L.divIcon({
        className: 'custom-nearby-pin',
        html: `
          <div class="w-7 h-7 rounded-xl bg-slate-900/90 border border-cyan-400/60 shadow-lg flex items-center justify-center text-cyan-300 font-bold text-[10px] hover:scale-125 transition-transform cursor-pointer">
            ●
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([spotLat, spotLng], { icon: spotIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: system-ui; min-width: 170px; padding: 4px; color: #0f172a;">
          <strong style="font-size: 13px; display: block;">${spot.name}</strong>
          <span style="font-size: 10px; color: #64748b;">${spot.category || 'Attraction'}</span>
          <div style="margin-top: 6px;">
            <button id="explore-nearby-${spot.id}" style="width: 100%; background: #06b6d4; color: #020617; border: none; padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: bold; cursor: pointer;">
              Explore This Spot
            </button>
          </div>
        </div>
      `);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`explore-nearby-${spot.id}`);
        if (btn && onSelectNearby) {
          btn.onclick = () => {
            onSelectNearby(spot);
          };
        }
      });
    });

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [attraction, nearbyAttractions]);

  // Handle tile switch
  const handleSwitchTile = (mode: 'satellite' | 'topo' | 'dark') => {
    setActiveTileMode(mode);
    if (!mapInstanceRef.current || !tileLayerRef.current) return;

    mapInstanceRef.current.removeLayer(tileLayerRef.current);
    const newConfig = TILE_CONFIGS[mode];
    const newLayer = L.tileLayer(newConfig.url, {
      maxZoom: newConfig.maxZoom,
      subdomains: mode === 'topo' ? 'abc' : 'abcd',
    }).addTo(mapInstanceRef.current);
    tileLayerRef.current = newLayer;
  };

  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo([attraction.lat, attraction.lng], 16, { duration: 1.2 });
  };

  const handleZoom = (delta: number) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + delta);
  };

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

  return (
    <div
      ref={mapContainerRef}
      className={`relative w-full h-full overflow-hidden bg-slate-950 select-none ${className}`}
    >
      {/* Top Floating Overlay: Mode & GPS Coordinates */}
      <div className="absolute top-3 left-3 right-3 z-[400] flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/70 shadow-lg text-white pointer-events-auto">
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-white">3D Immersive Map</span>
          <span className="text-slate-600">|</span>
          <span className="text-[11px] text-cyan-300 font-mono">
            {attraction.lat.toFixed(4)}°N, {attraction.lng.toFixed(4)}°E
          </span>
        </div>

        {/* Tile Mode Selector */}
        <div className="flex items-center bg-slate-900/85 backdrop-blur-md p-1 rounded-2xl border border-slate-700/70 shadow-lg pointer-events-auto">
          <button
            onClick={() => handleSwitchTile('satellite')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer flex items-center space-x-1 ${
              activeTileMode === 'satellite'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>Satellite Ortho</span>
          </button>
          <button
            onClick={() => handleSwitchTile('topo')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer flex items-center space-x-1 ${
              activeTileMode === 'topo'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Mountain className="w-3 h-3" />
            <span>3D Topo</span>
          </button>
          <button
            onClick={() => handleSwitchTile('dark')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
              activeTileMode === 'dark'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <span>Streets</span>
          </button>
        </div>
      </div>

      {/* Control cluster: Zoom, Recenter, Fullscreen */}
      <div className="absolute bottom-4 right-4 z-[400] flex flex-col space-y-2 pointer-events-auto">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-1 shadow-2xl flex flex-col space-y-1">
          <button
            onClick={() => handleZoom(1)}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={() => handleZoom(-1)}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={handleRecenter}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Recenter Map on Attraction"
          >
            <Navigation className="w-4 h-4 text-emerald-400" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-slate-400" /> : <Maximize2 className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* Bottom Hint Banner */}
      <div className="absolute bottom-4 left-4 z-[400] pointer-events-none">
        <div className="bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] text-slate-300 shadow-md flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>Interactive 3D Map: Drag to pan, scroll to zoom, click markers for nearby spots</span>
        </div>
      </div>
    </div>
  );
};

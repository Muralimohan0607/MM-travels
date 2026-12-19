import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  AlertCircle,
  HelpCircle,
  Eye,
} from 'lucide-react';

interface Photosphere360ViewerProps {
  imageUrl: string;
  credit?: string;
  placeName: string;
  initialHeading?: number;
  initialPitch?: number;
  className?: string;
  onUnavailable?: () => void;
}

export const Photosphere360Viewer: React.FC<Photosphere360ViewerProps> = ({
  imageUrl,
  credit,
  placeName,
  initialHeading = 0,
  initialPitch = 0,
  className = '',
  onUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [headingDegrees, setHeadingDegrees] = useState(initialHeading);
  const [pitchDegrees, setPitchDegrees] = useState(initialPitch);
  const [fov, setFov] = useState(75);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // References to keep Three.js state between renders
  const stateRef = useRef({
    lon: initialHeading,
    lat: initialPitch,
    phi: 0,
    theta: 0,
    isUserInteracting: false,
    onPointerDownPointerX: 0,
    onPointerDownPointerY: 0,
    onPointerDownLon: 0,
    onPointerDownLat: 0,
    autoRotateSpeed: 0.05,
    camera: null as THREE.PerspectiveCamera | null,
    renderer: null as THREE.WebGLRenderer | null,
    scene: null as THREE.Scene | null,
    animationFrameId: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setIsLoading(true);
    setLoadError(false);

    // 1. Scene setup
    const scene = new THREE.Scene();
    stateRef.current.scene = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(75, width / height, 1, 1100);
    stateRef.current.camera = camera;

    // 3. Renderer setup
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);
      stateRef.current.renderer = renderer;
    } catch (e) {
      console.warn('WebGL init failed for 360 viewer:', e);
      setLoadError(true);
      setIsLoading(false);
      if (onUnavailable) onUnavailable();
      return;
    }

    // 4. Inverted Sphere geometry for 360 equirectangular texture
    const geometry = new THREE.SphereGeometry(500, 60, 40);
    // Invert the geometry on the x-axis so that all faces face inward
    geometry.scale(-1, 1, 1);

    // 5. Texture Loader
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    textureLoader.load(
      imageUrl,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({ map: texture });
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
        setIsLoading(false);
      },
      undefined,
      (err) => {
        console.warn('Could not load 360 photosphere texture:', err);
        setLoadError(true);
        setIsLoading(false);
        if (onUnavailable) onUnavailable();
      }
    );

    // 6. Animation loop
    const animate = () => {
      stateRef.current.animationFrameId = requestAnimationFrame(animate);

      if (!stateRef.current.isUserInteracting && isAutoRotate) {
        stateRef.current.lon += stateRef.current.autoRotateSpeed;
      }

      stateRef.current.lat = Math.max(-85, Math.min(85, stateRef.current.lat));
      const phi = THREE.MathUtils.degToRad(90 - stateRef.current.lat);
      const theta = THREE.MathUtils.degToRad(stateRef.current.lon);

      const x = 500 * Math.sin(phi) * Math.cos(theta);
      const y = 500 * Math.cos(phi);
      const z = 500 * Math.sin(phi) * Math.sin(theta);

      camera.lookAt(x, y, z);
      renderer.render(scene, camera);

      // Normalize heading for compass indicator
      const normalizedHeading = ((stateRef.current.lon % 360) + 360) % 360;
      setHeadingDegrees(Math.round(normalizedHeading));
      setPitchDegrees(Math.round(stateRef.current.lat));
    };

    animate();

    // 7. Resize Observer
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(stateRef.current.animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      geometry.dispose();
    };
  }, [imageUrl, isAutoRotate]);

  // Pointer and Touch drag event listeners
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    stateRef.current.isUserInteracting = true;
    stateRef.current.onPointerDownPointerX = event.clientX;
    stateRef.current.onPointerDownPointerY = event.clientY;
    stateRef.current.onPointerDownLon = stateRef.current.lon;
    stateRef.current.onPointerDownLat = stateRef.current.lat;

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.isUserInteracting) return;
      stateRef.current.lon =
        (stateRef.current.onPointerDownPointerX - e.clientX) * 0.15 +
        stateRef.current.onPointerDownLon;
      stateRef.current.lat =
        (e.clientY - stateRef.current.onPointerDownPointerY) * 0.15 +
        stateRef.current.onPointerDownLat;
    };

    const onPointerUp = () => {
      stateRef.current.isUserInteracting = false;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const onWheel = (event: React.WheelEvent) => {
    event.preventDefault();
    if (!stateRef.current.camera) return;
    const newFov = Math.max(30, Math.min(100, stateRef.current.camera.fov + event.deltaY * 0.05));
    stateRef.current.camera.fov = newFov;
    stateRef.current.camera.updateProjectionMatrix();
    setFov(Math.round(newFov));
  };

  const handleZoom = (delta: number) => {
    if (!stateRef.current.camera) return;
    const newFov = Math.max(30, Math.min(100, stateRef.current.camera.fov + delta));
    stateRef.current.camera.fov = newFov;
    stateRef.current.camera.updateProjectionMatrix();
    setFov(Math.round(newFov));
  };

  const handleReset = () => {
    stateRef.current.lon = initialHeading;
    stateRef.current.lat = initialPitch;
    if (stateRef.current.camera) {
      stateRef.current.camera.fov = 75;
      stateRef.current.camera.updateProjectionMatrix();
      setFov(75);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const getCompassDirection = (deg: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onWheel={onWheel}
      className={`relative w-full h-full overflow-hidden bg-slate-950 select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-md text-white">
          <div className="w-10 h-10 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mb-3" />
          <p className="text-xs font-bold text-cyan-300 tracking-wide">Loading 360° Photosphere...</p>
          <p className="text-[11px] text-slate-400 mt-1">Calibrating spherical equirectangular perspective</p>
        </div>
      )}

      {/* Error / Unavailable fallback */}
      {loadError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950 text-slate-200 p-6 text-center">
          <AlertCircle className="w-12 h-12 text-amber-400 mb-3" />
          <h3 className="text-base font-bold text-white">Virtual view unavailable</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Authentic 360° spherical imagery could not be resolved for this spot. To maintain high data fidelity, fake 360° imagery is strictly prohibited.
          </p>
        </div>
      )}

      {/* Top Bar: Compass, Heading & Location Overlay */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/60 shadow-lg text-white pointer-events-auto">
          <Compass className="w-4 h-4 text-cyan-400 animate-spin-slow" />
          <span className="text-xs font-bold text-cyan-300">
            {getCompassDirection(headingDegrees)} ({headingDegrees}°)
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-[11px] text-slate-300">Pitch: {pitchDegrees}°</span>
        </div>

        <div className="flex items-center space-x-2 pointer-events-auto">
          <button
            onClick={() => setIsAutoRotate(!isAutoRotate)}
            className={`p-2 rounded-xl backdrop-blur-md border text-xs font-bold transition flex items-center space-x-1 cursor-pointer ${
              isAutoRotate
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white'
            }`}
            title={isAutoRotate ? 'Pause 360 Auto-Rotation' : 'Start 360 Auto-Rotation'}
          >
            {isAutoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span className="text-[10px] hidden sm:inline">360° Auto-Tour</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom Floating Control Cluster */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col space-y-2 pointer-events-auto">
        <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-2xl p-1 shadow-2xl flex flex-col space-y-1">
          <button
            onClick={() => handleZoom(-10)}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={() => handleZoom(10)}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4 text-cyan-400" />
          </button>
          <button
            onClick={handleReset}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition active:scale-95 cursor-pointer"
            title="Reset Perspective"
          >
            <RotateCcw className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>
      </div>

      {/* Bottom Info / Credit Banner */}
      <div className="absolute bottom-4 left-4 z-10 pointer-events-none">
        <div className="bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[10px] text-slate-400 shadow-md">
          <span className="text-white font-semibold">360° Photosphere: </span>
          <span>Drag with mouse or finger to look in all directions</span>
          {credit && <span className="text-cyan-400 ml-1.5">• {credit}</span>}
        </div>
      </div>
    </div>
  );
};

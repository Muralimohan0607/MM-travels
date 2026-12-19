import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Compass,
  Navigation,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Eye,
  CheckCircle2,
  Clock,
  Star,
  MapPin,
  Maximize2,
  ArrowRight,
  ArrowLeft,
  X,
  Upload,
  Layers,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { AndroidTopAppBar } from '../components/android/AndroidTopAppBar';
import {
  ARLandmarkRecognitionResult,
  ARNearbyAttraction,
  ARLandmarkItem,
} from '../types/visionAR';
import {
  identifyLandmarkFromCameraFrame,
  SAMPLE_AR_LANDMARKS,
  getNearbyAttractionsForCoordinates,
} from '../utils/visionARService';
import { formatDistance } from '../utils/geoMath';

interface MGVisionARScreenProps {
  initialDestination?: string;
  onBack?: () => void;
  onNavigateTo3DMap?: (destinationName: string) => void;
  onShowMessage?: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const MGVisionARScreen: React.FC<MGVisionARScreenProps> = ({
  initialDestination = 'Coorg (Kodagu)',
  onBack,
  onNavigateTo3DMap,
  onShowMessage,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isScanning, setIsScanning] = useState(false);
  const [autoScanEnabled, setAutoScanEnabled] = useState(false);

  // Device orientation / heading state (compass)
  const [compassHeading, setCompassHeading] = useState<number>(45);

  // User GPS position
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Recognition Results
  const [recognitionResult, setRecognitionResult] = useState<ARLandmarkRecognitionResult | null>(null);
  const [selectedNearbyAttraction, setSelectedNearbyAttraction] = useState<ARNearbyAttraction | null>(null);
  const [showNearbyDrawer, setShowNearbyDrawer] = useState(true);

  // Demo / Sample test image mode (for desktop or when camera is offline)
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);

  // 1. Get User Geolocation for authentic distances & directional bearings
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // Default to destination reference if permission denied
          setUserCoords({ lat: 12.4244, lng: 75.7382 }); // Coorg
        },
        { timeout: 8000 }
      );
    }
  }, []);

  // 2. Listen to Device Orientation for real-time AR compass ribbon
  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha === 'number') {
        // alpha represents compass direction on mobile devices (0 - 360)
        const heading = (e as any).webkitCompassHeading ?? (360 - e.alpha);
        setCompassHeading(Math.round(heading) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, []);

  // 3. Initialize Camera Stream
  const startCamera = useCallback(async () => {
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setCameraStream(stream);
      setHasCameraPermission(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: any) {
      console.warn('[MG Vision AR] Camera access declined or not supported:', err);
      setHasCameraPermission(false);
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [startCamera]);

  // Flip camera front/back
  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // 4. Capture Frame & Execute Landmark Identification
  const handleIdentifyCurrentFrame = async (customImageUrl?: string) => {
    if (isScanning) return;
    setIsScanning(true);

    try {
      let base64Image = '';

      if (customImageUrl) {
        // Convert image URL to base64
        const resp = await fetch(customImageUrl);
        const blob = await resp.blob();
        base64Image = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      } else if (videoRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          base64Image = canvas.toDataURL('image/jpeg', 0.85);
        }
      }

      if (!base64Image) {
        throw new Error('Unable to capture camera frame');
      }

      const result = await identifyLandmarkFromCameraFrame(
        base64Image,
        userCoords || undefined,
        initialDestination
      );

      setRecognitionResult(result);

      if (result.identified && result.landmark) {
        if (onShowMessage) {
          onShowMessage(`Identified: ${result.landmark.name}`, 'success');
        }
      } else {
        if (onShowMessage) {
          onShowMessage('Unable to identify landmark with high certainty', 'info');
        }
      }
    } catch (err: any) {
      console.error('[MG Vision AR] Recognition failed:', err);
      setRecognitionResult({
        identified: false,
        confidence: 0,
        reason: 'Unable to identify',
        nearbyAttractions: getNearbyAttractionsForCoordinates(
          userCoords?.lat || 12.4244,
          userCoords?.lng || 75.7382,
          50,
          6
        ),
        scannedAt: new Date().toISOString(),
      });
    } finally {
      setIsScanning(false);
    }
  };

  // 5. Handle File Upload (Photo from gallery)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setUploadedPreviewUrl(dataUrl);
      setActiveSampleId(null);
      handleIdentifyCurrentFrame(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // Handle Sample selection
  const handleSelectSample = (sample: typeof SAMPLE_AR_LANDMARKS[0]) => {
    setActiveSampleId(sample.id);
    setUploadedPreviewUrl(sample.previewUrl);
    handleIdentifyCurrentFrame(sample.previewUrl);
  };

  // Clear current scan / reset
  const handleResetScan = () => {
    setRecognitionResult(null);
    setSelectedNearbyAttraction(null);
    setUploadedPreviewUrl(null);
    setActiveSampleId(null);
  };

  // 6. Real Nearby Attractions fallback list
  const activeNearbyList =
    recognitionResult?.nearbyAttractions && recognitionResult.nearbyAttractions.length > 0
      ? recognitionResult.nearbyAttractions
      : getNearbyAttractionsForCoordinates(
          userCoords?.lat || 12.4244,
          userCoords?.lng || 75.7382,
          50,
          6
        );

  return (
    <div className="relative w-full h-full min-h-[640px] flex flex-col bg-slate-950 text-white overflow-hidden select-none">
      {/* Top App Bar with back and status */}
      <AndroidTopAppBar
        title="MG Vision AR"
        subtitle="Camera-Based Landmark Recognition"
        showBack={true}
        onBack={onBack}
        actions={
          <div className="flex items-center space-x-1.5">
            <button
              onClick={toggleCameraFacing}
              className="p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              title="Flip Camera (Front/Back)"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <label
              htmlFor="ar-upload-photo"
              className="p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              title="Upload photo to recognize"
            >
              <Upload className="w-4 h-4" />
              <input
                id="ar-upload-photo"
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        }
      />

      {/* VIEWPORT CANVAS / AR CAMERA CONTAINER */}
      <div className="relative flex-1 w-full bg-black overflow-hidden flex items-center justify-center">
        {/* Live Video Feed or Uploaded Test Image */}
        {uploadedPreviewUrl ? (
          <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
            <img
              src={uploadedPreviewUrl}
              alt="Scan Frame"
              className="w-full h-full object-contain"
            />
            {/* Overlay tag */}
            <div className="absolute top-4 left-4 px-2.5 py-1 rounded-xl bg-slate-900/85 backdrop-blur-md text-[10px] font-bold text-cyan-300 border border-slate-700 flex items-center space-x-1.5 shadow-lg">
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Analyzing Frame</span>
            </div>
          </div>
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full h-full object-cover"
          />
        )}

        {/* Hidden Canvas for Frame Capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* AR SCANNER HUD OVERLAY */}
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10">
          {/* Top Compass Heading Ribbon */}
          <div className="flex flex-col items-center space-y-1">
            <div className="px-4 py-1.5 rounded-full bg-slate-900/85 backdrop-blur-md border border-cyan-500/40 shadow-xl flex items-center space-x-3 text-xs font-mono">
              <Compass className="w-4 h-4 text-cyan-400 animate-spin-slow" />
              <span className="font-bold text-white tracking-widest">
                HEADING: <strong className="text-cyan-300">{compassHeading}°</strong>
              </span>
              <span className="text-[10px] text-slate-400">
                {compassHeading >= 337.5 || compassHeading < 22.5 ? 'N' : compassHeading < 67.5 ? 'NE' : compassHeading < 112.5 ? 'E' : compassHeading < 157.5 ? 'SE' : compassHeading < 202.5 ? 'S' : compassHeading < 247.5 ? 'SW' : compassHeading < 292.5 ? 'W' : 'NW'}
              </span>
            </div>
          </div>

          {/* AR Floating Directional Indicators for Nearby Attractions (Visual Compass Pins) */}
          <div className="absolute top-16 left-4 right-4 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar pointer-events-auto pb-1">
            {activeNearbyList.slice(0, 4).map((attraction) => (
              <button
                key={attraction.id}
                onClick={() => setSelectedNearbyAttraction(attraction)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 hover:border-cyan-400 text-white text-[10px] font-bold shadow-lg flex items-center space-x-1.5 shrink-0 transition active:scale-95 cursor-pointer"
              >
                <span className="text-cyan-400 text-xs font-black">{attraction.directionArrow}</span>
                <span className="truncate max-w-[90px]">{attraction.name}</span>
                <span className="text-[9px] text-emerald-400 font-semibold">{attraction.distanceStr}</span>
              </button>
            ))}
          </div>

          {/* Center AR Reticle & Laser Scanning Beam */}
          <div className="relative w-64 h-64 mx-auto my-auto flex items-center justify-center">
            {/* Corner Targeting Brackets */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-400 rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-400 rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-400 rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-400 rounded-br-lg" />

            {/* Center crosshair */}
            <div className="w-12 h-12 rounded-full border border-cyan-400/40 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            </div>

            {/* Animated Laser Scanning Beam when scanning */}
            {isScanning && (
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-lg shadow-cyan-400/80 animate-scan-beam" />
            )}
          </div>

          {/* Bottom HUD Bar: Scanner Controls */}
          <div className="flex items-center justify-between pointer-events-auto">
            <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-slate-300 border border-slate-800">
              ⚡ Multimodal Landmark AI
            </span>

            {/* Reset button if scan active */}
            {(recognitionResult || uploadedPreviewUrl) && (
              <button
                onClick={handleResetScan}
                className="px-3 py-1.5 rounded-xl bg-slate-900/90 text-slate-300 hover:text-white text-xs font-bold border border-slate-700 transition cursor-pointer flex items-center space-x-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset View</span>
              </button>
            )}
          </div>
        </div>

        {/* Camera Permission Alert if Denied */}
        {hasCameraPermission === false && !uploadedPreviewUrl && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center space-y-4 z-20">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <Camera className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Camera Access Required</h3>
              <p className="text-xs text-slate-400 max-w-xs">
                To identify landmarks in augmented reality, grant camera permission or test with our sample landmark frames below.
              </p>
            </div>
            <button
              onClick={startCamera}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/20 transition cursor-pointer"
            >
              Retry Camera Permission
            </button>
          </div>
        )}
      </div>

      {/* SAMPLE TEST FRAMES STRIP (Instant 1-Click Testing on Any Device) */}
      <div className="bg-[#0b1120] border-t border-slate-800/80 px-4 py-2.5 space-y-2 z-20">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>Sample Landmark Test Frames (1-Click Test)</span>
          </span>
          <span className="text-[10px] text-cyan-400 font-semibold">
            {isScanning ? 'Analyzing...' : 'Tap to scan'}
          </span>
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pb-1">
          {SAMPLE_AR_LANDMARKS.map((sample) => (
            <button
              key={sample.id}
              onClick={() => handleSelectSample(sample)}
              className={`p-1.5 rounded-2xl border transition flex items-center space-x-2 shrink-0 cursor-pointer ${
                activeSampleId === sample.id
                  ? 'bg-cyan-950/60 border-cyan-400 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <img
                src={sample.previewUrl}
                alt={sample.name}
                className="w-10 h-10 rounded-xl object-cover"
              />
              <div className="text-left pr-2">
                <p className="text-[11px] font-bold truncate max-w-[120px]">{sample.name}</p>
                <p className="text-[9px] text-slate-400">{sample.destination}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* CAPTURE ACTION BUTTON BAR */}
      <div className="bg-[#0f172a] border-t border-slate-800/80 px-4 py-3 flex items-center justify-around z-20">
        <div className="flex items-center space-x-3 w-full max-w-md mx-auto">
          {/* Main Scan Trigger Button */}
          <button
            id="ar-scan-trigger-btn"
            onClick={() => handleIdentifyCurrentFrame(uploadedPreviewUrl || undefined)}
            disabled={isScanning}
            className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 text-slate-950 font-black text-sm shadow-xl shadow-cyan-500/25 hover:opacity-95 active:scale-95 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
          >
            {isScanning ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                <span>Identifying Landmark...</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 text-slate-950 fill-current" />
                <span>Scan & Identify Landmark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* RECOGNITION RESULT MODAL / SLIDE-UP CARD */}
      {recognitionResult && (
        <div className="absolute bottom-0 inset-x-0 z-30 max-h-[85%] bg-slate-900/98 backdrop-blur-2xl border-t border-slate-700/80 rounded-t-3xl shadow-2xl p-5 overflow-y-auto animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-start justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              <h3 className="text-sm font-black text-white tracking-wide uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>MG Vision AR Landmark Report</span>
              </h3>
            </div>
            <button
              onClick={() => setRecognitionResult(null)}
              className="p-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* IDENTIFIED STATE */}
          {recognitionResult.identified && recognitionResult.landmark ? (
            <div className="mt-4 space-y-4">
              {/* Landmark Identity Banner */}
              <div className="flex items-start space-x-3.5">
                {recognitionResult.landmark.photoUrl && (
                  <img
                    src={recognitionResult.landmark.photoUrl}
                    alt={recognitionResult.landmark.name}
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-700 shrink-0 shadow-md"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center space-x-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-black border border-emerald-500/40">
                      ✓ Confirmed Landmark
                    </span>
                    {recognitionResult.landmark.rating && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                        ★ {recognitionResult.landmark.rating}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-extrabold text-white truncate leading-snug">
                    {recognitionResult.landmark.name}
                  </h2>
                  <p className="text-xs text-slate-300 font-medium">
                    {recognitionResult.landmark.cityOrRegion}, {recognitionResult.landmark.stateOrCountry}
                  </p>
                </div>
              </div>

              {/* Real Distance, Direction & Opening Status Key Facts */}
              <div className="grid grid-cols-3 gap-2 py-2">
                <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Distance</span>
                  <strong className="text-sm font-black text-cyan-300 block mt-0.5">
                    {recognitionResult.landmark.distanceStr || 'Nearby'}
                  </strong>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Direction</span>
                  <strong className="text-sm font-black text-amber-300 block mt-0.5">
                    {recognitionResult.landmark.directionArrow} {recognitionResult.landmark.directionStr || 'Ahead'}
                  </strong>
                </div>

                <div className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Status</span>
                  <strong className="text-xs font-black text-emerald-300 block mt-1 truncate">
                    {recognitionResult.landmark.openingStatus || 'Open Today'}
                  </strong>
                </div>
              </div>

              {/* Short AI Guide */}
              <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 space-y-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Short AI Traveler Guide</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {recognitionResult.landmark.shortAiGuide}
                </p>
                {recognitionResult.landmark.visitingHours && (
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center space-x-1">
                    <Clock className="w-3 h-3 text-cyan-400" />
                    <span>Visiting Hours: <strong className="text-slate-200">{recognitionResult.landmark.visitingHours}</strong></span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2 pt-1">
                {onNavigateTo3DMap && (
                  <button
                    onClick={() => {
                      onNavigateTo3DMap(recognitionResult.landmark?.name || initialDestination);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center space-x-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>View on 3D Smart Map</span>
                  </button>
                )}

                {recognitionResult.landmark.coordinates && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${recognitionResult.landmark.coordinates.lat},${recognitionResult.landmark.coordinates.lng}&destination_place_name=${encodeURIComponent(recognitionResult.landmark.name)}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition cursor-pointer flex items-center justify-center space-x-1"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3 h-3 text-cyan-400" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            /* UNCERTAIN / UNABLE TO IDENTIFY STATE */
            <div className="mt-6 text-center space-y-4 py-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400">
                <AlertCircle className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">Unable to identify</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  No recognized landmark was identified with high confidence in this frame. Point your camera directly at the monument or select one of the test frames below.
                </p>
              </div>
            </div>
          )}

          {/* NEARBY ATTRACTIONS WITH DIRECTIONAL INDICATORS */}
          <div className="mt-6 pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                <span>Nearby Attractions with Directional Indicators</span>
              </h4>
              <span className="text-[10px] text-slate-400">
                {activeNearbyList.length} spots in range
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeNearbyList.map((spot) => (
                <div
                  key={spot.id}
                  onClick={() => setSelectedNearbyAttraction(spot)}
                  className="p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-750 hover:border-cyan-500/50 transition cursor-pointer flex items-center justify-between space-x-3 group"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <img
                      src={spot.photoUrl}
                      alt={spot.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition">
                        {spot.name}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {spot.category} • ★ {spot.rating}
                      </p>
                      <p className="text-[10px] text-cyan-400 font-semibold flex items-center space-x-1">
                        <span className="font-black text-amber-300">{spot.directionArrow}</span>
                        <span>{spot.directionStr} • {spot.distanceStr}</span>
                      </p>
                    </div>
                  </div>

                  <div className="w-7 h-7 rounded-xl bg-slate-700/60 group-hover:bg-cyan-500/20 text-slate-400 group-hover:text-cyan-300 flex items-center justify-center shrink-0 transition">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SELECTED NEARBY ATTRACTION DETAIL MODAL */}
      {selectedNearbyAttraction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-750 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[10px] font-black uppercase">
                  {selectedNearbyAttraction.category}
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {selectedNearbyAttraction.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNearbyAttraction(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <img
              src={selectedNearbyAttraction.photoUrl}
              alt={selectedNearbyAttraction.name}
              className="w-full h-36 rounded-2xl object-cover border border-slate-800"
            />

            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Direction</span>
                <strong className="text-cyan-300 font-bold block mt-0.5">
                  {selectedNearbyAttraction.directionArrow} {selectedNearbyAttraction.directionStr}
                </strong>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Distance</span>
                <strong className="text-emerald-300 font-bold block mt-0.5">
                  {selectedNearbyAttraction.distanceStr}
                </strong>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedNearbyAttraction.tagline || `${selectedNearbyAttraction.name} is a premier attraction located in this region.`}
            </p>

            <div className="flex items-center space-x-2 pt-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedNearbyAttraction.coordinates.lat},${selectedNearbyAttraction.coordinates.lng}&destination_place_name=${encodeURIComponent(selectedNearbyAttraction.name)}`}
                target="_blank"
                rel="noreferrer noopener"
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Navigate in Google Maps</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

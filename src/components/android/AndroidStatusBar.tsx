import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, BatteryMedium, SignalHigh } from 'lucide-react';

interface AndroidStatusBarProps {
  dark?: boolean;
  isOffline?: boolean;
  onOpenShade?: () => void;
  onOpenOfflineHub?: () => void;
}

export const AndroidStatusBar: React.FC<AndroidStatusBarProps> = ({
  dark = true,
  isOffline = false,
  onOpenShade,
  onOpenOfflineHub,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setCurrentTime(`${hours}:${minutes}`);
    };
    update();
    const interval = setInterval(update, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      id="android-status-bar"
      onClick={onOpenShade}
      className={`w-full h-8 px-5 flex items-center justify-between select-none z-50 text-[12px] font-medium tracking-wide cursor-pointer hover:bg-slate-800/40 transition-all ${
        dark ? 'bg-[#0f172a] text-slate-200' : 'bg-white text-slate-800'
      }`}
      title="Tap to pull down Android Notification & Quick Settings Shade"
    >
      {/* Time & Offline status */}
      <div className="flex items-center space-x-2">
        <span className="font-semibold tracking-tight">{currentTime || '10:42'}</span>
        {isOffline && (
          <span
            onClick={(e) => {
              if (onOpenOfflineHub) {
                e.stopPropagation();
                onOpenOfflineHub();
              }
            }}
            className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black border border-amber-500/40 flex items-center gap-1 hover:bg-amber-500/30"
            title="Offline Trip Mode Active"
          >
            <WifiOff className="w-2.5 h-2.5" />
            <span>OFFLINE</span>
          </span>
        )}
      </div>

      {/* Front Camera Cutout Hole on modern Android */}
      <div className="w-3.5 h-3.5 rounded-full bg-black/90 border border-slate-800/90 shadow-inner" />

      {/* Status Icons */}
      <div className="flex items-center space-x-2">
        {isOffline ? (
          <span className="text-[10px] font-bold px-1 py-0.2 rounded bg-amber-500/20 text-amber-400">NO DATA</span>
        ) : (
          <span className="text-[10px] font-bold px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-400">5G</span>
        )}
        <SignalHigh className="w-3.5 h-3.5 opacity-90" />
        {isOffline ? (
          <WifiOff className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Wifi className="w-3.5 h-3.5 opacity-90" />
        )}
        <div className="flex items-center space-x-1">
          <span className="text-[10px] font-bold">92%</span>
          <BatteryMedium className="w-4 h-4 opacity-90" />
        </div>
      </div>
    </div>
  );
};


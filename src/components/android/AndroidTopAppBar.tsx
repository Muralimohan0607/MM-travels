import React from 'react';
import { ArrowLeft, Sparkles, Share2, Heart, Camera } from 'lucide-react';

interface AndroidTopAppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  actions?: React.ReactNode;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onShare?: () => void;
  onOpenVisionAR?: () => void;
}

export const AndroidTopAppBar: React.FC<AndroidTopAppBarProps> = ({
  title,
  subtitle,
  onBack,
  showBack = false,
  actions,
  isFavorite,
  onToggleFavorite,
  onShare,
  onOpenVisionAR,
}) => {
  return (
    <header
      id="android-top-app-bar"
      className="w-full bg-[#0f172a] border-b border-slate-800/80 px-4 py-2.5 flex items-center justify-between z-30 sticky top-0 shadow-sm"
    >
      <div className="flex items-center space-x-3 min-w-0">
        {showBack ? (
          <button
            id="appbar-back-btn"
            onClick={onBack}
            className="p-2 -ml-1 rounded-full text-slate-300 hover:bg-slate-800 active:bg-slate-700 transition cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-600 to-teal-500 flex items-center justify-center text-white font-black text-sm shadow-md">
            MG
          </div>
        )}

        <div className="min-w-0">
          <h1 className="text-base font-bold text-slate-100 tracking-tight truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-slate-400 font-medium truncate leading-none mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-1">
        {onOpenVisionAR && (
          <button
            id="topbar-vision-ar-btn"
            onClick={onOpenVisionAR}
            className="p-2 rounded-full text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 active:bg-cyan-500/20 transition cursor-pointer"
            title="MG Vision AR Camera Mode"
            aria-label="Vision AR Camera"
          >
            <Camera className="w-5 h-5" />
          </button>
        )}
        {onToggleFavorite && (
          <button
            onClick={onToggleFavorite}
            className={`p-2 rounded-full transition cursor-pointer ${
              isFavorite ? 'text-rose-500 bg-rose-500/10' : 'text-slate-400 hover:text-slate-200'
            }`}
            aria-label="Save Destination"
          >
            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
        {onShare && (
          <button
            onClick={onShare}
            className="p-2 rounded-full text-slate-400 hover:text-slate-200 active:bg-slate-800 transition cursor-pointer"
            aria-label="Share"
          >
            <Share2 className="w-5 h-5" />
          </button>
        )}
        {actions}
      </div>
    </header>
  );
};

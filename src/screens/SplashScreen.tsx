import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Compass, Sparkles, ArrowRight } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  onLoginRequest: () => void;
  isLoggedIn: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  onLoginRequest,
  isLoggedIn,
}) => {
  const [loadStatus, setLoadStatus] = useState('Initializing travel engine...');

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setLoadStatus('Loading curated destinations...');
    }, 600);

    const timer2 = setTimeout(() => {
      setLoadStatus('Synchronizing recommendation vectors...');
    }, 1300);

    const timer3 = setTimeout(() => {
      if (isLoggedIn) {
        onComplete();
      } else {
        onLoginRequest();
      }
    }, 1800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [isLoggedIn, onComplete, onLoginRequest]);

  return (
    <div
      id="android-splash-screen"
      className="flex-1 flex flex-col items-center justify-between p-6 bg-gradient-to-b from-[#0b1120] via-[#0f172a] to-[#0b1120] text-slate-100 select-none overflow-hidden"
    >
      <div className="w-full flex justify-end">
        <span className="text-[11px] font-mono text-cyan-400/80 bg-cyan-950/40 px-2.5 py-1 rounded-full border border-cyan-800/40">
          v2.4.0 (Compose M3)
        </span>
      </div>

      <div className="flex flex-col items-center text-center space-y-6 max-w-xs">
        {/* Animated Brand Icon */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="relative"
        >
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-500 via-teal-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30 ring-4 ring-cyan-500/20">
            <Compass className="w-12 h-12 text-white animate-spin-slow" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center text-slate-950 shadow-md">
            <Sparkles className="w-4 h-4 fill-current" />
          </div>
        </motion.div>

        {/* Brand Name & Tagline */}
        <div className="space-y-2">
          <motion.h1
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-3xl font-black tracking-tight text-white"
          >
            MG Travels
          </motion.h1>
          <motion.p
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="text-xs text-slate-300 font-medium leading-relaxed"
          >
            Personalized Travel Recommendations & Real-Time Itinerary Intelligence
          </motion.p>
        </div>

        {/* Loading Indicator */}
        <div className="w-full flex flex-col items-center space-y-2 pt-4">
          <div className="w-8 h-8 border-3 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin" />
          <p className="text-[11px] text-slate-400 font-mono tracking-wide">{loadStatus}</p>
        </div>
      </div>

      {/* Bottom CTA actions */}
      <div className="w-full max-w-xs space-y-3 pb-4">
        <button
          id="splash-get-started-btn"
          onClick={onComplete}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
        >
          <span>Explore App</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {!isLoggedIn && (
          <button
            id="splash-login-btn"
            onClick={onLoginRequest}
            className="w-full py-3 px-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-semibold text-xs border border-slate-700/60 active:scale-98 transition cursor-pointer"
          >
            Sign In to MG Club
          </button>
        )}
      </div>
    </div>
  );
};

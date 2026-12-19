import React, { useState } from 'react';
import { X, Layers, Compass, Hotel, Landmark, Ticket, Map, User, Calculator, Luggage, ShieldCheck } from 'lucide-react';

interface AndroidSystemNavProps {
  dark?: boolean;
  onBack: () => void;
  onHome: () => void;
  onToggleRecents: () => void;
  canGoBack?: boolean;
}

export const AndroidSystemNav: React.FC<AndroidSystemNavProps> = ({
  dark = true,
  onBack,
  onHome,
  onToggleRecents,
  canGoBack = true,
}) => {
  const [navMode, setNavMode] = useState<'3-button' | 'gesture'>('3-button');

  return (
    <div
      id="android-system-navigation-bar"
      className={`w-full py-1 px-8 flex items-center justify-between select-none z-40 transition-all ${
        dark ? 'bg-[#090d1a] border-t border-slate-900' : 'bg-slate-100 border-t border-slate-200'
      }`}
    >
      {navMode === '3-button' ? (
        <>
          {/* Android Back Button (Triangle / Chevron) */}
          <button
            id="android-nav-back-button"
            onClick={onBack}
            className={`w-12 h-9 flex items-center justify-center rounded-xl transition-all cursor-pointer active:scale-90 ${
              canGoBack
                ? 'text-slate-200 hover:text-white hover:bg-slate-800/60'
                : 'text-slate-600 hover:text-slate-500'
            }`}
            title="Android Back (Go back to previous screen)"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6 1.41-1.41z" />
            </svg>
          </button>

          {/* Android Home Button (Circle) */}
          <button
            id="android-nav-home-button"
            onClick={onHome}
            className="w-12 h-9 flex items-center justify-center rounded-xl text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer active:scale-90"
            title="Android Home"
          >
            <div className="w-4 h-4 rounded-full border-2 border-current" />
          </button>

          {/* Android Recents / Overview Button (Square) */}
          <button
            id="android-nav-recents-button"
            onClick={onToggleRecents}
            className="w-12 h-9 flex items-center justify-center rounded-xl text-slate-200 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer active:scale-90"
            title="Android Multitasking Overview / Recents"
          >
            <div className="w-4 h-4 rounded-sm border-2 border-current" />
          </button>
        </>
      ) : (
        /* Android Modern Gesture Bar Pill */
        <div
          onClick={onHome}
          onDoubleClick={onToggleRecents}
          className="w-full h-8 flex items-center justify-center cursor-pointer group"
          title="Tap for Home • Double tap for Recents"
        >
          <div className="w-32 h-1.5 rounded-full bg-slate-400/80 group-hover:bg-cyan-400 transition-all shadow-sm" />
        </div>
      )}

      {/* Mini Nav Style Toggle */}
      <button
        onClick={() => setNavMode(navMode === '3-button' ? 'gesture' : '3-button')}
        className="absolute right-2 text-[9px] text-slate-500 hover:text-cyan-400 font-mono transition"
        title="Switch between 3-Button & Gesture navigation"
      >
        {navMode === '3-button' ? '⋮⋮' : '◀●■'}
      </button>
    </div>
  );
};

/* Recents / Multitasking Overview Modal */
interface AndroidRecentsOverviewProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectScreen: (screen: string) => void;
  currentScreen: string;
}

export const AndroidRecentsOverview: React.FC<AndroidRecentsOverviewProps> = ({
  isOpen,
  onClose,
  onSelectScreen,
  currentScreen,
}) => {
  if (!isOpen) return null;

  const appCards = [
    {
      id: 'home',
      title: 'Explore & Search',
      subtitle: 'Discover destination places & state intelligence',
      icon: Compass,
      color: 'bg-cyan-500/20 text-cyan-400',
    },
    {
      id: 'hotels',
      title: 'Hotels & Resorts',
      subtitle: 'Live room tariffs, amenities & tariffs directory',
      icon: Hotel,
      color: 'bg-amber-500/20 text-amber-400',
    },
    {
      id: 'attractions',
      title: 'Sightseeing & Sights',
      subtitle: 'Heritage, waterfalls & places with state labels',
      icon: Landmark,
      color: 'bg-purple-500/20 text-purple-400',
    },
    {
      id: 'trips',
      title: 'My Trips & Passes',
      subtitle: 'Active itineraries, confirmed bookings & passes',
      icon: Ticket,
      color: 'bg-emerald-500/20 text-emerald-400',
    },
    {
      id: 'route_map',
      title: 'Real-Time Routes & Transit',
      subtitle: 'Multi-modal paths: bus, cab, train & flight',
      icon: Map,
      color: 'bg-blue-500/20 text-blue-400',
    },
    {
      id: 'budget_optimizer',
      title: 'AI Budget Optimizer',
      subtitle: 'Compare trip against target budget & save 45%',
      icon: Calculator,
      color: 'bg-teal-500/20 text-teal-400',
    },
    {
      id: 'packing_assistant',
      title: 'AI Packing Assistant',
      subtitle: 'Climate-adaptive checklist & luggage limit gauge',
      icon: Luggage,
      color: 'bg-emerald-500/20 text-emerald-400',
    },
    {
      id: 'profile',
      title: 'Profile & Settings',
      subtitle: 'MG Miles, member perks & Android APK export',
      icon: User,
      color: 'bg-rose-500/20 text-rose-400',
    },
    {
      id: 'auth_dashboard',
      title: 'Auth & Registration Hub',
      subtitle: 'Sign in, 1-tap fast pass demo personas & perks',
      icon: ShieldCheck,
      color: 'bg-cyan-500/20 text-cyan-400',
    },
  ];

  return (
    <div
      id="android-recents-overview"
      className="absolute inset-0 z-50 bg-[#050811]/90 backdrop-blur-xl flex flex-col p-4 animate-in fade-in duration-200 select-none"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 pt-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-black text-white">Recent Activities</h3>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Horizontal Carousel of Recent Cards */}
      <div className="flex-1 flex flex-col justify-center space-y-3 overflow-y-auto no-scrollbar py-2">
        {appCards.map((card) => {
          const Icon = card.icon;
          const isCurrent = currentScreen === card.id;

          return (
            <div
              key={card.id}
              onClick={() => {
                onSelectScreen(card.id);
                onClose();
              }}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer shadow-lg active:scale-98 ${
                isCurrent
                  ? 'bg-slate-900 border-cyan-500/80 shadow-cyan-500/10'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-xl ${card.color} flex items-center justify-center shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-white">{card.title}</h4>
                      {isCurrent && (
                        <span className="text-[8px] px-1.5 py-0.2 rounded bg-cyan-500 text-slate-950 font-black">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400">{card.subtitle}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Clear All */}
      <div className="pt-2 text-center">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
        >
          Clear All & Resume
        </button>
      </div>
    </div>
  );
};

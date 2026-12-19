import React from 'react';
import { Home, Compass, Building2, Landmark, Ticket, User } from 'lucide-react';

export type AndroidNavTab = 'home' | 'recommend' | 'hotels' | 'attractions' | 'trips' | 'profile';

interface AndroidBottomNavProps {
  currentTab: AndroidNavTab;
  onSelectTab: (tab: AndroidNavTab) => void;
  bookingCount?: number;
}

export const AndroidBottomNav: React.FC<AndroidBottomNavProps> = ({
  currentTab,
  onSelectTab,
  bookingCount = 2,
}) => {
  const items = [
    { id: 'home' as AndroidNavTab, label: 'Explore', icon: Home },
    { id: 'recommend' as AndroidNavTab, label: 'For You', icon: Compass },
    { id: 'hotels' as AndroidNavTab, label: 'Hotels', icon: Building2 },
    { id: 'attractions' as AndroidNavTab, label: 'Sights', icon: Landmark },
    { id: 'trips' as AndroidNavTab, label: 'Trips', icon: Ticket, badge: bookingCount > 0 ? bookingCount : undefined },
    { id: 'profile' as AndroidNavTab, label: 'Profile', icon: User },
  ];

  return (
    <nav
      id="android-bottom-nav"
      aria-label="Bottom Navigation"
      className="w-full bg-[#0b1120] border-t border-slate-800/80 px-2 py-1 flex items-center justify-around select-none z-40"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            id={`nav-item-${item.id}`}
            onClick={() => onSelectTab(item.id)}
            className="flex flex-col items-center justify-center py-1 px-2 group cursor-pointer transition-transform active:scale-95 relative"
          >
            {/* M3 Active Indicator Pill */}
            <div
              className={`relative px-4 py-1 rounded-full transition-all duration-200 flex items-center justify-center ${
                isActive
                  ? 'bg-cyan-500/20 text-cyan-400 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
              {item.badge !== undefined && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </div>
            {/* Label */}
            <span
              className={`text-[11px] mt-0.5 transition-colors leading-tight ${
                isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 font-medium'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

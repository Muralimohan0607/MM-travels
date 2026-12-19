import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Bluetooth,
  Plane,
  Moon,
  Flashlight,
  MapPin,
  Sun,
  X,
  Bell,
  CheckCircle2,
  Ticket,
  CloudSun,
  ShieldCheck,
  ChevronDown,
  Volume2,
  Calculator,
  Luggage,
  Camera,
  User,
  UserPlus,
  Download,
} from 'lucide-react';

interface AndroidNotificationShadeProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTo: (screen: string) => void;
  unreadCount?: number;
  isOffline?: boolean;
  onToggleOffline?: (val?: boolean) => void;
}

export const AndroidNotificationShade: React.FC<AndroidNotificationShadeProps> = ({
  isOpen,
  onClose,
  onNavigateTo,
  unreadCount = 0,
  isOffline = false,
  onToggleOffline,
}) => {
  const [wifiOn, setWifiOn] = useState(true);
  const [bluetoothOn, setBluetoothOn] = useState(true);
  const [airplaneOn, setAirplaneOn] = useState(false);
  const [dndOn, setDndOn] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [locationOn, setLocationOn] = useState(true);
  const [brightness, setBrightness] = useState(85);

  const [notifications, setNotifications] = useState([
    {
      id: 'notif-vision-ar',
      app: 'MG VISION AR',
      time: 'Live',
      title: 'AR Camera Travel Mode Ready',
      body: 'Point camera at monuments to identify real names, compass heading, ratings, opening status & AI guides.',
      icon: Camera,
      action: 'vision_ar',
      color: 'text-cyan-400',
    },
    {
      id: 'notif-auth',
      app: 'MG CLUB & AUTH',
      time: 'Instant',
      title: 'Auth & Registration Dashboard Ready',
      body: 'Switch between traveler personas (Gold Voyager, Solo Backpacker, Luxury Family) or manage credentials.',
      icon: ShieldCheck,
      action: 'auth_dashboard',
      color: 'text-cyan-400',
    },
    {
      id: 'notif-offline',
      app: 'OFFLINE TRIP MODE',
      time: 'Ready',
      title: 'Offline Travel Hub Available',
      body: 'Cached day-by-day itineraries, highway route summaries, emergency SOS and PDF passport ready for zero-signal zones.',
      icon: WifiOff,
      action: 'offline_trip',
      color: 'text-amber-400',
    },
    {
      id: 'notif-1',
      app: 'MG TRAVELS',
      time: 'Just now',
      title: 'Booking Confirmed • Pass Ready',
      body: 'Your express transit & resort voucher is verified. View in My Trips.',
      icon: Ticket,
      action: 'trips',
      color: 'text-cyan-400',
    },
    {
      id: 'notif-2',
      app: 'MG WEATHER',
      time: '12m ago',
      title: 'Real-Time Climate Updated',
      body: 'Hill stations reporting pleasant 21°C. Ideal time for plantation walks.',
      icon: CloudSun,
      action: 'home',
      color: 'text-amber-400',
    },
    {
      id: 'notif-3',
      app: 'ANDROID SYSTEM',
      time: '1h ago',
      title: 'Location & Sights Accuracy: High',
      body: 'GPS locked with verified state boundaries & real-time place resolution.',
      icon: ShieldCheck,
      action: 'home',
      color: 'text-emerald-400',
    },
    {
      id: 'notif-4',
      app: 'AI BUDGET OPTIMIZER',
      time: 'Just now',
      title: 'Cost-Saving Alert Available',
      body: 'Reduce trip cost across hotel, transit, fuel and food by up to 45% with verified rates.',
      icon: Calculator,
      action: 'budget_optimizer',
      color: 'text-cyan-400',
    },
    {
      id: 'notif-5',
      app: 'AI PACKING ASSISTANT',
      time: 'Just now',
      title: 'Monsoon Rain Forecast Alert',
      body: 'Heavy rain detected for your trip. Auto-added waterproof ponchos, rain covers & dry bags.',
      icon: Luggage,
      action: 'packing_assistant',
      color: 'text-emerald-400',
    },
  ]);

  if (!isOpen) return null;

  return (
    <div
      id="android-notification-shade"
      className="absolute inset-0 z-50 bg-[#070b15]/95 backdrop-blur-2xl flex flex-col text-slate-100 animate-in slide-in-from-top-4 duration-200 select-none"
    >
      {/* Top Header: Clock, Battery, Close */}
      <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-black text-white">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span className="text-xs text-slate-400 font-semibold">
            {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>

        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer active:scale-95"
          title="Close shade"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Android Quick Settings Grid (Material You) */}
      <div className="p-4 space-y-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between text-xs text-slate-400 font-bold px-1">
          <span>QUICK SETTINGS</span>
          <span className="text-[10px] text-cyan-400">Android 14 Material You</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
          {/* Offline Trip Mode */}
          <button
            onClick={() => {
              if (onToggleOffline) {
                onToggleOffline();
              }
            }}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isOffline
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
            title="Toggle Offline Trip Mode"
          >
            {isOffline ? <WifiOff className="w-5 h-5" /> : <Wifi className="w-5 h-5 text-cyan-400" />}
            <span className="text-[11px] font-bold">{isOffline ? 'Offline Trip' : 'Online'}</span>
          </button>

          {/* WiFi */}
          <button
            onClick={() => setWifiOn(!wifiOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              wifiOn
                ? 'bg-cyan-500 text-slate-950 font-black shadow-md shadow-cyan-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <Wifi className="w-5 h-5" />
            <span className="text-[11px] truncate">{wifiOn ? 'MG-5G' : 'Off'}</span>
          </button>

          {/* Bluetooth */}
          <button
            onClick={() => setBluetoothOn(!bluetoothOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              bluetoothOn
                ? 'bg-blue-500 text-white font-black shadow-md shadow-blue-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <Bluetooth className="w-5 h-5" />
            <span className="text-[11px]">{bluetoothOn ? 'Audio On' : 'Off'}</span>
          </button>

          {/* Airplane Mode */}
          <button
            onClick={() => setAirplaneOn(!airplaneOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              airplaneOn
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <Plane className="w-5 h-5" />
            <span className="text-[11px]">{airplaneOn ? 'Flight' : 'Off'}</span>
          </button>

          {/* Do Not Disturb */}
          <button
            onClick={() => setDndOn(!dndOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              dndOn
                ? 'bg-purple-500 text-white font-black shadow-md shadow-purple-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <Moon className="w-5 h-5" />
            <span className="text-[11px]">{dndOn ? 'DND Active' : 'Normal'}</span>
          </button>

          {/* Flashlight */}
          <button
            onClick={() => setFlashlightOn(!flashlightOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              flashlightOn
                ? 'bg-emerald-400 text-slate-950 font-black shadow-md shadow-emerald-400/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <Flashlight className="w-5 h-5" />
            <span className="text-[11px]">{flashlightOn ? 'Torch On' : 'Torch'}</span>
          </button>

          {/* Location / GPS */}
          <button
            onClick={() => setLocationOn(!locationOn)}
            className={`p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
              locationOn
                ? 'bg-rose-500 text-white font-black shadow-md shadow-rose-500/20'
                : 'bg-slate-900/90 text-slate-400 border border-slate-800'
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span className="text-[11px]">{locationOn ? 'Precise' : 'Off'}</span>
          </button>

          {/* MG Vision AR Travel Mode */}
          <button
            onClick={() => {
              onNavigateTo('vision_ar');
              onClose();
            }}
            className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-black shadow-md shadow-cyan-500/30 hover:scale-105 active:scale-95"
            title="Launch MG Vision AR Camera Mode"
          >
            <Camera className="w-5 h-5" />
            <span className="text-[11px] font-black">Vision AR</span>
          </button>

          {/* Account Login / Register Quick Tile */}
          <button
            onClick={() => {
              onNavigateTo('login');
              onClose();
            }}
            className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer bg-gradient-to-tr from-cyan-500/20 to-teal-500/30 border border-cyan-500/50 text-cyan-300 font-bold hover:scale-105 active:scale-95 shadow-sm"
            title="Open Login & Registration Hub"
          >
            <User className="w-5 h-5" />
            <span className="text-[11px]">Sign In</span>
          </button>

          {/* Register New Account Quick Tile */}
          <button
            onClick={() => {
              onNavigateTo('register');
              onClose();
            }}
            className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer bg-gradient-to-tr from-teal-500/20 to-emerald-500/30 border border-teal-500/50 text-emerald-300 font-bold hover:scale-105 active:scale-95 shadow-sm"
            title="Create New Account (+1,000 Miles)"
          >
            <UserPlus className="w-5 h-5" />
            <span className="text-[11px]">Register</span>
          </button>

          {/* Download Project ZIP Tile */}
          <a
            href="/api/download-project"
            download="mg-travels-complete-project.zip"
            className="p-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer bg-gradient-to-tr from-amber-500/20 to-orange-500/30 border border-amber-500/50 text-amber-300 font-bold hover:scale-105 active:scale-95 shadow-sm"
            title="Download Complete Project ZIP Archive"
          >
            <Download className="w-5 h-5 text-amber-400" />
            <span className="text-[11px]">Get ZIP</span>
          </a>
        </div>

        {/* Brightness Slider */}
        <div className="pt-1 flex items-center gap-3 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800">
          <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          <input
            type="range"
            min="20"
            max="100"
            value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-[10px] font-bold text-slate-300 w-8 text-right">{brightness}%</span>
        </div>
      </div>

      {/* Android Notifications List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
          <div className="flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-cyan-400" />
            <span>NOTIFICATIONS</span>
          </div>
          {notifications.length > 0 && (
            <button
              onClick={() => setNotifications([])}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer font-semibold"
            >
              Clear all
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-12 text-center text-slate-500 space-y-1">
            <CheckCircle2 className="w-8 h-8 mx-auto text-slate-600" />
            <p className="text-xs">No pending notifications</p>
          </div>
        ) : (
          notifications.map((n) => {
            const Icon = n.icon;
            return (
              <div
                key={n.id}
                onClick={() => {
                  onNavigateTo(n.action);
                  onClose();
                }}
                className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-1 cursor-pointer shadow-sm active:scale-98"
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${n.color}`} />
                    <span className="font-bold uppercase tracking-wider">{n.app}</span>
                  </div>
                  <span>{n.time}</span>
                </div>
                <h5 className="text-xs font-bold text-white leading-tight">{n.title}</h5>
                <p className="text-[11px] text-slate-300 leading-snug">{n.body}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Drag Handle & Close */}
      <div
        onClick={onClose}
        className="py-3 flex items-center justify-center cursor-pointer hover:bg-slate-900/50 transition border-t border-slate-800/60"
      >
        <ChevronDown className="w-5 h-5 text-slate-400 animate-bounce" />
      </div>
    </div>
  );
};

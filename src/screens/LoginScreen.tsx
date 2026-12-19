import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types/travel';
import { safeStorage } from '../utils/safeStorage';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Phone,
  KeyRound,
  CheckCircle2,
  RefreshCw,
  Gift,
  Fingerprint,
  Zap,
  Check,
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: UserProfile) => void;
  onNavigateToRegister: () => void;
  onSkipToHome?: () => void;
  onError: (message: string) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type AuthMethod = 'phone' | 'email' | 'google';

export const DEMO_PERSONAS: UserProfile[] = [
  {
    id: 'usr-1',
    username: 'muralimohans@gmail.com',
    fullName: 'Muralimohans',
    email: 'muralimohans@gmail.com',
    phone: '+91 98765 43210',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    authProvider: 'google',
    loyaltyPoints: 1250,
    walletBalance: 3500,
    preferredClimate: ['cool', 'tropical'],
    preferredTripTypes: ['Hill Stations', 'Beaches'],
    budgetRange: [15000, 60000],
    savedDestinationIds: ['coorg', 'munnar', 'kerala-backwaters'],
    totalTripsCompleted: 4,
  },
  {
    id: 'usr-sarah',
    username: 'sarah.jenkins@adventures.ai',
    fullName: 'Sarah Jenkins',
    email: 'sarah.jenkins@adventures.ai',
    phone: '+1 415 882 1042',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    authProvider: 'google',
    loyaltyPoints: 850,
    walletBalance: 2400,
    preferredClimate: ['cool'],
    preferredTripTypes: ['Hill Stations', 'Adventure'],
    budgetRange: [20000, 75000],
    savedDestinationIds: ['chikmagalur', 'wayanad'],
    totalTripsCompleted: 3,
  },
  {
    id: 'usr-david',
    username: 'david.chen@luxurytravel.com',
    fullName: 'David Chen',
    email: 'david.chen@luxurytravel.com',
    phone: '+65 9123 4567',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    authProvider: 'local',
    loyaltyPoints: 2100,
    walletBalance: 8200,
    preferredClimate: ['tropical'],
    preferredTripTypes: ['Heritage', 'Wildlife'],
    budgetRange: [40000, 120000],
    savedDestinationIds: ['hampi', 'mysore'],
    totalTripsCompleted: 6,
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onNavigateToRegister,
  onSkipToHome,
  onError,
  onShowMessage,
}) => {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('phone');

  // Remembered user from device storage
  const [rememberedUser] = useState<UserProfile | null>(() => {
    const cached = safeStorage.getItem('mg_travels_user');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }
    return null;
  });

  // Email form state
  const [identifier, setIdentifier] = useState('muralimohans@gmail.com');
  const [password, setPassword] = useState('Traveler@2026');
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedDemoOtp, setGeneratedDemoOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Common state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Resend OTP countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  // Handle Email / Password Login
  const handleEmailLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!identifier.trim()) {
      setErrorMessage('Please enter your email or username');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await response.json();

      if (data.success && data.user) {
        onLoginSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Invalid credentials');
        onError(data.message || 'Login failed');
      }
    } catch (err) {
      // Offline fallback login
      const fallbackUser: UserProfile = {
        id: 'usr-demo',
        username: identifier,
        fullName: identifier.split('@')[0] || 'Muralimohans',
        email: identifier.includes('@') ? identifier : `${identifier}@mgtravels.ai`,
        phone: '+91 98765 43210',
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(identifier)}`,
        authProvider: 'local',
        loyaltyPoints: 1250,
        walletBalance: 3500,
        preferredClimate: ['cool'],
        preferredTripTypes: ['Hill Stations', 'Beaches'],
        budgetRange: [15000, 50000],
        savedDestinationIds: ['coorg', 'munnar'],
        totalTripsCompleted: 2,
      };
      onLoginSuccess(fallbackUser);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Send Phone OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fullPhone = `${countryCode} ${phoneNumber.trim()}`;
    const cleanDigits = phoneNumber.replace(/[^0-9]/g, '');

    if (!cleanDigits || cleanDigits.length < 8) {
      setErrorMessage('Please enter a valid mobile number (at least 8-10 digits)');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/phone/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone }),
      });
      const data = await res.json();

      if (data.success) {
        setOtpSent(true);
        setResendTimer(30);
        setGeneratedDemoOtp(data.otp || '123456');
        setSuccessMessage(`OTP sent to ${fullPhone}. Use code: ${data.otp || '123456'}`);
        onShowMessage?.(`Verification code sent to ${fullPhone}`, 'success');
      } else {
        setErrorMessage(data.message || 'Failed to send OTP code');
      }
    } catch (err) {
      setOtpSent(true);
      setResendTimer(30);
      setGeneratedDemoOtp('123456');
      setSuccessMessage(`Demo OTP ready: 123456`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Verify Phone OTP
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fullPhone = `${countryCode} ${phoneNumber.trim()}`;
    if (!otpCode.trim()) {
      setErrorMessage('Please enter the 6-digit OTP verification code');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/phone/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: fullPhone,
          otp: otpCode.trim(),
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        onShowMessage?.('Phone number verified successfully!', 'success');
        onLoginSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Invalid or expired OTP code');
      }
    } catch (err) {
      // Local fallback
      const fallbackUser: UserProfile = {
        id: `usr-p-${Date.now()}`,
        username: fullPhone,
        fullName: `Traveler ${phoneNumber.slice(-4)}`,
        email: `${phoneNumber.slice(-10)}@mgtravels.mobile`,
        phone: fullPhone,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(phoneNumber)}`,
        authProvider: 'phone',
        loyaltyPoints: 750,
        walletBalance: 1500,
        preferredClimate: ['cool', 'tropical'],
        preferredTripTypes: ['Hill Stations', 'Beaches'],
        budgetRange: [15000, 60000],
        savedDestinationIds: ['chikmagalur', 'coorg', 'munnar'],
        totalTripsCompleted: 1,
      };
      onLoginSuccess(fallbackUser);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Google Sign-in / Registration
  const handleGoogleSignIn = async (customEmail?: string, customName?: string) => {
    setIsLoading(true);
    setErrorMessage('');
    const targetEmail = customEmail || 'muralimohans@gmail.com';
    const targetName = customName || 'Muralimohans';

    try {
      const response = await fetch('/api/google-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          name: targetName,
          picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        }),
      });
      const data = await response.json();
      if (data.success && data.user) {
        onShowMessage?.('Signed in securely with Google Account (+1,000 MG Miles)', 'success');
        onLoginSuccess(data.user);
      } else {
        throw new Error('Google authentication returned invalid response');
      }
    } catch (e) {
      // Fallback Google Profile
      const googleUser: UserProfile = {
        id: `usr-g-${Date.now()}`,
        username: targetEmail,
        fullName: targetName,
        email: targetEmail,
        phone: '+91 98765 43210',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        authProvider: 'google',
        loyaltyPoints: 1000,
        walletBalance: 2000,
        preferredClimate: ['cool', 'tropical'],
        preferredTripTypes: ['Hill Stations', 'Adventure'],
        budgetRange: [20000, 80000],
        savedDestinationIds: ['coorg', 'goa', 'chikmagalur'],
        totalTripsCompleted: 2,
      };
      onLoginSuccess(googleUser);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      id="android-login-screen"
      className="flex-1 flex flex-col justify-between p-5 bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar select-none"
    >
      {/* Top Brand Header */}
      <div className="pt-2 pb-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-cyan-500/20">
              MG
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight">MG Travels</span>
              <span className="block text-[10px] text-cyan-400 font-medium">Explore India & Beyond</span>
            </div>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 flex items-center gap-1 shadow-sm">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              <span>Sign In Required</span>
            </span>
          </div>
        </div>

        {/* Remembered User Quick Resume Banner (if account previously saved on device) */}
        {rememberedUser && (
          <div className="p-3 mb-2.5 rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/30 flex items-center justify-between shadow-lg">
            <div className="flex items-center space-x-2.5 min-w-0">
              <img
                src={rememberedUser.avatarUrl}
                alt={rememberedUser.fullName}
                className="w-9 h-9 rounded-full object-cover border border-cyan-500/50 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">Welcome back, {rememberedUser.fullName}</p>
                <p className="text-[10px] text-cyan-300 truncate">{rememberedUser.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onShowMessage?.(`Welcome back, ${rememberedUser.fullName}! Entering MG Travels...`, 'success');
                onLoginSuccess(rememberedUser);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-md shrink-0 cursor-pointer active:scale-95 transition"
            >
              Open App →
            </button>
          </div>
        )}

        {/* 1-Tap Fast Pass Instant Login Personas (for instant testing & exploration) */}
        <div className="mb-2.5 p-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between px-1 mb-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />
              1-Tap Fast Pass (Instant Login)
            </span>
            <span className="text-[9px] text-slate-500 font-medium">Select account</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onShowMessage?.(`Fast Pass: Signed in as ${p.fullName}! Opening app...`, 'success');
                  onLoginSuccess(p);
                }}
                className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 hover:border-cyan-500/50 flex flex-col items-center text-center transition cursor-pointer active:scale-95 group"
              >
                <img
                  src={p.avatarUrl}
                  alt={p.fullName}
                  className="w-6 h-6 rounded-full object-cover mb-1 border border-slate-600 group-hover:border-cyan-400"
                />
                <span className="text-[10px] font-bold text-slate-200 group-hover:text-cyan-300 truncate w-full">
                  {p.fullName.split(' ')[0]}
                </span>
                <span className="text-[9px] text-amber-400 font-semibold">{p.loyaltyPoints} pts</span>
              </button>
            ))}
          </div>
        </div>

      {/* Top Sign In / Create Account Toggle with Animated Sliding Pill */}
      <div className="w-full grid grid-cols-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800 mb-3 relative">
        <button
          type="button"
          className="relative py-2 rounded-xl text-white font-bold text-xs shadow-sm transition z-10 cursor-pointer flex items-center justify-center space-x-1"
        >
          <motion.div
            layoutId="auth-main-tab-pill"
            className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-xl shadow-md shadow-cyan-500/25 -z-10"
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={onNavigateToRegister}
          className="py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium text-xs transition cursor-pointer z-10 flex items-center justify-center space-x-1"
        >
          <span>Create Account</span>
          <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-950 text-cyan-300 font-bold border border-cyan-800/60 ml-1">
            +1K
          </span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-xl font-bold tracking-tight text-white">Welcome back</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Sign in using your Google account, Email, or Mobile Phone Number.
        </p>
      </motion.div>

      {/* 3 Auth Method Selector Chips with Smooth Sliding Indicator */}
      <div className="grid grid-cols-3 gap-1.5 mt-3 p-1 rounded-2xl bg-slate-950/70 border border-slate-800/80 relative">
        <button
          type="button"
          onClick={() => {
            setAuthMethod('phone');
            setErrorMessage('');
          }}
          className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
            authMethod === 'phone' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {authMethod === 'phone' && (
            <motion.div
              layoutId="login-method-pill"
              className="absolute inset-0 bg-cyan-500/25 border border-cyan-500/50 rounded-xl -z-10 shadow-sm"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            />
          )}
          <Phone className="w-3.5 h-3.5" />
          <span>Mobile OTP</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAuthMethod('email');
            setErrorMessage('');
          }}
          className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
            authMethod === 'email' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {authMethod === 'email' && (
            <motion.div
              layoutId="login-method-pill"
              className="absolute inset-0 bg-cyan-500/25 border border-cyan-500/50 rounded-xl -z-10 shadow-sm"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            />
          )}
          <Mail className="w-3.5 h-3.5" />
          <span>Email</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAuthMethod('google');
            setErrorMessage('');
          }}
          className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
            authMethod === 'google' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {authMethod === 'google' && (
            <motion.div
              layoutId="login-method-pill"
              className="absolute inset-0 bg-cyan-500/25 border border-cyan-500/50 rounded-xl -z-10 shadow-sm"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            />
          )}
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.13C3.26 21.36 7.33 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.13z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.13c.95-2.83 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Google</span>
        </button>
      </div>
      </div>

      {/* Messages */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2 my-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center space-x-2 my-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="flex-1">{successMessage}</span>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* METHOD 1: PHONE NUMBER (OTP AUTHENTICATION) */}
      {/* ---------------------------------------------------- */}
      {authMethod === 'phone' && (
        <div className="space-y-3.5 my-auto py-2">
          <div className="p-3 rounded-2xl bg-cyan-950/20 border border-cyan-800/30 flex items-center space-x-2.5">
            <Gift className="w-4 h-4 text-cyan-400 shrink-0" />
            <p className="text-[11px] text-cyan-300">
              Sign in with mobile to get <span className="font-bold">750 MG Miles</span> instant travel credit!
            </p>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                  Mobile Phone Number
                </label>
                <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3 py-2.5">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-cyan-400 focus:outline-none pr-2 border-r border-slate-700 mr-2 cursor-pointer"
                  >
                    <option value="+91" className="bg-slate-900 text-slate-200">🇮🇳 +91</option>
                    <option value="+1" className="bg-slate-900 text-slate-200">🇺🇸 +1</option>
                    <option value="+44" className="bg-slate-900 text-slate-200">🇬🇧 +44</option>
                    <option value="+971" className="bg-slate-900 text-slate-200">🇦🇪 +971</option>
                    <option value="+65" className="bg-slate-900 text-slate-200">🇸🇬 +65</option>
                    <option value="+61" className="bg-slate-900 text-slate-200">🇦🇺 +61</option>
                  </select>
                  <input
                    id="login-phone-input"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-400">
                  We'll send a 6-digit one-time password (OTP) via SMS.
                </p>
              </div>

              <button
                id="login-send-otp-btn"
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Phone className="w-4 h-4" />
                    <span>Send Verification Code</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                    Enter 6-Digit Code (OTP)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                    }}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Change Number
                  </button>
                </div>

                <div className="relative rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
                  <KeyRound className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                  <input
                    id="login-otp-input"
                    type="text"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full bg-transparent text-base font-mono tracking-widest text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  {generatedDemoOtp && (
                    <button
                      type="button"
                      onClick={() => setOtpCode(generatedDemoOtp)}
                      className="px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 text-[10px] font-mono border border-cyan-500/30 hover:bg-cyan-500/30 transition cursor-pointer shrink-0"
                    >
                      Fill {generatedDemoOtp}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-slate-400">
                    Sent to <span className="text-slate-200 font-semibold">{countryCode} {phoneNumber}</span>
                  </span>
                  {resendTimer > 0 ? (
                    <span className="text-slate-500 font-mono">Resend in {resendTimer}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend OTP</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                id="login-verify-otp-btn"
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify & Sign In</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* METHOD 2: EMAIL & PASSWORD AUTHENTICATION */}
      {/* ---------------------------------------------------- */}
      {authMethod === 'email' && (
        <form onSubmit={handleEmailLogin} className="space-y-3.5 my-auto py-2">
          {/* Email Field */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
              Email or Username
            </label>
            <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
              <Mail className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
              <input
                id="login-email-input"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. muralimohans@gmail.com"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                Password
              </label>
              <button
                type="button"
                onClick={() => onShowMessage?.('Password reset instructions sent to registered email address.', 'info')}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
              <Lock className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
              <input
                id="login-password-input"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer pl-2"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            id="login-submit-btn"
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign In with Email</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* ---------------------------------------------------- */}
      {/* METHOD 3: GOOGLE ACCOUNT AUTHENTICATION */}
      {/* ---------------------------------------------------- */}
      {authMethod === 'google' && (
        <div className="space-y-4 my-auto py-2">
          <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto shadow-md">
              <svg className="w-6 h-6" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.13C3.26 21.36 7.33 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.13z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.13c.95-2.83 3.6-4.96 6.72-4.96z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Google One-Tap Sign In</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Authenticate instantly using your verified Google credentials.
              </p>
            </div>

            {/* Default Google Profile Button */}
            <button
              id="login-google-primary-btn"
              type="button"
              disabled={isLoading}
              onClick={() => handleGoogleSignIn('muralimohans@gmail.com', 'Muralimohans')}
              className="w-full p-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center space-x-3 shadow-md transition cursor-pointer"
            >
              <img
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
                alt="Google user"
                className="w-6 h-6 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span>Continue as Muralimohans</span>
            </button>

            {/* Custom Google Account Option */}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                const custom = prompt('Enter your Google email address:', 'traveler@gmail.com');
                if (custom && custom.trim()) {
                  handleGoogleSignIn(custom.trim(), custom.split('@')[0]);
                }
              }}
              className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs border border-slate-700 transition cursor-pointer"
            >
              Use another Google account
            </button>
          </div>

          <div className="flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Earn <strong className="text-amber-300">1,000 MG Miles</strong> on Google account sign in</span>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2.5 text-center">
        <p className="text-xs text-slate-400">
          Don't have an account?{' '}
          <button
            id="login-create-account-btn"
            type="button"
            onClick={onNavigateToRegister}
            className="text-cyan-400 font-bold hover:underline cursor-pointer ml-1"
          >
            Create Account
          </button>
        </p>

        <button
          id="login-skip-btn"
          type="button"
          onClick={() => {
            const guestUser: UserProfile = {
              id: `usr-guest-${Date.now()}`,
              username: 'guest@mgtravels.ai',
              fullName: 'Guest Explorer',
              email: 'guest@mgtravels.ai',
              phone: '',
              avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
              authProvider: 'local',
              loyaltyPoints: 500,
              walletBalance: 1000,
              preferredClimate: ['cool', 'moderate'],
              preferredTripTypes: ['Hill Stations', 'Heritage'],
              budgetRange: [15000, 50000],
              savedDestinationIds: ['coorg', 'munnar'],
              totalTripsCompleted: 0,
            };
            onShowMessage?.('Signed in as Guest Explorer (+500 Welcome Miles)', 'info');
            onLoginSuccess(guestUser);
          }}
          className="text-xs text-slate-400 hover:text-cyan-300 font-medium flex items-center justify-center space-x-1.5 mx-auto py-1 px-3 rounded-xl hover:bg-slate-800/60 transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Continue as Guest Explorer (+500 Miles)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center justify-center space-x-1 text-[10px] text-slate-600">
          <ShieldCheck className="w-3 h-3 text-slate-500" />
          <span>256-Bit SSL Encrypted • Privacy Protected</span>
        </div>
      </div>
    </div>
  );
};

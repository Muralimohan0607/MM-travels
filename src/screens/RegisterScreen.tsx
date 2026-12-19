import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types/travel';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Gift,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

interface RegisterScreenProps {
  onRegisterSuccess: (user: UserProfile) => void;
  onNavigateToLogin: () => void;
  onSkipToHome?: () => void;
  onError: (message: string) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type RegisterMethod = 'google' | 'phone' | 'email';

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onRegisterSuccess,
  onNavigateToLogin,
  onSkipToHome,
  onError,
  onShowMessage,
}) => {
  const [method, setMethod] = useState<RegisterMethod>('phone');

  // Shared info
  const [fullName, setFullName] = useState('');

  // Email form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedClimate, setSelectedClimate] = useState<string[]>(['cool']);
  const [selectedTripTypes, setSelectedTripTypes] = useState<string[]>(['Hill Stations']);

  // Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedDemoOtp, setGeneratedDemoOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Common UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const climateOptions = [
    { id: 'cool', label: 'Cool / Hills' },
    { id: 'tropical', label: 'Tropical / Beach' },
    { id: 'moderate', label: 'Moderate' },
    { id: 'monsoon', label: 'Monsoon Mist' },
  ];

  const tripTypeOptions = [
    'Hill Stations',
    'Beaches',
    'Heritage',
    'Wildlife',
    'Adventure',
  ];

  // Resend OTP countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const toggleClimate = (id: string) => {
    if (selectedClimate.includes(id)) {
      setSelectedClimate(selectedClimate.filter((c) => c !== id));
    } else {
      setSelectedClimate([...selectedClimate, id]);
    }
  };

  const toggleTripType = (type: string) => {
    if (selectedTripTypes.includes(type)) {
      setSelectedTripTypes(selectedTripTypes.filter((t) => t !== type));
    } else {
      setSelectedTripTypes([...selectedTripTypes, type]);
    }
  };

  // 1. Google Account Registration
  const handleGoogleRegister = async (customEmail?: string, customName?: string) => {
    setIsLoading(true);
    setErrorMessage('');
    const targetEmail = customEmail || 'muralimohans@gmail.com';
    const targetName = customName || fullName || 'Muralimohans';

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
        onShowMessage?.('Account created with Google! 1,000 MG Miles credited.', 'success');
        onRegisterSuccess(data.user);
      } else {
        throw new Error('Google register failed');
      }
    } catch (e) {
      // Offline fallback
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
        totalTripsCompleted: 0,
      };
      onRegisterSuccess(googleUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Phone OTP Request
  const handleSendPhoneOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name');
      return;
    }
    const cleanDigits = phoneNumber.replace(/[^0-9]/g, '');
    if (!cleanDigits || cleanDigits.length < 8) {
      setErrorMessage('Please enter a valid mobile number (at least 8-10 digits)');
      return;
    }

    const fullPhone = `${countryCode} ${phoneNumber.trim()}`;
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/phone/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone, fullName }),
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

  // 2b. Phone OTP Verify & Register
  const handleVerifyPhoneOtp = async (e?: React.FormEvent) => {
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
          fullName: fullName.trim(),
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        onShowMessage?.('Phone number verified! 750 MG Miles welcome bonus added.', 'success');
        onRegisterSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Invalid or expired OTP code');
      }
    } catch (err) {
      const fallbackUser: UserProfile = {
        id: `usr-p-${Date.now()}`,
        username: fullPhone,
        fullName: fullName || `Traveler ${phoneNumber.slice(-4)}`,
        email: `${phoneNumber.slice(-10)}@mgtravels.mobile`,
        phone: fullPhone,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName || phoneNumber)}`,
        authProvider: 'phone',
        loyaltyPoints: 750,
        walletBalance: 1500,
        preferredClimate: ['cool', 'tropical'],
        preferredTripTypes: ['Hill Stations', 'Beaches'],
        budgetRange: [15000, 60000],
        savedDestinationIds: ['chikmagalur', 'coorg', 'munnar'],
        totalTripsCompleted: 0,
      };
      onRegisterSuccess(fallbackUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Email & Password Registration
  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMessage('Please fill in all required fields');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phoneNumber.trim() ? `${countryCode} ${phoneNumber.trim()}` : '',
          password,
          preferredClimate: selectedClimate,
          preferredTripTypes: selectedTripTypes,
        }),
      });
      const data = await response.json();

      if (data.success && data.user) {
        onShowMessage?.('Account created successfully! 500 MG Miles welcome bonus credited.', 'success');
        onRegisterSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Registration failed');
        onError(data.message || 'Registration error');
      }
    } catch (err) {
      const newUser: UserProfile = {
        id: `usr-${Date.now()}`,
        username: email,
        fullName,
        email,
        phone: phoneNumber ? `${countryCode} ${phoneNumber}` : '',
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName)}`,
        authProvider: 'local',
        loyaltyPoints: 500,
        walletBalance: 1000,
        preferredClimate: selectedClimate as any,
        preferredTripTypes: selectedTripTypes as any,
        budgetRange: [15000, 50000],
        savedDestinationIds: ['coorg'],
        totalTripsCompleted: 0,
      };
      onRegisterSuccess(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      id="android-register-screen"
      className="flex-1 flex flex-col justify-between p-5 bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar select-none"
    >
      {/* App Bar Navigation */}
      <div className="pt-2 pb-2">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={onNavigateToLogin}
            className="p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer flex items-center space-x-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-xs">Sign In</span>
          </button>

          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-mono text-cyan-400/80 bg-cyan-950/40 px-2 py-0.5 rounded-full border border-cyan-800/40">
              MG Club +1K
            </span>
            {onSkipToHome && (
              <button
                onClick={onSkipToHome}
                className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer transition flex items-center gap-1"
                title="Explore without signing up"
              >
                <span>Explore</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Top Sign In / Create Account Toggle with Animated Sliding Pill */}
        <div className="w-full grid grid-cols-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800 mb-3 relative">
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium text-xs transition cursor-pointer z-10 flex items-center justify-center space-x-1"
          >
            <span>Sign In</span>
          </button>
          <button
            type="button"
            className="relative py-2 rounded-xl text-white font-bold text-xs shadow-sm transition z-10 cursor-pointer flex items-center justify-center space-x-1"
          >
            <motion.div
              layoutId="auth-main-tab-pill"
              className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-xl shadow-md shadow-cyan-500/25 -z-10"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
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
          <h1 className="text-xl font-bold tracking-tight text-white">Create your account</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Register through Google account, Email, or Phone number to earn 1,000 MG Miles.
          </p>
        </motion.div>

        {/* 3 Registration Channels Selector with Smooth Sliding Indicator */}
        <div className="grid grid-cols-3 gap-1.5 mt-3 p-1 rounded-2xl bg-slate-950/70 border border-slate-800/80 relative">
          <button
            type="button"
            onClick={() => {
              setMethod('google');
              setErrorMessage('');
            }}
            className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
              method === 'google' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {method === 'google' && (
              <motion.div
                layoutId="register-method-pill"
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

          <button
            type="button"
            onClick={() => {
              setMethod('phone');
              setErrorMessage('');
            }}
            className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
              method === 'phone' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {method === 'phone' && (
              <motion.div
                layoutId="register-method-pill"
                className="absolute inset-0 bg-cyan-500/25 border border-cyan-500/50 rounded-xl -z-10 shadow-sm"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <Phone className="w-3.5 h-3.5" />
            <span>Phone OTP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMethod('email');
              setErrorMessage('');
            }}
            className={`relative py-2 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer z-10 ${
              method === 'email' ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {method === 'email' && (
              <motion.div
                layoutId="register-method-pill"
                className="absolute inset-0 bg-cyan-500/25 border border-cyan-500/50 rounded-xl -z-10 shadow-sm"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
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
      {/* 1. GOOGLE REGISTRATION */}
      {/* ---------------------------------------------------- */}
      {method === 'google' && (
        <div className="space-y-4 my-auto py-2">
          {/* Bonus Banner */}
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-300">1,000 MG Miles Welcome Bonus</p>
              <p className="text-[10px] text-slate-400">Exclusive reward for Google account members</p>
            </div>
          </div>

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
              <h3 className="text-sm font-bold text-white">1-Click Google Sign Up</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Automatically connects your name, email, and Google profile securely.
              </p>
            </div>

            <button
              id="register-google-primary-btn"
              type="button"
              disabled={isLoading}
              onClick={() => handleGoogleRegister('muralimohans@gmail.com', 'Muralimohans')}
              className="w-full p-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center space-x-3 shadow-lg active:scale-98 transition cursor-pointer"
            >
              <img
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
                alt="Google user"
                className="w-6 h-6 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span>Sign up as Muralimohans</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                const custom = prompt('Enter your Google email address:', 'traveler@gmail.com');
                if (custom && custom.trim()) {
                  const namePrompt = prompt('Enter your full name:', custom.split('@')[0]) || custom.split('@')[0];
                  handleGoogleRegister(custom.trim(), namePrompt);
                }
              }}
              className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs border border-slate-700 transition cursor-pointer"
            >
              Use custom Google account
            </button>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 2. PHONE NUMBER REGISTRATION (OTP) */}
      {/* ---------------------------------------------------- */}
      {method === 'phone' && (
        <div className="space-y-3.5 my-auto py-2">
          {/* Bonus Badge */}
          <div className="p-3 rounded-2xl bg-cyan-950/30 border border-cyan-800/40 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-cyan-300">750 MG Miles Mobile Bonus</p>
              <p className="text-[10px] text-slate-400">Credited to wallet on verified mobile registration</p>
            </div>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendPhoneOtp} className="space-y-3">
              {/* Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                  Full Name *
                </label>
                <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5">
                  <User className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                  <input
                    id="register-phone-name-input"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Muralimohans"
                    className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Mobile number */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                  Mobile Phone Number *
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
                    id="register-phone-input"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="98765 43210"
                    className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-400">
                  Instant SMS verification code will be sent to this number.
                </p>
              </div>

              <button
                id="register-send-otp-btn"
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Phone className="w-4 h-4" />
                    <span>Send SMS Verification Code</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
                    Enter 6-Digit OTP Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode('');
                    }}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Edit Phone
                  </button>
                </div>

                <div className="relative rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
                  <KeyRound className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                  <input
                    id="register-otp-input"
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
                      onClick={handleSendPhoneOtp}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend Code</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                id="register-verify-otp-btn"
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Verify & Register Account</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 3. EMAIL & PASSWORD REGISTRATION */}
      {/* ---------------------------------------------------- */}
      {method === 'email' && (
        <form onSubmit={handleEmailRegister} className="space-y-3 my-auto py-2">
          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
              Full Name *
            </label>
            <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5">
              <User className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
              <input
                id="register-email-name-input"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Muralimohans"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
              Email Address *
            </label>
            <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5">
              <Mail className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
              <input
                id="register-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
              Create Password *
            </label>
            <div className="rounded-2xl bg-slate-900 border border-slate-700/70 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5">
              <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
              <input
                id="register-password-input"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-200 pl-2 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Climate Preferences Chips */}
          <div className="space-y-1 pt-1">
            <label className="text-[11px] font-medium text-slate-300 uppercase tracking-wider block">
              Travel Climate Preference
            </label>
            <div className="flex flex-wrap gap-1.5">
              {climateOptions.map((c) => {
                const selected = selectedClimate.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleClimate(c.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            id="register-submit-btn"
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Register Account (+500 Miles)</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Footer Navigation */}
      <div className="pt-3 border-t border-slate-800/80 space-y-2 text-center">
        <p className="text-xs text-slate-400">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="text-cyan-400 font-bold hover:underline cursor-pointer ml-1"
          >
            Sign In
          </button>
        </p>

        {onSkipToHome && (
          <button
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
              onRegisterSuccess(guestUser);
            }}
            className="text-xs text-slate-400 hover:text-cyan-300 font-medium flex items-center justify-center space-x-1.5 mx-auto py-1 px-3 rounded-xl hover:bg-slate-800/60 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Continue as Guest Explorer (+500 Miles)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

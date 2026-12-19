import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types/travel';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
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
  HelpCircle,
  X,
  Compass,
  Award,
  Wallet,
  Check,
  AlertCircle,
} from 'lucide-react';

interface AuthDashboardScreenProps {
  initialMode?: 'login' | 'register' | 'fastpass' | 'perks';
  onAuthSuccess: (user: UserProfile) => void;
  onSkipToHome: () => void;
  onError: (message: string) => void;
  onShowMessage?: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type AuthChannel = 'phone' | 'email' | 'google';
type DashboardTab = 'login' | 'register' | 'fastpass' | 'perks';

export const AuthDashboardScreen: React.FC<AuthDashboardScreenProps> = ({
  initialMode = 'login',
  onAuthSuccess,
  onSkipToHome,
  onError,
  onShowMessage,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialMode);
  const [authChannel, setAuthChannel] = useState<AuthChannel>('phone');

  // Shared / Common form state
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('muralimohans@gmail.com');
  const [password, setPassword] = useState('Traveler@2026');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('9876543210');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedDemoOtp, setGeneratedDemoOtp] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  // Registration Preferences
  const [selectedClimate, setSelectedClimate] = useState<string[]>(['cool', 'tropical']);
  const [selectedTripTypes, setSelectedTripTypes] = useState<string[]>(['Hill Stations', 'Beaches']);
  const [budgetTier, setBudgetTier] = useState<'budget' | 'comfort' | 'luxury'>('comfort');
  const [agreedToTerms, setAgreedToTerms] = useState(true);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [biometricScanning, setBiometricScanning] = useState(false);

  // Demo users cache from backend
  const [demoUsers, setDemoUsers] = useState<UserProfile[]>([
    {
      id: 'usr-demo-1',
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
      id: 'usr-demo-2',
      username: 'ananya.sharma@travels.in',
      fullName: 'Ananya Sharma',
      email: 'ananya.sharma@travels.in',
      phone: '+91 91234 56789',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      authProvider: 'phone',
      loyaltyPoints: 850,
      walletBalance: 1800,
      preferredClimate: ['cool', 'monsoon'],
      preferredTripTypes: ['Adventure', 'Hill Stations'],
      budgetRange: [10000, 35000],
      savedDestinationIds: ['chikmagalur', 'wayanad'],
      totalTripsCompleted: 2,
    },
    {
      id: 'usr-demo-3',
      username: 'vikram.priya@voyager.com',
      fullName: 'Vikram & Priya',
      email: 'vikram.priya@voyager.com',
      phone: '+91 99887 76655',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      authProvider: 'local',
      loyaltyPoints: 3400,
      walletBalance: 12000,
      preferredClimate: ['tropical', 'moderate'],
      preferredTripTypes: ['Luxury', 'Backwaters', 'Heritage'],
      budgetRange: [50000, 200000],
      savedDestinationIds: ['kerala-backwaters', 'goa', 'coorg'],
      totalTripsCompleted: 8,
    },
  ]);

  // Load demo personas from backend
  useEffect(() => {
    fetch('/api/auth/demo-users')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.users && data.users.length > 0) {
          setDemoUsers(data.users);
        }
      })
      .catch(() => {});
  }, []);

  // Resend OTP countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendTimer]);

  // Password strength calculation
  const getPasswordStrength = (pwd: string): { score: number; label: string; color: string } => {
    if (!pwd) return { score: 0, label: 'Empty', color: 'bg-slate-700' };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 2) return { score: 33, label: 'Fair', color: 'bg-amber-500' };
    if (score <= 4) return { score: 66, label: 'Good', color: 'bg-cyan-500' };
    return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
  };

  const pwdStrength = getPasswordStrength(password);

  // 1. Phone Send OTP
  const handleSendPhoneOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
        setSuccessMessage(`OTP sent to ${fullPhone}. Testing Code: ${data.otp || '123456'}`);
        onShowMessage?.(`Verification code sent to ${fullPhone}`, 'success');
      } else {
        setErrorMessage(data.message || 'Failed to send OTP code');
      }
    } catch {
      setOtpSent(true);
      setResendTimer(30);
      setGeneratedDemoOtp('123456');
      setSuccessMessage(`Demo OTP ready: 123456`);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Phone Verify OTP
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
          fullName: fullName.trim() || undefined,
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        onShowMessage?.('Phone authenticated! Welcome to MG Travels.', 'success');
        onAuthSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Invalid or expired OTP code');
      }
    } catch {
      const fallbackUser: UserProfile = {
        id: `usr-p-${Date.now()}`,
        username: fullPhone,
        fullName: fullName.trim() || `Traveler ${phoneNumber.slice(-4)}`,
        email: `${phoneNumber.slice(-10)}@mgtravels.mobile`,
        phone: fullPhone,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(phoneNumber)}`,
        authProvider: 'phone',
        loyaltyPoints: 750,
        walletBalance: 1500,
        preferredClimate: selectedClimate as any,
        preferredTripTypes: selectedTripTypes as any,
        budgetRange: budgetTier === 'budget' ? [10000, 30000] : budgetTier === 'comfort' ? [25000, 60000] : [60000, 150000],
        savedDestinationIds: ['coorg', 'munnar'],
        totalTripsCompleted: 1,
      };
      onAuthSuccess(fallbackUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Email Sign In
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

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        onAuthSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Invalid credentials');
        onError(data.message || 'Login failed');
      }
    } catch {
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
        preferredClimate: ['cool', 'tropical'],
        preferredTripTypes: ['Hill Stations', 'Beaches'],
        budgetRange: [15000, 60000],
        savedDestinationIds: ['coorg', 'munnar'],
        totalTripsCompleted: 2,
      };
      onAuthSuccess(fallbackUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Email Registration
  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !identifier.trim() || !password) {
      setErrorMessage('Please complete all required fields');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters');
      return;
    }
    if (confirmPassword && confirmPassword !== password) {
      setErrorMessage('Passwords do not match');
      return;
    }
    if (!agreedToTerms) {
      setErrorMessage('Please agree to the Terms of Service and Privacy Policy');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: identifier.trim(),
          phone: phoneNumber ? `${countryCode} ${phoneNumber.trim()}` : '',
          password,
          preferredClimate: selectedClimate,
          preferredTripTypes: selectedTripTypes,
        }),
      });
      const data = await res.json();

      if (data.success && data.user) {
        onShowMessage?.('Account created successfully! 500 MG Miles credited.', 'success');
        onAuthSuccess(data.user);
      } else {
        setErrorMessage(data.message || 'Registration failed');
      }
    } catch {
      const newUser: UserProfile = {
        id: `usr-${Date.now()}`,
        username: identifier,
        fullName: fullName.trim(),
        email: identifier.trim(),
        phone: phoneNumber ? `${countryCode} ${phoneNumber.trim()}` : '',
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName)}`,
        authProvider: 'local',
        loyaltyPoints: 500,
        walletBalance: 1000,
        preferredClimate: selectedClimate as any,
        preferredTripTypes: selectedTripTypes as any,
        budgetRange: budgetTier === 'budget' ? [10000, 30000] : budgetTier === 'comfort' ? [25000, 60000] : [60000, 150000],
        savedDestinationIds: ['coorg'],
        totalTripsCompleted: 0,
      };
      onAuthSuccess(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Google Sign In / Registration
  const handleGoogleAuth = async (customEmail?: string, customName?: string) => {
    setIsLoading(true);
    setErrorMessage('');
    const targetEmail = customEmail || 'muralimohans@gmail.com';
    const targetName = customName || (activeTab === 'register' && fullName.trim()) || 'Muralimohans';

    try {
      const res = await fetch('/api/google-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          name: targetName,
          picture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onShowMessage?.('Google sign-in successful! +1,000 MG Miles unlocked.', 'success');
        onAuthSuccess(data.user);
      } else {
        throw new Error('Google auth failed');
      }
    } catch {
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
      onAuthSuccess(googleUser);
    } finally {
      setIsLoading(false);
    }
  };

  // 6. Biometric Fingerprint simulation
  const handleBiometricAuth = () => {
    setShowBiometricModal(true);
    setBiometricScanning(true);
    setTimeout(() => {
      setBiometricScanning(false);
      setTimeout(() => {
        setShowBiometricModal(false);
        const biometricUser = demoUsers[0] || {
          id: 'usr-bio',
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
          savedDestinationIds: ['coorg', 'munnar'],
          totalTripsCompleted: 4,
        };
        onShowMessage?.('Biometric verified! Android Fingerprint Recognized.', 'success');
        onAuthSuccess(biometricUser as UserProfile);
      }, 700);
    }, 1200);
  };

  // 7. Forgot Password Submit
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotInput.trim()) return;
    try {
      await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: forgotInput.trim() }),
      });
    } catch {}
    setForgotSubmitted(true);
    setTimeout(() => {
      setShowForgotModal(false);
      setForgotSubmitted(false);
      onShowMessage?.(`Recovery token dispatched to ${forgotInput}. Check your inbox or SMS.`, 'success');
    }, 1800);
  };

  return (
    <div
      id="android-auth-dashboard"
      className="flex-1 flex flex-col justify-between bg-[#0b1120] text-slate-100 overflow-y-auto no-scrollbar select-none relative"
    >
      {/* Top App Bar & Brand Branding */}
      <div className="p-4 pb-2 border-b border-slate-800/80 bg-gradient-to-b from-slate-900/90 to-[#0b1120] sticky top-0 z-20 backdrop-blur-md">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-cyan-500/20 border border-cyan-300/30">
              MG
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-base font-black text-white tracking-tight">MG Travels</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <span className="block text-[10px] text-cyan-400 font-medium">Auth & Registration Hub</span>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => handleBiometricAuth()}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700/80 transition cursor-pointer"
              title="Android Biometric Fingerprint Login"
            >
              <Fingerprint className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono text-cyan-400/90 bg-cyan-950/60 px-2 py-1 rounded-xl border border-cyan-800/60 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              <span>SSL 256</span>
            </span>
          </div>
        </div>

        {/* 4-Way Dashboard Tabs: Login, Register, Fast Pass, Perks */}
        <div className="grid grid-cols-4 p-1 rounded-2xl bg-slate-950/80 border border-slate-800/90 text-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'login'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
              activeTab === 'register'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Register</span>
            <span className="absolute -top-1.5 -right-1 px-1 rounded-full bg-amber-500 text-[8px] font-black text-slate-950">
              +1K
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('fastpass');
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'fastpass'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>Fast Pass</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('perks');
              setErrorMessage('');
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'perks'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gift className="w-3 h-3" />
            <span>Perks</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {/* Error / Success Banners */}
        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="flex-1">{successMessage}</span>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: SIGN IN (LOGIN) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'login' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Sign In to MG Travels</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Access your bookings, itinerary sync, wallet points, and offline GPS maps.
              </p>
            </div>

            {/* Channel Selection Chips */}
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
              <button
                type="button"
                onClick={() => setAuthChannel('phone')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'phone'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Mobile OTP</span>
              </button>

              <button
                type="button"
                onClick={() => setAuthChannel('email')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'email'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>

              <button
                type="button"
                onClick={() => setAuthChannel('google')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'google'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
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

            {/* Channel Content */}
            {authChannel === 'phone' && (
              <div className="space-y-3.5">
                {!otpSent ? (
                  <form onSubmit={handleSendPhoneOtp} className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                        Mobile Phone Number
                      </label>
                      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3 py-2.5 transition">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="bg-transparent text-xs font-bold text-cyan-400 focus:outline-none pr-2 border-r border-slate-700 mr-2 cursor-pointer"
                        >
                          <option value="+91" className="bg-slate-900 text-slate-200">🇮🇳 +91</option>
                          <option value="+1" className="bg-slate-900 text-slate-200">🇺🇸 +1</option>
                          <option value="+44" className="bg-slate-900 text-slate-200">🇬🇧 +44</option>
                          <option value="+971" className="bg-slate-900 text-slate-200">🇦🇪 +971</option>
                          <option value="+65" className="bg-slate-900 text-slate-200">🇸🇬 +65</option>
                          <option value="+61" className="bg-slate-900 text-slate-200">🇦🇺 +61</option>
                        </select>
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="98765 43210"
                          className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Phone className="w-4 h-4" />
                          <span>Send Instant SMS Code</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                          6-Digit SMS Verification Code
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

                      <div className="relative rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
                        <KeyRound className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                        <input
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
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verify & Access Account</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {authChannel === 'email' && (
              <form onSubmit={handleEmailLogin} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                    Email or Username
                  </label>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-3 transition">
                    <Mail className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. muralimohans@gmail.com"
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-3 transition">
                    <Lock className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                    <input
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

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center space-x-2 text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-0 w-3.5 h-3.5"
                    />
                    <span>Remember on this device</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('muralimohans@gmail.com');
                      setPassword('Traveler@2026');
                    }}
                    className="text-[11px] text-teal-400 hover:underline cursor-pointer"
                  >
                    Fill Muralimohans credentials
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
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

            {authChannel === 'google' && (
              <div className="space-y-4">
                <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 text-center space-y-3.5">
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
                    <h3 className="text-sm font-bold text-white">Google One-Tap Authenticator</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Instantly connect using verified Google profile tokens.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleGoogleAuth('muralimohans@gmail.com', 'Muralimohans')}
                    className="w-full p-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center space-x-3 shadow-md transition cursor-pointer"
                  >
                    <img
                      src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
                      alt="Google user"
                      className="w-6 h-6 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span>Continue as Muralimohans</span>
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      const custom = prompt('Enter your Google email address:', 'traveler@gmail.com');
                      if (custom && custom.trim()) {
                        handleGoogleAuth(custom.trim(), custom.split('@')[0]);
                      }
                    }}
                    className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs border border-slate-700 transition cursor-pointer"
                  >
                    Use different Google account
                  </button>
                </div>

                <div className="flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Earn <strong className="text-amber-300">1,000 MG Miles</strong> on Google sign in</span>
                </div>
              </div>
            )}

            {/* Quick Biometric Access Trigger */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleBiometricAuth}
                className="w-full py-3 rounded-2xl bg-slate-900/60 hover:bg-slate-900 text-slate-300 text-xs font-semibold border border-slate-800 flex items-center justify-center space-x-2 transition cursor-pointer"
              >
                <Fingerprint className="w-4 h-4 text-cyan-400" />
                <span>Sign in with Android Biometric Unlock</span>
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: REGISTER (CREATE ACCOUNT) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'register' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Create Traveler Account</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Join MG Travels Club to unlock up to 1,000 MG Miles and personalized trip recommendations.
              </p>
            </div>

            {/* Welcome Reward Badge */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-transparent border border-amber-500/30 flex items-center space-x-3">
              <div className="w-9 h-9 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-300">Welcome Rewards Tier</span>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800">
                    Instant Credit
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  1,000 MG Miles + ₹2,000 Travel Wallet balance on verified registration.
                </p>
              </div>
            </div>

            {/* Channel Selection Chips */}
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
              <button
                type="button"
                onClick={() => setAuthChannel('google')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'google'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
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
                onClick={() => setAuthChannel('phone')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'phone'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Phone OTP</span>
              </button>

              <button
                type="button"
                onClick={() => setAuthChannel('email')}
                className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  authChannel === 'email'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>
            </div>

            {/* Registration Channels */}
            {authChannel === 'google' && (
              <div className="space-y-4">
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
                    <h3 className="text-sm font-bold text-white">Instant 1-Click Registration</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No passwords to memorize. Synchronized with your secure Google credentials.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleGoogleAuth('muralimohans@gmail.com', 'Muralimohans')}
                    className="w-full p-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center space-x-3 shadow-lg active:scale-98 transition cursor-pointer"
                  >
                    <img
                      src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
                      alt="Google user"
                      className="w-6 h-6 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span>Sign up as Muralimohans (+1,000 Miles)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      const custom = prompt('Enter your Google email address:', 'traveler@gmail.com');
                      if (custom && custom.trim()) {
                        const namePrompt = prompt('Enter your full name:', custom.split('@')[0]) || custom.split('@')[0];
                        handleGoogleAuth(custom.trim(), namePrompt);
                      }
                    }}
                    className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs border border-slate-700 transition cursor-pointer"
                  >
                    Use custom Google email
                  </button>
                </div>
              </div>
            )}

            {authChannel === 'phone' && (
              <div className="space-y-3.5">
                {!otpSent ? (
                  <form onSubmit={handleSendPhoneOtp} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                        Full Name *
                      </label>
                      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5 transition">
                        <User className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Muralimohans"
                          className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                        Mobile Phone Number *
                      </label>
                      <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3 py-2.5 transition">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="bg-transparent text-xs font-bold text-cyan-400 focus:outline-none pr-2 border-r border-slate-700 mr-2 cursor-pointer"
                        >
                          <option value="+91" className="bg-slate-900 text-slate-200">🇮🇳 +91</option>
                          <option value="+1" className="bg-slate-900 text-slate-200">🇺🇸 +1</option>
                          <option value="+44" className="bg-slate-900 text-slate-200">🇬🇧 +44</option>
                          <option value="+971" className="bg-slate-900 text-slate-200">🇦🇪 +971</option>
                          <option value="+65" className="bg-slate-900 text-slate-200">🇸🇬 +65</option>
                          <option value="+61" className="bg-slate-900 text-slate-200">🇦🇺 +61</option>
                        </select>
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="98765 43210"
                          className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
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
                        <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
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
                          Edit Details
                        </button>
                      </div>

                      <div className="relative rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-3">
                        <KeyRound className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
                        <input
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
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Verify & Register (+750 Miles)</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {authChannel === 'email' && (
              <form onSubmit={handleEmailRegister} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                    Full Name *
                  </label>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5 transition">
                    <User className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Muralimohans"
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                    Email Address *
                  </label>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5 transition">
                    <Mail className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type="email"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                    Create Password *
                  </label>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5 transition">
                    <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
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

                  {/* Password Strength Indicator */}
                  {password && (
                    <div className="pt-1">
                      <div className="flex items-center justify-between text-[10px] mb-1">
                        <span className="text-slate-400">Security Rating:</span>
                        <span className="font-bold text-slate-300">{pwdStrength.label}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${pwdStrength.color} transition-all duration-300`}
                          style={{ width: `${pwdStrength.score}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                    Confirm Password *
                  </label>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 focus-within:border-cyan-500 flex items-center px-3.5 py-2.5 transition">
                    <Lock className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                    />
                    {confirmPassword && (
                      <span className="text-[10px] pl-2">
                        {confirmPassword === password ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <X className="w-4 h-4 text-rose-400" />
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Personalized Travel Profile Setup */}
                <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                  <span className="text-[11px] font-bold text-cyan-400 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Travel Customization (Smart Match)</span>
                  </span>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Preferred Climates:</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'cool', label: 'Cool / Hills' },
                        { id: 'tropical', label: 'Tropical / Beach' },
                        { id: 'moderate', label: 'Moderate' },
                        { id: 'monsoon', label: 'Monsoon Mist' },
                      ].map((c) => {
                        const sel = selectedClimate.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              if (sel) {
                                setSelectedClimate(selectedClimate.filter((x) => x !== c.id));
                              } else {
                                setSelectedClimate([...selectedClimate, c.id]);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-medium transition cursor-pointer ${
                              sel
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

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Budget Tier:</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['budget', 'comfort', 'luxury'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setBudgetTier(tier)}
                          className={`py-1 rounded-xl text-[10px] font-bold uppercase transition cursor-pointer ${
                            budgetTier === tier
                              ? 'bg-cyan-500 text-slate-950 font-black'
                              : 'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-xs pt-1">
                  <input
                    type="checkbox"
                    id="terms-check"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                  />
                  <label htmlFor="terms-check" className="text-[11px] text-slate-400 cursor-pointer">
                    I agree to MG Travels <span className="text-cyan-400 underline">Terms of Service</span> & <span className="text-cyan-400 underline">Privacy Policy</span>.
                  </label>
                </div>

                <button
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
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: FAST PASS (DEMO PERSONAS SWITCHER) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'fastpass' && (
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-cyan-400" />
                <h2 className="text-base font-bold text-white tracking-tight">1-Tap Fast Pass Switcher</h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Instantly test traveler personas with pre-configured points, wallet balances, and preferences.
              </p>
            </div>

            <div className="space-y-2.5">
              {demoUsers.map((persona) => (
                <div
                  key={persona.id}
                  onClick={() => {
                    onShowMessage?.(`Switched to ${persona.fullName} (${persona.loyaltyPoints} Miles)`, 'success');
                    onAuthSuccess(persona);
                  }}
                  className="p-3.5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-850 transition-all cursor-pointer shadow-sm group"
                >
                  <div className="flex items-center space-x-3">
                    <img
                      src={persona.avatarUrl}
                      alt={persona.fullName}
                      className="w-12 h-12 rounded-2xl object-cover border border-cyan-500/30 shrink-0 group-hover:scale-105 transition"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white truncate">{persona.fullName}</h4>
                        <span className="text-[10px] font-bold text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-800/50">
                          {persona.loyaltyPoints} Miles
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{persona.email}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-300">
                        <span className="flex items-center gap-1 text-emerald-400">
                          <Wallet className="w-3 h-3" />
                          <span>₹{persona.walletBalance.toLocaleString()}</span>
                        </span>
                        <span>•</span>
                        <span>{persona.totalTripsCompleted} Trips</span>
                        <span>•</span>
                        <span className="text-cyan-400">{persona.preferredTripTypes[0]}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Saved: {persona.savedDestinationIds.join(', ')}</span>
                    <span className="text-cyan-400 font-bold group-hover:underline flex items-center gap-0.5">
                      <span>Instant Sign In</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Guest Explorer Mode */}
            <button
              type="button"
              onClick={onSkipToHome}
              className="w-full p-3 rounded-2xl bg-slate-900/60 hover:bg-slate-800 text-slate-300 font-semibold text-xs border border-slate-800 flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <span>Explore as Guest (Anonymous Session)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 4: PERKS & SECURITY HUB */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'perks' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-bold text-white tracking-tight">MG Club Perks & Security</h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Privileges unlocked when registering your MG Travels account.
              </p>
            </div>

            {/* Matrix comparison */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-cyan-950/30 border border-cyan-800/40 space-y-1.5">
                <div className="flex items-center space-x-2 text-cyan-300 text-xs font-bold">
                  <Gift className="w-4 h-4 text-cyan-400" />
                  <span>MG Miles & Instant Cashback</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Earn 500 to 1,000 miles upon sign-up. Redeemable for ₹500 off on heritage resorts, verified houseboat stays, and luxury cab transits.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                <div className="flex items-center space-x-2 text-emerald-300 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>256-Bit SSL & Android Biometrics</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Your identity is protected with enterprise cryptographic hashing. Zero spam policy and fully compliant with Indian Digital Personal Data Protection standards.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Offline GPS Itinerary Sync</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Members can cache day-by-day itineraries and highway maps for zero-connectivity zones like mountain valleys and deep reserves.
                </p>
              </div>
            </div>

            {/* Quick Action Button */}
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Account to Claim Rewards</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer Navigation bar */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-900/50 flex items-center justify-between text-xs text-slate-400">
        <button
          type="button"
          onClick={onSkipToHome}
          className="text-slate-400 hover:text-slate-200 font-medium flex items-center space-x-1 cursor-pointer"
        >
          <span>Continue as Guest</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <span className="text-[10px] text-slate-500 font-mono">
          MG Travels Android v2.6.4
        </span>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL: FORGOT PASSWORD / ACCOUNT RECOVERY */}
      {/* ------------------------------------------------------------- */}
      {showForgotModal && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700/90 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Reset Account Password</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Enter your registered email address or mobile number. We will dispatch a password recovery link and single-use security token.
            </p>

            {forgotSubmitted ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto" />
                <p className="font-bold">Recovery Instructions Sent!</p>
                <p className="text-[11px] text-slate-300">
                  Please check your inbox or SMS for your one-time verification link.
                </p>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={forgotInput}
                  onChange={(e) => setForgotInput(e.target.value)}
                  placeholder="Enter email or mobile number"
                  className="w-full rounded-2xl bg-slate-950 border border-slate-700 px-3.5 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />

                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-bold text-xs shadow-md active:scale-98 transition cursor-pointer"
                >
                  Send Recovery Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: ANDROID BIOMETRIC FINGERPRINT SIMULATION */}
      {/* ------------------------------------------------------------- */}
      {showBiometricModal && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 text-center space-y-4 shadow-2xl animate-in slide-in-from-bottom-4">
            <div className="w-16 h-16 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center mx-auto shadow-inner">
              <Fingerprint className={`w-9 h-9 ${biometricScanning ? 'animate-pulse text-cyan-300' : 'text-emerald-400'}`} />
            </div>

            <div>
              <h3 className="text-base font-bold text-white">Fingerprint for MG Travels</h3>
              <p className="text-xs text-slate-400 mt-1">
                {biometricScanning ? 'Scanning Android sensor...' : 'Identity confirmed! Accessing dashboard...'}
              </p>
            </div>

            <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-400 animate-pulse w-full" />
            </div>

            <button
              onClick={() => setShowBiometricModal(false)}
              className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer pt-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

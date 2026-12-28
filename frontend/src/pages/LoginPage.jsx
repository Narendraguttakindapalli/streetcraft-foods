import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Store,
  Lock,
  Mail,
  User,
  Phone,
  AlertCircle,
  Shield,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  MonitorSmartphone,
  QrCode,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const ModifiedStallVanIllustration = () => (
  <svg
    viewBox="0 0 680 440"
    className="w-full max-w-xl h-auto drop-shadow-2xl select-none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="StreetCraft Foods daytime modified food van with worker inside and mounted touchscreen"
  >
    <defs>
      <linearGradient id="daySky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="65%" stopColor="#bae6fd" />
        <stop offset="100%" stopColor="#fef3c7" />
      </linearGradient>
      <linearGradient id="vanBodyDay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
      <linearGradient id="interiorWarm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="100%" stopColor="#fde68a" />
      </linearGradient>
      <linearGradient id="kioskScreenDay" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0ea5e9" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>
    </defs>

    <rect x="0" y="0" width="680" height="440" rx="24" fill="url(#daySky)" />

    <circle cx="575" cy="72" r="30" fill="#fde047" opacity="0.95" />
    <circle cx="575" cy="72" r="44" fill="#fef08a" opacity="0.3" />
    <g fill="#ffffff" opacity="0.88">
      <ellipse cx="120" cy="68" rx="42" ry="18" />
      <ellipse cx="150" cy="64" rx="30" ry="15" />
      <ellipse cx="430" cy="58" rx="36" ry="15" />
      <ellipse cx="458" cy="56" rx="26" ry="13" />
    </g>

    <path
      d="M 0 325 Q 90 295 190 320 T 390 315 T 580 318 L 680 325 L 680 370 L 0 370 Z"
      fill="#86efac"
      opacity="0.55"
    />

    <rect x="0" y="348" width="680" height="24" fill="#cbd5e1" />
    <rect x="0" y="368" width="680" height="72" rx="12" fill="#334155" />
    <line
      x1="30"
      y1="404"
      x2="650"
      y2="404"
      stroke="#94a3b8"
      strokeWidth="3"
      strokeDasharray="20 14"
      opacity="0.7"
    />
    <ellipse cx="345" cy="374" rx="255" ry="11" fill="#0f172a" opacity="0.45" />

    {/* ROOFTOP SIGNBOARD */}
    <rect x="165" y="64" width="290" height="46" rx="10" fill="#0f172a" stroke="#f59e0b" strokeWidth="3" />
    <rect x="173" y="71" width="274" height="32" rx="6" fill="#f59e0b" />
    <text
      x="310"
      y="94"
      textAnchor="middle"
      fill="#0f172a"
      fontSize="15"
      fontWeight="900"
      letterSpacing="1.2"
      fontFamily="Inter, Arial, sans-serif"
    >
      STREETCRAFT FOODS
    </text>
    <rect x="235" y="110" width="8" height="14" fill="#475569" />
    <rect x="377" y="110" width="8" height="14" fill="#475569" />

    {/* VAN BODY */}
    <path
      d="M 85 138 Q 85 122 103 122 L 478 122 Q 492 122 496 138 L 496 346 Q 496 356 484 356 L 96 356 Q 85 356 85 344 Z"
      fill="url(#vanBodyDay)"
      stroke="#0f172a"
      strokeWidth="2.5"
    />
    <path
      d="M 496 184 L 552 184 Q 574 184 588 214 L 602 262 Q 608 280 608 302 L 608 342 Q 608 356 594 356 L 496 356 Z"
      fill="#1e293b"
      stroke="#0f172a"
      strokeWidth="2.5"
    />
    <path
      d="M 508 198 L 548 198 Q 564 198 574 220 L 584 252 L 508 252 Z"
      fill="#e0f2fe"
      stroke="#475569"
      strokeWidth="2"
    />
    <line x1="520" y1="206" x2="542" y2="244" stroke="#ffffff" strokeWidth="3" opacity="0.6" />

    <rect x="87" y="314" width="519" height="16" fill="#f59e0b" />
    <rect x="87" y="330" width="519" height="6" fill="#d97706" />
    <rect x="594" y="294" width="14" height="14" rx="4" fill="#fef08a" />
    <rect x="82" y="290" width="8" height="20" rx="3" fill="#ef4444" />

    {/* OPEN SERVING WINDOW */}
    <rect
      x="130"
      y="164"
      width="255"
      height="132"
      rx="8"
      fill="url(#interiorWarm)"
      stroke="#f59e0b"
      strokeWidth="3"
    />
    <line x1="142" y1="208" x2="372" y2="208" stroke="#b45309" strokeWidth="3" />
    <rect x="150" y="186" width="16" height="20" rx="3" fill="#78350f" />
    <rect x="172" y="182" width="18" height="24" rx="3" fill="#92400e" />
    <rect x="330" y="188" width="14" height="18" rx="2" fill="#0f172a" />
    <rect x="350" y="188" width="14" height="18" rx="2" fill="#0f172a" />

    {/* WORKER INSIDE */}
    <path d="M 225 296 L 232 238 Q 258 228 284 238 L 291 296 Z" fill="#0f172a" />
    <path d="M 239 246 L 277 246 L 281 296 L 235 296 Z" fill="#f59e0b" />
    <rect x="249" y="258" width="18" height="6" rx="2" fill="#0f172a" />

    <circle cx="258" cy="212" r="19" fill="#d99b66" />
    <path d="M 238 206 Q 258 186 278 206 Z" fill="#0f172a" />
    <rect x="236" y="204" width="48" height="5" rx="2.5" fill="#f59e0b" />
    <circle cx="251" cy="212" r="2" fill="#1e293b" />
    <circle cx="265" cy="212" r="2" fill="#1e293b" />
    <path d="M 252 220 Q 258 225 264 220" stroke="#7c2d12" strokeWidth="2" fill="none" strokeLinecap="round" />

    <path d="M 234 244 L 210 274" stroke="#d99b66" strokeWidth="8" strokeLinecap="round" />
    <path d="M 282 244 L 304 274" stroke="#d99b66" strokeWidth="8" strokeLinecap="round" />

    <rect x="155" y="264" width="32" height="28" rx="4" fill="#475569" />
    <rect x="163" y="256" width="16" height="8" rx="2" fill="#94a3b8" />
    <path d="M 294 276 L 314 276 L 311 292 L 297 292 Z" fill="#ffffff" stroke="#b45309" strokeWidth="1.5" />
    <path d="M 300 269 Q 297 263 302 258" stroke="#92400e" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.6" />
    <path d="M 307 269 Q 304 263 309 258" stroke="#92400e" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.6" />

    <rect x="122" y="293" width="272" height="12" rx="4" fill="#92400e" stroke="#f59e0b" strokeWidth="1.5" />

    <path d="M 124 162 L 146 130 L 392 130 L 390 162 Z" fill="#b45309" stroke="#f59e0b" strokeWidth="2" />
    <line x1="175" y1="130" x2="165" y2="162" stroke="#fef3c7" strokeWidth="5" opacity="0.35" />
    <line x1="225" y1="130" x2="215" y2="162" stroke="#fef3c7" strokeWidth="5" opacity="0.35" />
    <line x1="275" y1="130" x2="265" y2="162" stroke="#fef3c7" strokeWidth="5" opacity="0.35" />
    <line x1="325" y1="130" x2="315" y2="162" stroke="#fef3c7" strokeWidth="5" opacity="0.35" />
    <line x1="375" y1="130" x2="365" y2="162" stroke="#fef3c7" strokeWidth="5" opacity="0.35" />

    {/* MOUNTED TOUCHSCREEN */}
    <rect x="402" y="168" width="78" height="120" rx="9" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
    <rect x="409" y="176" width="64" height="98" rx="5" fill="url(#kioskScreenDay)" />
    <rect x="414" y="182" width="54" height="12" rx="3" fill="#0f172a" opacity="0.65" />
    <text
      x="441"
      y="191"
      textAnchor="middle"
      fill="#fbbf24"
      fontSize="7"
      fontWeight="800"
      fontFamily="Inter, Arial, sans-serif"
    >
      ORDER HERE
    </text>
    <rect x="414" y="199" width="25" height="22" rx="3" fill="#ffffff" opacity="0.92" />
    <rect x="443" y="199" width="25" height="22" rx="3" fill="#ffffff" opacity="0.92" />
    <rect x="414" y="225" width="25" height="22" rx="3" fill="#ffffff" opacity="0.92" />
    <rect x="443" y="225" width="25" height="22" rx="3" fill="#ffffff" opacity="0.92" />
    <rect x="414" y="253" width="54" height="15" rx="4" fill="#f59e0b" />
    <text
      x="441"
      y="263"
      textAnchor="middle"
      fill="#0f172a"
      fontSize="6.5"
      fontWeight="800"
      fontFamily="Inter, Arial, sans-serif"
    >
      PAY &amp; TOKEN
    </text>
    <circle cx="441" cy="281" r="2.5" fill="#64748b" />
    <text
      x="441"
      y="304"
      textAnchor="middle"
      fill="#cbd5e1"
      fontSize="8.5"
      fontWeight="700"
      fontFamily="Inter, Arial, sans-serif"
    >
      TOUCHSCREEN
    </text>

    <rect x="348" y="271" width="22" height="22" rx="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
    <rect x="352" y="275" width="6" height="6" fill="#0f172a" />
    <rect x="360" y="275" width="6" height="6" fill="#0f172a" />
    <rect x="352" y="283" width="6" height="6" fill="#0f172a" />
    <rect x="361" y="284" width="4" height="4" fill="#f59e0b" />

    <circle cx="178" cy="354" r="34" fill="#0f172a" stroke="#475569" strokeWidth="3" />
    <circle cx="178" cy="354" r="18" fill="#cbd5e1" />
    <circle cx="178" cy="354" r="7" fill="#334155" />
    <circle cx="536" cy="354" r="34" fill="#0f172a" stroke="#475569" strokeWidth="3" />
    <circle cx="536" cy="354" r="18" fill="#cbd5e1" />
    <circle cx="536" cy="354" r="7" fill="#334155" />
  </svg>
);

const LoginPage = () => {
  const { user, ownerExists, loading, login, setupOwner } = useAuth();
  const navigate = useNavigate();

  // View modes: 'login' | 'signup' | 'forgot_email' | 'forgot_otp'
  const [viewMode, setViewMode] = useState('login');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Owner Sign Up fields
  const [signupData, setSignupData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    signupKey: '',
  });
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);
  const [showInviteKey, setShowInviteKey] = useState(false);

  // Forgot Password OTP fields
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !ownerExists) {
      setViewMode('signup');
    }
  }, [loading, ownerExists]);

  useEffect(() => {
    if (!loading && user) {
      navigate(user.role === 'owner' ? '/owner/dashboard' : '/worker/home', {
        replace: true,
      });
    }
  }, [user, loading, navigate]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail, loginPassword);
      navigate(
        loggedUser.role === 'owner' ? '/owner/dashboard' : '/worker/home',
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to sign in. Check your connection and credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (signupData.password !== signupData.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const createdOwner = await setupOwner({
        name: signupData.name,
        phone: signupData.phone,
        email: signupData.email,
        password: signupData.password,
        signupKey: signupData.signupKey,
      });
      navigate(
        createdOwner.role === 'owner' ? '/owner/dashboard' : '/worker/home',
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to create owner account. Please check your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail });
      setSuccessMsg(res.data.message);
      setViewMode('forgot_otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email: resetEmail,
        otp,
        newPassword,
      });
      setSuccessMsg(res.data.message);
      setLoginEmail(resetEmail);
      setLoginPassword('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setViewMode('login');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const holdToPeekProps = (setter) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      setter(true);
    },
    onPointerUp: () => setter(false),
    onPointerLeave: () => setter(false),
    onPointerCancel: () => setter(false),
    onBlur: () => setter(false),
    onContextMenu: (e) => e.preventDefault(),
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col justify-between p-5 sm:p-8 lg:p-10">
      {/* TOP BAR */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white block">
              StreetCraft Foods
            </span>
            <span className="text-xs text-amber-400 font-semibold">
              Modified Street Stall Management
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live Operations
        </span>
      </div>

      {/* UNIFIED CENTER CONTENT */}
      <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center my-6">
        {/* LEFT: DAYTIME MODIFIED FOOD VAN */}
        <section className="order-2 lg:order-1 flex flex-col items-center">
          <ModifiedStallVanIllustration />

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-700/70 text-slate-200">
              <MonitorSmartphone className="w-3.5 h-3.5 text-amber-400" />
              Stall Touchscreen Kiosk
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-700/70 text-slate-200">
              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              Mobile QR &amp; UPI Tokens
            </span>
          </div>
        </section>

        {/* RIGHT: SIGN IN / OWNER SIGN UP / FORGOT PASSWORD */}
        <section className="order-1 lg:order-2 flex items-center justify-center">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-700/50">
            <div className="bg-slate-950 px-6 pt-6 pb-5 text-center">
              <div className="w-11 h-11 mx-auto rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center mb-2.5 shadow-lg">
                <Store className="w-5 h-5" />
              </div>
              <h1 className="text-lg font-extrabold text-white tracking-tight">
                {viewMode === 'forgot_email' || viewMode === 'forgot_otp'
                  ? 'Owner Password Reset'
                  : viewMode === 'signup'
                  ? !ownerExists
                    ? 'First-Time Owner Setup'
                    : 'New Owner Sign Up'
                  : 'Sign In to StreetCraft Foods'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {viewMode === 'forgot_email' || viewMode === 'forgot_otp'
                  ? 'Verify via 6-digit Email OTP'
                  : viewMode === 'signup'
                  ? 'Create a Business Owner account'
                  : 'Owner & Stall Staff Portal'}
              </p>

              {/* SIGN IN / OWNER SIGN UP SWITCH */}
              {(viewMode === 'login' || viewMode === 'signup') && (
                <div className="mt-4 grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    disabled={!ownerExists}
                    onClick={() => {
                      setError('');
                      setSuccessMsg('');
                      setViewMode('login');
                    }}
                    className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      viewMode === 'login'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setSuccessMsg('');
                      setViewMode('signup');
                    }}
                    className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === 'signup'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    New Owner Sign Up
                  </button>
                </div>
              )}
            </div>

            {/* VIEW 1: LOGIN */}
            {viewMode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="p-6 sm:p-7 space-y-4">
                {successMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        setError('');
                      }}
                      placeholder="owner@streetcraftfoods.in"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(loginEmail || '');
                        setError('');
                        setSuccessMsg('');
                        setViewMode('forgot_email');
                      }}
                      className="text-xs font-semibold text-amber-600 hover:text-amber-700 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Hold eye icon to peek"
                      className="w-full pl-10 pr-11 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      title="Hold to view password"
                      {...holdToPeekProps(setShowLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                    >
                      {showLoginPassword ? (
                        <Eye className="w-4 h-4 text-amber-600" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm rounded-xl transition shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            )}

            {/* VIEW 2: NEW OWNER SIGN UP */}
            {viewMode === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="p-6 sm:p-7 space-y-3.5">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                  <Shield className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    {!ownerExists
                      ? 'No owner exists yet. Create your primary Business Owner account below.'
                      : 'Enter the secret Owner Invite Key (from backend/.env) to register an additional Owner account.'}
                  </span>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={signupData.name}
                        onChange={(e) =>
                          setSignupData({ ...signupData, name: e.target.value })
                        }
                        placeholder="Owner Name"
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={signupData.phone}
                        onChange={(e) =>
                          setSignupData({ ...signupData, phone: e.target.value })
                        }
                        placeholder="9876543210"
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Owner Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={signupData.email}
                      onChange={(e) =>
                        setSignupData({ ...signupData, email: e.target.value })
                      }
                      placeholder="owner@gmail.com"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showSignupPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={signupData.password}
                        onChange={(e) =>
                          setSignupData({ ...signupData, password: e.target.value })
                        }
                        placeholder="Min 6 chars"
                        className="w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        title="Hold to view password"
                        {...holdToPeekProps(setShowSignupPass)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                      >
                        {showSignupPass ? (
                          <Eye className="w-4 h-4 text-amber-600" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showSignupConfirm ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={signupData.confirmPassword}
                        onChange={(e) =>
                          setSignupData({
                            ...signupData,
                            confirmPassword: e.target.value,
                          })
                        }
                        placeholder="Re-enter"
                        className="w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        title="Hold to view password"
                        {...holdToPeekProps(setShowSignupConfirm)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                      >
                        {showSignupConfirm ? (
                          <Eye className="w-4 h-4 text-amber-600" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {ownerExists && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Owner Invite Key *
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showInviteKey ? 'text' : 'password'}
                        required
                        value={signupData.signupKey}
                        onChange={(e) =>
                          setSignupData({ ...signupData, signupKey: e.target.value })
                        }
                        placeholder="Enter OWNER_SIGNUP_KEY"
                        className="w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        title="Hold to view invite key"
                        {...holdToPeekProps(setShowInviteKey)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                      >
                        {showInviteKey ? (
                          <Eye className="w-4 h-4 text-amber-600" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm rounded-xl transition shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Creating Owner Account...' : 'Create Owner Account'}
                </button>
              </form>
            )}

            {/* VIEW 3: FORGOT PASSWORD EMAIL */}
            {viewMode === 'forgot_email' && (
              <form onSubmit={handleSendOtp} className="p-6 sm:p-7 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('login');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>

                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Owner Only:</strong> Enter your registered Owner Gmail address
                  to receive a 6-digit OTP.{' '}
                  <em>
                    (Workers: please ask the Owner to reset your password from the
                    Workers page.)
                  </em>
                </p>

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Registered Owner Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm rounded-xl transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Sending OTP...' : 'Send 6-Digit OTP'}
                </button>
              </form>
            )}

            {/* VIEW 4: ENTER OTP + NEW PASSWORD */}
            {viewMode === 'forgot_otp' && (
              <form onSubmit={handleResetPassword} className="p-6 sm:p-7 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('forgot_email');
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Email</span>
                </button>

                {successMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    6-Digit OTP Code (sent to {resetEmail})
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm font-bold tracking-widest border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-11 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      title="Hold to view password"
                      {...holdToPeekProps(setShowNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                    >
                      {showNewPassword ? (
                        <Eye className="w-4 h-4 text-amber-600" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full pl-10 pr-11 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      title="Hold to view password"
                      {...holdToPeekProps(setShowConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer select-none touch-none"
                    >
                      {showConfirmPassword ? (
                        <Eye className="w-4 h-4 text-amber-600" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm rounded-xl transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Updating...' : 'Verify OTP & Change Password'}
                </button>

                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={submitting}
                  className="w-full text-center text-xs font-semibold text-amber-600 hover:text-amber-700 cursor-pointer"
                >
                  Didn&apos;t receive it? Resend OTP
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* BOTTOM FOOTER */}
      <div className="max-w-7xl w-full mx-auto pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>Owner Control • Stall Worker Terminals • Customer Ordering</span>
        <span>Secured with JWT &amp; Razorpay</span>
      </div>
    </div>
  );
};

export default LoginPage;
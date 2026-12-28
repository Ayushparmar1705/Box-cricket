import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Zap,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  CalendarCheck,
} from 'lucide-react';
import { usePlayerAuth } from '../hooks/usePlayerAuth';
import CommonModal from '../../Components/Common/CommonModal';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';
import toast from 'react-hot-toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PlayerLogin: React.FC = () => {
  const navigate = useNavigate();
  const {
    isLoading,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    handleLoginChange,
    loginFormData,
    handleLogin,
  } = usePlayerAuth();

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string }>({});

  const validateIdentifier = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) {
      return 'Please enter your email address';
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Please enter a valid email address';
    }
    return undefined;
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    const emailErr = validateIdentifier(loginFormData.email);
    if (emailErr) nextErrors.email = emailErr;

    if (!loginFormData.password.trim()) {
      nextErrors.password = 'Please enter your password';
    } else if (loginFormData.password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (nextErrors.email || nextErrors.password) {
      setLoginErrors(nextErrors);
      return;
    }

    setLoginErrors({});
    handleLogin(e);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateIdentifier(forgotInput);
    if (err) {
      setForgotError(err);
      return;
    }
    setForgotError('');
    setIsSubmittingForgot(true);
    setTimeout(() => {
      setIsSubmittingForgot(false);
      setForgotSent(true);
      toast.success(`Password reset link sent to ${forgotInput.trim()}`);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      <PublicNavbar />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Blue Showcase Panel */}
        <section className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-12 flex-col justify-between">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/20 rounded-full blur-[120px] pointer-events-none" />

          <div className="relative space-y-6 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold">
              <Zap className="w-3.5 h-3.5" />
              <span>TURF OWNER PORTAL</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Manage Your Turf. Grow Every Slot.
            </h1>

            <p className="text-sm text-emerald-100 leading-relaxed">
              Sign in to your BoxCricket Owner account to manage venues, courts, dynamic pricing rules, walk-in slot blocks, staff, and live Razorpay payouts.
            </p>

            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-xl">
              <img
                src="/images/hero-arena.jpg"
                alt="BoxCricket Floodlit Turf Arena"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-4 max-w-lg pt-6">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
              <CalendarCheck className="w-5 h-5 text-emerald-100" />
              <h3 className="text-xs font-bold">Instant Confirmation</h3>
              <p className="text-[11px] text-emerald-100/90">
                Paid bookings confirm automatically without waiting.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-emerald-100" />
              <h3 className="text-xs font-bold">Verified Indian Turfs</h3>
              <p className="text-[11px] text-emerald-100/90">
                KYC-verified AstroTurf, Mat, and Concrete pitches.
              </p>
            </div>
          </div>
        </section>

        {/* Right Form Panel (White) */}
        <section className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-slate-50">
          <div className="w-full max-w-lg space-y-5">
            {/* Segmented Mode Switch */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                className="flex-1 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-xs cursor-default"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('/owner-register')}
                className="flex-1 py-2 rounded-lg text-slate-600 hover:text-emerald-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Create Account
              </button>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Owner Sign In
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                    Owner Portal
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Enter your credentials to access your Owner Dashboard, venues, and slots.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="player-email"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="player-email"
                      type="email"
                      name="email"
                      value={loginFormData.email}
                      onChange={(e) => {
                        handleLoginChange(e);
                        if (loginErrors.email) {
                          setLoginErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder="owner@boxcricket.in"
                      className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                        loginErrors.email
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20'
                      }`}
                    />
                  </div>
                  {loginErrors.email && (
                    <p className="text-[11px] font-medium text-rose-600">{loginErrors.email}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="player-password"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSent(false);
                        setForgotError('');
                        setShowForgotModal(true);
                      }}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="player-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={loginFormData.password}
                      onChange={(e) => {
                        handleLoginChange(e);
                        if (loginErrors.password) {
                          setLoginErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      placeholder="••••••••"
                      className={`w-full bg-slate-50 focus:bg-white border rounded-xl py-3 pl-10 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${
                        loginErrors.password
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {loginErrors.password && (
                    <p className="text-[11px] font-medium text-rose-600">{loginErrors.password}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/20 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs text-slate-600 font-medium">Keep me signed in</span>
                  </label>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>256-Bit SSL</span>
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Owner Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />

      {/* ── MODAL: Forgot Password Recovery ── */}
      <CommonModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        title="Reset Password"
        subtitle="We'll send a recovery link to your registered email address."
        icon={<KeyRound className="w-5 h-5 text-emerald-600" />}
        maxWidth="sm"
        theme="light"
      >
        {forgotSent ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 size={26} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">Check Your Inbox</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Instructions have been sent to <span className="text-slate-900 font-semibold">{forgotInput}</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} noValidate className="space-y-4 text-left pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Registered Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={forgotInput}
                  onChange={(e) => {
                    setForgotInput(e.target.value);
                    if (forgotError) setForgotError('');
                  }}
                  placeholder="owner@boxcricket.in"
                  className={`w-full bg-slate-50 border rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white ${
                    forgotError ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
              </div>
              {forgotError && <p className="text-[11px] font-medium text-rose-600">{forgotError}</p>}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingForgot}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isSubmittingForgot ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>Send Reset Link</span>
                )}
              </button>
            </div>
          </form>
        )}
      </CommonModal>
    </div>
  );
};

export default PlayerLogin;

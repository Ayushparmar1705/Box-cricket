import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Trophy,
  Zap,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
  KeyRound,
  Building2
} from 'lucide-react';
import { usePlayerAuth } from '../hooks/usePlayerAuth';
import CommonModal from '../../Components/Common/CommonModal';
import toast from 'react-hot-toast';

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
    handleLogin
  } = usePlayerAuth();

  // Interactive modal states
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  // Forgot Password submit handler
  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotInput.trim()) {
      toast.error('Please enter your registered email or phone');
      return;
    }
    setIsSubmittingForgot(true);
    setTimeout(() => {
      setIsSubmittingForgot(false);
      setForgotSent(true);
      toast.success(`Password reset link sent to ${forgotInput}`);
    }, 1200);
  };



  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-between font-sans selection:bg-emerald-500 selection:text-white relative">
      {/* ── Top Navigation Bar ── */}
      <header className="w-full border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3.5 z-10 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo */}
          <Link to="/player-login" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm text-white group-hover:bg-emerald-700 transition-colors">
              <Trophy className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                  BoxCricket
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
                  Arena
                </span>
              </div>
              <span className="text-[11px] text-slate-500 tracking-wide block">Player Match & Turf Portal</span>
            </div>
          </Link>

          {/* Right Navigation Links */}
          <div className="flex items-center gap-2.5">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>42 Turfs Open Tonight</span>
            </div>

            <Link
              to="/owner-register"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-all shadow-xs cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Register as Owner</span>
              <span className="sm:hidden">Owner</span>
            </Link>

            <Link
              to="/player-register"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs cursor-pointer"
            >
              <span>Create Account</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Main Content Area ── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

          {/* ════ LEFT COLUMN: Clean Basic Brand Side ════ */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              <span>PLAYER PORTAL</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Step Onto The Turf.{' '}
                <span className="text-emerald-600">
                  Own Every Ball.
                </span>
              </h1>
              <p className="text-slate-600 text-sm leading-relaxed">
                Sign in to your BoxCricket account to book courts in seconds, join weekend tournaments, and manage your team bookings.
              </p>
            </div>

            {/* Quick basic highlights */}
            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Instant Turf Booking</h4>
                  <p className="text-[11px] text-slate-500">Reserve slots in real time under floodlights</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Tournaments & Matches</h4>
                  <p className="text-[11px] text-slate-500">Compete in box cricket leagues and view stats</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs">
                <div className="w-9 h-9 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Verified Venues</h4>
                  <p className="text-[11px] text-slate-500">Top-rated AstroTurf courts with pro amenities</p>
                </div>
              </div>
            </div>
          </div>

          {/* ════ RIGHT COLUMN: Clean Elevated Login Card ════ */}
          <div className="lg:col-span-7 w-full max-w-md mx-auto">
            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-md relative overflow-hidden">
              {/* Top Accent Line */}
              <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500" />

              {/* Segmented Tab Bar */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs w-full sm:w-auto">
                  <button
                    type="button"
                    className="flex-1 sm:flex-none px-4 py-1.5 rounded-lg bg-white text-slate-900 font-bold shadow-xs text-xs cursor-default"
                  >
                    Player Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/player-register')}
                    className="flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 font-semibold transition-colors text-xs cursor-pointer"
                  >
                    Create Account
                  </button>
                </div>
              </div>

              {/* Card Title */}
              <div className="mb-5">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <span>Welcome Back!</span>
                  <span className="text-xl">🏏</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Sign in to manage your turf bookings, tournament passes, and match statistics.
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email / Phone Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="player-email"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Email Address or Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="player-email"
                      type="text"
                      name="email"
                      value={loginFormData.email}
                      onChange={handleLoginChange}
                      required
                      placeholder="player@boxcricket.com or 9876543210"
                      className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* Password Field */}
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
                      onChange={handleLoginChange}
                      required
                      placeholder="••••••••"
                      className="w-full bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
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
                </div>

                {/* Remember Me & Security Badge */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/20 focus:ring-offset-0 transition-colors accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs text-slate-700 font-medium">Keep me signed in</span>
                  </label>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>256-Bit SSL</span>
                  </span>
                </div>

                {/* Primary CTA Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Authenticating Player...</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Arena & Book Slots</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Footer Switch */}
              <div className="mt-6 pt-4 border-t border-slate-200 text-center">
                <p className="text-xs text-slate-600">
                  Don't have a player account yet?{' '}
                  <Link
                    to="/player-register"
                    className="font-bold text-emerald-600 hover:text-emerald-700 underline underline-offset-2 ml-1"
                  >
                    Create Profile →
                  </Link>
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* ── MODAL: Forgot Password Recovery ── */}
      <CommonModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        title="Reset Player Password"
        subtitle="We'll send you an encrypted recovery code or magic link."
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
              <h4 className="text-sm font-bold text-slate-900 mb-1">Check Your Inbox / SMS</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Instructions have been sent to <span className="text-slate-900 font-semibold">{forgotInput}</span>. Click the link to update your credentials.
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
          <form onSubmit={handleForgotSubmit} className="space-y-4 text-left pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Registered Email or Phone
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={forgotInput}
                  onChange={(e) => setForgotInput(e.target.value)}
                  placeholder="e.g. player@boxcricket.com or 9876543210"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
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
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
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

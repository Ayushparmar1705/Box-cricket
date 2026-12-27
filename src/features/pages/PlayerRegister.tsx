import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Zap,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { usePlayerAuth } from '../hooks/usePlayerAuth';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';

const PlayerRegister: React.FC = () => {
  const navigate = useNavigate();
  const {
    isLoading,
    showPassword,
    setShowPassword,
    handleAuthChange,
    handleSignup,
    signupFormData,
  } = usePlayerAuth();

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
              <span>PLAYER REGISTRATION</span>
            </div>

            <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Join India&apos;s Box Cricket Network.
            </h1>

            <p className="text-sm text-emerald-100 leading-relaxed">
              Create your player account in under a minute to reserve floodlit AstroTurf courts, pay via Razorpay, and get instant slot confirmation.
            </p>

            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-xl">
              <img
                src="/images/match-action.jpg"
                alt="Evening Box Cricket Match Under Floodlights"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>

          <div className="relative space-y-4 max-w-lg pt-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
                <Zap className="w-5 h-5 text-emerald-100" />
                <h3 className="text-xs font-bold">Live Slot Calendar</h3>
                <p className="text-[11px] text-emerald-100/90">
                  Real-time open hours across Turf, Mat &amp; Concrete courts.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-emerald-100" />
                <h3 className="text-xs font-bold">Seamless Checkout</h3>
                <p className="text-[11px] text-emerald-100/90">
                  UPI, cards, and net banking via Razorpay.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-emerald-100">
              <div className="flex text-amber-300">
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
              </div>
              <span className="font-bold text-white">4.9/5</span>
              <span>• Trusted by players across India</span>
            </div>
          </div>
        </section>

        {/* Right Form Panel (White) */}
        <section className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-slate-50">
          <div className="w-full max-w-md space-y-5">
            {/* Segmented Mode Switch */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => navigate('/player-login')}
                className="flex-1 py-2 rounded-lg text-slate-600 hover:text-emerald-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                className="flex-1 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-xs cursor-default"
              >
                Create Account
              </button>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Create your player account
                </h2>
                <p className="text-xs text-slate-500">
                  Fill in your details below to get started.
                </p>
              </div>

              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSignup();
                }}
              >
                <div className="space-y-1.5">
                  <label htmlFor="player-name" className="block text-xs font-bold text-slate-700">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="player-name"
                      name="name"
                      type="text"
                      required
                      value={signupFormData.name}
                      onChange={(e) => handleAuthChange(e)}
                      placeholder="Rohit Sharma"
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="player-email" className="block text-xs font-bold text-slate-700">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="player-email"
                      name="email"
                      type="email"
                      required
                      value={signupFormData.email}
                      onChange={(e) => handleAuthChange(e)}
                      placeholder="rohit@example.com"
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="player-phone" className="block text-xs font-bold text-slate-700">
                    Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      id="player-phone"
                      name="phone"
                      type="tel"
                      required
                      maxLength={10}
                      value={signupFormData.phone}
                      onChange={(e) => handleAuthChange(e)}
                      placeholder="9876543210"
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="player-password" className="block text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="player-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={signupFormData.password}
                      onChange={(e) => handleAuthChange(e)}
                      placeholder="Min. 6 characters"
                      className="w-full bg-slate-50 focus:bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-11 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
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

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Player Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-200 text-center">
                <p className="text-xs text-slate-600">
                  Already have an account?{' '}
                  <Link
                    to="/player-login"
                    className="font-bold text-emerald-600 hover:text-emerald-700"
                  >
                    Sign in →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PlayerRegister;

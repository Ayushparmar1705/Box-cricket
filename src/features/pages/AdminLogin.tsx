import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { useLogin } from '../hooks/useLogin';

const AdminLogin: React.FC = () => {
  const {
    email, setEmail,
    password, setPassword,
    showPassword, setShowPassword,
    handleSubmit, isLoading
  } = useLogin();

  return (
    <div className="admin-theme min-h-screen flex bg-[#09090B] text-[#D4D4D8]">

      {/* Left side: Brand / Graphic Area */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#0C0C0F] border-r border-[#27272A] overflow-hidden items-center justify-center p-12">
        {/* Subtle Architectural Grid Pattern */}
        <div className="absolute inset-0 z-0 opacity-25">
          <svg className="absolute w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#27272A" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Understated Ambient Accent */}
        <div className="absolute top-[-15%] left-[-10%] w-[55%] h-[55%] bg-[#8B5CF6]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 text-[#FAFAFA] max-w-xl">
          <div className="inline-flex items-center justify-center p-3 bg-[rgba(139,92,246,0.12)] rounded-[12px] mb-8 border border-[rgba(139,92,246,0.25)]">
            <ShieldCheck className="w-8 h-8 text-[#A78BFA]" />
          </div>
          <h1 className="text-4xl lg:text-5xl font-semibold tracking-[-0.03em] mb-5 text-[#FAFAFA]">
            Box Cricket <br />
            <span className="text-[#A78BFA]">
              Operations Hub
            </span>
          </h1>
          <p className="text-[15px] text-[#A1A1AA] leading-relaxed mb-8">
            Manage court bookings, monitor revenue analytics, and oversee your entire turf operations from a single, secure dashboard.
          </p>

          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-[#141416] rounded-[12px] p-4 border border-[#27272A]">
              <div className="w-10 h-10 bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] rounded-[8px] flex items-center justify-center shrink-0">
                <span className="text-[#A78BFA] font-semibold text-sm">1</span>
              </div>
              <div>
                <h4 className="text-[15px] font-medium text-[#FAFAFA]">Real-time Analytics</h4>
                <p className="text-[13px] text-[#A1A1AA]">Track turf utilization dynamically.</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-[#141416] rounded-[12px] p-4 border border-[#27272A]">
              <div className="w-10 h-10 bg-[#18181B] border border-[#27272A] rounded-[8px] flex items-center justify-center shrink-0">
                <span className="text-[#E4E4E7] font-semibold text-sm">2</span>
              </div>
              <div>
                <h4 className="text-[15px] font-medium text-[#FAFAFA]">Secure Access</h4>
                <p className="text-[13px] text-[#A1A1AA]">Enterprise-grade security controls.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-[#09090B] relative">
        <div className="w-full max-w-[420px] bg-[#141416] border border-[#27272A] rounded-[12px] p-6 sm:p-8">

          <div className="text-center lg:text-left mb-8">
            <div className="lg:hidden inline-flex items-center justify-center p-3 bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] rounded-[12px] mb-5">
              <ShieldCheck className="w-7 h-7 text-[#A78BFA]" />
            </div>
            <h2 className="text-[26px] font-semibold text-[#FAFAFA] tracking-[-0.02em] mb-1.5">Welcome back</h2>
            <p className="text-[14px] text-[#A1A1AA]">Sign in to your administrative account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            <div className="space-y-2 group">
              <label htmlFor="email" className="text-[13px] font-medium text-[#E4E4E7] block">
                Email address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#909099]">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-[42px] bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] pl-10 pr-3.5 text-[14px] text-[#D4D4D8] placeholder-[#909099] transition-all duration-[180ms] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]"
                  placeholder="admin@boxcricket.com"
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <label htmlFor="password" className="text-[13px] font-medium text-[#E4E4E7] block">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#909099]">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-[42px] bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] pl-10 pr-11 text-[14px] text-[#D4D4D8] placeholder-[#909099] transition-all duration-[180ms] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#909099] hover:text-[#FAFAFA] transition-colors duration-[180ms] focus:outline-none cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 accent-[#7C3AED] bg-[#18181B] border-[#3F3F46] rounded cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-[13px] text-[#A1A1AA] cursor-pointer">
                  Remember me
                </label>
              </div>

              <div className="text-[13px]">
                <a href="#" className="font-medium text-[#A78BFA] hover:text-[#FAFAFA] transition-colors duration-[180ms]">
                  Forgot your password?
                </a>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-[42px] flex justify-center items-center px-4 rounded-[8px] text-[14px] font-medium text-white bg-[#7C3AED] hover:bg-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/40 transition-colors duration-[180ms] disabled:opacity-60 disabled:cursor-not-allowed mt-6 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Sign in
                  <ArrowRight className="ml-2 w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-[12px] text-[#909099]">
            Protected by reCAPTCHA and subject to the{' '}
            <Link to="/terms-service" className="font-medium text-[#D4D4D8] hover:text-[#FAFAFA] underline-offset-2 hover:underline">Privacy Policy</Link>{' '}
            and{' '}
            <Link to="/terms-service" className="font-medium text-[#D4D4D8] hover:text-[#FAFAFA] underline-offset-2 hover:underline">Terms of Service</Link>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;

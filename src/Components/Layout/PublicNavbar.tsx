import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, Building2, ArrowRight, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about' },
  { label: 'Contact Us', path: '/contact' },
];

export const PublicNavbar: React.FC = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/home';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-emerald-400 shadow-sm group-hover:bg-emerald-700 group-hover:text-white transition-colors">
            <Trophy className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                BoxCricket
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
                India
              </span>
            </div>
            <span className="text-[10px] text-slate-500 block leading-none">
              Turf &amp; Arena Network
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden sm:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                isActive(item.path)
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-2">
          <Link
            to="/owner-register"
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-all"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Register as Owner</span>
          </Link>
          <Link
            to="/player-login"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-all"
          >
            Sign In
          </Link>
          <Link
            to="/player-register"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="sm:hidden p-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:text-emerald-700 cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                isActive(item.path)
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2">
            <Link
              to="/player-login"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 text-center rounded-xl text-xs font-semibold text-slate-700 border border-slate-200"
            >
              Sign In
            </Link>
            <Link
              to="/player-register"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 text-center rounded-xl text-xs font-bold bg-emerald-600 text-white"
            >
              Get Started
            </Link>
            <Link
              to="/owner-register"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 py-2.5 text-center rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
            >
              Register as Turf Owner
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export const PublicFooter: React.FC = () => (
  <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
      <div className="md:col-span-2 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
            <Trophy className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-base text-white">BoxCricket India</span>
        </div>
        <p className="text-xs leading-relaxed text-slate-400 max-w-md">
          India&apos;s dedicated box cricket &amp; turf booking platform. Discover floodlit AstroTurf courts, lock live slots with instant Razorpay checkout, and manage arenas effortlessly.
        </p>
      </div>

      <div className="space-y-2.5 text-xs">
        <p className="font-bold text-white uppercase tracking-wider text-[11px]">Company</p>
        <ul className="space-y-2">
          <li><Link to="/" className="hover:text-emerald-400 transition-colors">Home</Link></li>
          <li><Link to="/about" className="hover:text-emerald-400 transition-colors">About Us</Link></li>
          <li><Link to="/contact" className="hover:text-emerald-400 transition-colors">Contact Us</Link></li>
          <li><Link to="/support" className="hover:text-emerald-400 transition-colors">Help &amp; FAQ</Link></li>
        </ul>
      </div>

      <div className="space-y-2.5 text-xs">
        <p className="font-bold text-white uppercase tracking-wider text-[11px]">Portals</p>
        <ul className="space-y-2">
          <li><Link to="/player-login" className="hover:text-emerald-400 transition-colors">Player Sign In</Link></li>
          <li><Link to="/player-register" className="hover:text-emerald-400 transition-colors">Player Registration</Link></li>
          <li><Link to="/owner-register" className="hover:text-emerald-400 transition-colors">Turf Owner Onboarding</Link></li>
          <li><Link to="/terms-service" className="hover:text-emerald-400 transition-colors">Terms of Service</Link></li>
        </ul>
      </div>
    </div>

    <div className="border-t border-slate-800 py-4 px-4 sm:px-6 lg:px-8 text-[11px] text-slate-400">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© 2026 BoxCricket India. All rights reserved.</span>
        <span>Built for Indian Box Cricket Communities</span>
      </div>
    </div>
  </footer>
);

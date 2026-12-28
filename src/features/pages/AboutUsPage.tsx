import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';
import { ScrollReveal } from '../../Components/Common/ScrollReveal';

const PILLARS = [
  {
    icon: Zap,
    title: 'Zero-Friction Instant Bookings',
    desc: 'Players view real-time court availability and receive automatic confirmation right after Razorpay payment—zero waiting on manual owner approvals.',
  },
  {
    icon: ShieldCheck,
    title: 'KYC-Verified Turf Network',
    desc: 'Every partner arena completes business & Aadhaar/PAN verification before listing courts on BoxCricket India.',
  },
  {
    icon: MapPin,
    title: 'Built Exclusively for India',
    desc: 'Designed for Indian cities with MapTiler/Leaflet coordinate picking, INR pricing, and local UPI payment support.',
  },
  {
    icon: Building2,
    title: 'All-in-One Owner Suite',
    desc: 'Turf owners manage venues, courts, weekday/weekend pricing rules, staff permissions, reviews, and Razorpay payouts in one dashboard.',
  },
];

const STATS = [
  { value: '100%', label: 'Auto-Confirmed Paid Slots' },
  { value: '24/7', label: 'Live Online Availability' },
  { value: '3 Surface Types', label: 'Turf, Mat & Concrete' },
  { value: 'India', label: 'Dedicated Turf Network' },
];

export default function AboutUsPage() {
  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="bg-gradient-to-b from-blue-50 via-white to-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ABOUT BOXCRICKET INDIA</span>
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
                Built for India&apos;s{' '}
                <span className="text-emerald-600">Box Cricket Turf Owners</span>
              </h1>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                BoxCricket started with a clear mission: replace manual phone-call bookings, double-booked slots, and spreadsheet payouts with a dedicated Owner Operations Portal—while players discover and book your turfs on the BoxCricket Mobile App.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/owner-login"
                  className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm shadow-emerald-600/20 transition-all"
                >
                  <span>Owner Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/owner-register"
                  className="px-5 py-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 inline-flex items-center gap-2 transition-all"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Register as Turf Owner</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-slate-100">
                <img
                  src="/cricket-box-arena.jpg"
                  alt="BoxCricket Floodlit AstroTurf Arena"
                  className="w-full h-72 sm:h-80 object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Stats Strip */}
        <section className="bg-emerald-600 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((stat) => (
              <div key={stat.label} className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold">{stat.value}</p>
                <p className="text-xs text-emerald-100 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mission & Vision */}
        <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-8 rounded-3xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">Our Mission</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Make discovering and booking quality box cricket courts effortless across every Indian city—with transparent hourly rates, distributed slot locking, and instant digital booking passes.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-emerald-50/60 border border-emerald-200 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">Built for Turf Owners</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              From walk-in slot blocking and maintenance windows to Razorpay payouts, staff management, and revenue charts, BoxCricket gives venue owners complete control without spreadsheets.
            </p>
          </div>
        </section>

        {/* Core Pillars */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                What Sets Us Apart
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Engineered for Real Ground Operations
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-4 hover:border-emerald-300 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Community Values + CTA */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-slate-900 to-emerald-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-emerald-600/15">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-100">
                <Award className="w-4 h-4" />
                <span>Trusted Platform • Instant Confirmation</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold">
                Ready to List &amp; Manage Your Arena?
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
                Onboard your box cricket turf in minutes and manage courts, slots, pricing, staff, and payouts from one portal.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/owner-register"
                className="px-5 py-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-xs inline-flex items-center gap-1.5 transition-all"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Register as Turf Owner</span>
              </Link>
              <Link
                to="/contact"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/25 inline-flex items-center gap-1.5 transition-all"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Contact Our Team</span>
              </Link>
            </div>
          </div>
        </section>
        </ScrollReveal>
      </main>

      <PublicFooter />
    </div>
  );
}

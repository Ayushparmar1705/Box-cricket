import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';
import { ScrollReveal } from '../../Components/Common/ScrollReveal';
import { fetchAllVenuesApi, type VenueItem } from '../services/venueService';

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: 'Real-Time Slot Locking',
    desc: 'Zero double bookings. Live slot availability syncs across web and mobile with distributed locking so two teams never book the same hour.',
  },
  {
    icon: CreditCard,
    title: 'Instant Razorpay Checkout',
    desc: 'Pay seamlessly via UPI, cards, or net banking and receive immediate confirmed booking passes with zero manual waiting.',
  },
  {
    icon: ShieldCheck,
    title: 'KYC-Verified Arenas',
    desc: 'Every turf owner and venue goes through Aadhaar/PAN verification before going live on BoxCricket India.',
  },
  {
    icon: Zap,
    title: 'Dynamic Pricing & Check-In',
    desc: 'Transparent weekday, weekend, and holiday rates with fast on-ground check-in when your squad arrives at the pitch.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Discover Verified Turfs',
    desc: 'Browse box cricket arenas across Indian cities with GPS coordinates, open timings, amenities, and verified ground photos.',
  },
  {
    step: '02',
    title: 'Select Court & Live Slot',
    desc: 'Pick your preferred pitch surface—AstroTurf, Mat, or Concrete—and choose an available hourly slot on the live calendar.',
  },
  {
    step: '03',
    title: 'Pay & Play Under Lights',
    desc: 'Complete instant Razorpay checkout—your slot confirms automatically so your team can walk straight onto the pitch.',
  },
];

const SURFACES = [
  {
    name: 'High-Density AstroTurf',
    tag: 'Most Popular',
    desc: 'Cushioned synthetic grass ideal for fast-paced evening box cricket under LED floodlights with consistent bounce.',
  },
  {
    name: 'Pro Cricket Mat',
    tag: 'Tournament Grade',
    desc: 'True-bounce matting pitches engineered for competitive 6-a-side and 8-a-side weekend leagues.',
  },
  {
    name: 'All-Weather Concrete',
    tag: 'High Pace',
    desc: 'Durable hard-court surfaces built for quick-draining play and high-speed tennis-ball cricket.',
  },
];

const FAQS = [
  {
    q: 'Do I need to wait for the turf owner to confirm my booking?',
    a: 'No. As soon as your Razorpay payment succeeds, your slot is confirmed automatically in real time.',
  },
  {
    q: 'Can I book consecutive hours or late-night slots?',
    a: 'Yes! You can select multi-hour durations, including overnight slots that cross midnight, subject to court availability.',
  },
  {
    q: 'How do turf owners list their grounds on BoxCricket?',
    a: 'Click "List Your Turf", create your account, submit Aadhaar/PAN KYC verification, and once approved, add your venues, courts, and pricing rules.',
  },
];

export default function HomePage() {
  const [featuredVenues, setFeaturedVenues] = useState<VenueItem[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchAllVenuesApi(true)
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setFeaturedVenues(list.slice(0, 3));
        }
      })
      .catch(() => {
        // Gracefully hide live strip if offline
      })
      .finally(() => {
        if (!cancelled) setLoadingVenues(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* ── Hero Section (White & Blue) ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>INDIA&apos;S BOX CRICKET &amp; TURF PLATFORM</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Book Floodlit Turfs Across India.{' '}
                <span className="text-emerald-600">Play Without Friction.</span>
              </h1>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
                Discover verified box cricket arenas near you, compare AstroTurf, Mat, and Concrete courts, check real-time slot availability, and lock your match in seconds with instant Razorpay confirmation.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/player-register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all"
                >
                  <span>Book Your First Slot</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/owner-register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-sm border border-emerald-200 transition-all"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Partner as Turf Owner</span>
                </Link>
              </div>

              {/* Trust Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">100%</p>
                  <p className="text-xs text-slate-500">Instant Confirmation</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-emerald-600">24/7</p>
                  <p className="text-xs text-slate-500">Live Slot Calendar</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">4.9★</p>
                  <p className="text-xs text-slate-500">Player Rating</p>
                </div>
              </div>
            </div>

            {/* Hero Image + Floating Card */}
            <div className="lg:col-span-6 relative">
              <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-xl bg-slate-100">
                <img
                  src="/images/hero-arena.jpg"
                  alt="BoxCricket Floodlit AstroTurf Arena in India"
                  className="w-full h-80 sm:h-[420px] object-cover"
                />
              </div>

              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-6 sm:right-6 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Evening &amp; Prime Floodlight Slots Open
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Auto-confirmed via Razorpay • UPI, Cards &amp; NetBanking
                    </p>
                  </div>
                </div>
                <Link
                  to="/player-login"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold text-center shrink-0 transition-colors"
                >
                  Sign In to Book
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Blue Metrics Banner ── */}
        <ScrollReveal>
          <section className="bg-emerald-600 text-white mt-4 sm:mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold">Zero Calls</p>
              <p className="text-xs text-emerald-100 mt-1">100% Online Slot Booking</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold">Real-Time</p>
              <p className="text-xs text-emerald-100 mt-1">Conflict-Free Court Locking</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold">KYC Verified</p>
              <p className="text-xs text-emerald-100 mt-1">Trusted Venue Partners</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold">All-India</p>
              <p className="text-xs text-emerald-100 mt-1">Multi-City Arena Network</p>
            </div>
          </div>
        </section>
        </ScrollReveal>

        {/* ── Live Featured Venues ── */}
        {(loadingVenues || featuredVenues.length > 0) && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Live On BoxCricket
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Featured Box Cricket Venues
                </h2>
              </div>
              <Link
                to="/player-login"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
              >
                <span>Sign in to view all arenas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loadingVenues ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-64 rounded-2xl bg-slate-100 border border-slate-200 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredVenues.map((venue) => (
                  <div
                    key={venue.id}
                    className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between hover:border-emerald-300 hover:shadow-md transition-all"
                  >
                    <div className="h-44 bg-slate-100 relative overflow-hidden">
                      {venue.imageUrl ? (
                        <img
                          src={venue.imageUrl}
                          alt={venue.venue_name || venue.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src="/cricket-box-arena.jpg"
                          alt={venue.venue_name || venue.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-5 space-y-2.5">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {venue.venue_name || venue.name}
                      </h3>
                      {venue.address && (
                        <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{venue.address}</span>
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          {venue.opening_time?.slice(0, 5) || '06:00'} – {venue.closing_time?.slice(0, 5) || '23:00'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Editorial Match Action Showcase (Image + Content) ── */}
        <ScrollReveal>
        <section className="bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-white">
                <img
                  src="/images/match-action.jpg"
                  alt="Friends playing evening box cricket match under floodlights"
                  className="w-full h-72 sm:h-96 object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200">
                <Users className="w-3.5 h-3.5" />
                <span>FOR PLAYERS &amp; SQUADS</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                Organize Evening Matches &amp; Corporate Leagues Effortlessly
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Whether it&apos;s an after-work 6-a-side clash or a weekend knockout tournament, BoxCricket lets your team check open floodlit slots, view transparent hourly rates, and pay securely in under a minute.
              </p>

              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Live slot availability—booked and blocked hours are automatically greyed out</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Instant booking confirmation on Razorpay payment success</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Easy cancellations and verified venue reviews from real players</span>
                </li>
              </ul>

              <div className="pt-1">
                <Link
                  to="/player-register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                >
                  <span>Create Player Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
        </ScrollReveal>

        {/* ── How It Works ── */}
        <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Simple 3-Step Flow
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              From Discovery to First Ball in Seconds
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              No back-and-forth phone calls or waiting for manual confirmations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 hover:border-emerald-300 transition-colors"
              >
                <span className="inline-block text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  STEP {item.step}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Pitch Surfaces ── */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="bg-emerald-50/60 border-y border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Court Surfaces
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Choose the Pitch That Matches Your Game
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SURFACES.map((surface) => (
                <div
                  key={surface.name}
                  className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                      <Layers className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      {surface.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{surface.name}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{surface.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── For Turf Owners Showcase (Content + Complex Image) ── */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <Building2 className="w-3.5 h-3.5" />
              <span>FOR TURF OWNERS &amp; OPERATORS</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              Automate Your Box Cricket Arena &amp; Maximize Court Utilization
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Manage multiple venues and courts from one modern dashboard. Set dynamic weekday, weekend, and holiday pricing, block walk-in or maintenance slots, verify player check-ins, and track live Razorpay payouts.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-900">Dynamic Pricing Rules</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Weekday, weekend &amp; holiday rates</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-900">Walk-In Slot Blocking</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Block maintenance or offline games</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-900">Staff &amp; Check-In Control</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Role-based venue staff access</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-slate-900">Live Revenue Analytics</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Real-time payouts &amp; booking trends</p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/owner-register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
              >
                <span>Register as Turf Owner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-slate-100">
              <img
                src="/images/turf-complex.jpg"
                alt="Multi-court Indian Box Cricket Turf Complex"
                className="w-full h-72 sm:h-96 object-cover"
              />
            </div>
          </div>
        </section>

        {/* ── Platform Capabilities Grid ── */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Platform Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Everything Players &amp; Owners Rely On
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Quick FAQs ── */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Frequently Asked Questions
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Got Questions? We Have Answers.
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq) => (
              <div
                key={faq.q}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1.5"
              >
                <h3 className="text-sm font-bold text-slate-900">{faq.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              to="/contact"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
            >
              <span>Have another question? Contact our team</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* ── Bottom Blue CTA Banner ── */}
        </ScrollReveal>
        <ScrollReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-slate-900 to-emerald-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xl shadow-emerald-600/20">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-100">
                <Star className="w-4 h-4 fill-current" />
                <span>Trusted by Box Cricket Communities Across India</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Step Onto the Pitch Tonight with BoxCricket India
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100">
                Sign up in seconds to book floodlit courts, or onboard your turf complex to start accepting instant online bookings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/player-register"
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-xs inline-flex items-center gap-2 transition-all"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/about"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/25 transition-all"
              >
                Learn About Us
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

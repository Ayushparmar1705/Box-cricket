import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  Layers,
  MapPin,
  Sparkles,
  Star,
  Users,
  Zap,
} from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';
import { ScrollReveal } from '../../Components/Common/ScrollReveal';
import { fetchAllVenuesApi, type VenueItem } from '../services/venueService';

const OWNER_MODULES = [
  {
    icon: Building2,
    title: 'Venues & GPS Mapping',
    desc: 'Add your Indian box cricket venues with city selection, MapTiler/Leaflet GPS coordinates, operating hours, and Cloudinary photos.',
  },
  {
    icon: Layers,
    title: 'Court Inventory',
    desc: 'Configure multiple pitches per venue—High-Density AstroTurf, Pro Cricket Mat, or Concrete—with active/inactive status controls.',
  },
  {
    icon: CalendarCheck,
    title: 'Live Slots & Check-In',
    desc: 'Paid Razorpay bookings confirm automatically. Block walk-in or maintenance hours and check players in on arrival.',
  },
  {
    icon: IndianRupee,
    title: 'Dynamic Pricing & Payouts',
    desc: 'Set distinct WEEKDAY, WEEKEND, and HOLIDAY hourly rates and track live Razorpay revenue & payout analytics.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Register & Complete KYC',
    desc: 'Create your owner credentials, enter your business/GSTIN details, and upload Aadhaar & PAN for Super Admin verification.',
  },
  {
    step: '02',
    title: 'Set Up Venues, Courts & Pricing',
    desc: 'Once approved, sign in to add your turf locations, configure individual courts, and define weekday/weekend/holiday hourly rates.',
  },
  {
    step: '03',
    title: 'Accept Auto-Confirmed Bookings',
    desc: 'Players discover your turf on the BoxCricket mobile app and pay via Razorpay—bookings lock and confirm automatically with zero calls.',
  },
];

const SURFACES = [
  {
    name: 'High-Density AstroTurf',
    tag: 'TURF',
    desc: 'Ideal for floodlit evening matches. List multiple AstroTurf courts under one venue with dedicated hourly pricing.',
  },
  {
    name: 'Pro Cricket Mat',
    tag: 'MAT',
    desc: 'Tournament-grade matting pitches. Track court-wise utilization and weekend league bookings from your Owner Dashboard.',
  },
  {
    name: 'All-Weather Concrete',
    tag: 'CONCRETE',
    desc: 'Fast-draining hard courts for all-season play. Toggle court availability or block maintenance windows in one click.',
  },
];

const FAQS = [
  {
    q: 'Who is this web portal built for?',
    a: 'This web portal is built exclusively for Turf Owners (and Platform Admins) to onboard venues, manage courts, set pricing, and track payouts. Players book slots through the BoxCricket Mobile App.',
  },
  {
    q: 'Do I need to manually confirm every player booking?',
    a: 'No. When a player completes Razorpay payment, the booking is automatically confirmed and locked on your Live Slot Calendar—no manual confirmation calls required.',
  },
  {
    q: 'How long does Turf Owner KYC approval take?',
    a: 'Submit your business details along with Aadhaar and PAN in Step 2 of registration. Once Super Admin approves your KYC, sign out and sign back in to open your Owner Dashboard.',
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
        {/* ── Hero Section ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>INDIA&apos;S TURF OWNER &amp; ARENA OPERATIONS PORTAL</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Run Your Box Cricket Turf.{' '}
                <span className="text-emerald-600">Automate Every Booking.</span>
              </h1>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
                Built exclusively for Indian turf owners. Onboard your arena with KYC verification, manage courts and dynamic pricing rules, block walk-in slots, and track real-time Razorpay payouts in one dashboard.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/owner-register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Register as Turf Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/owner-login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-sm border border-emerald-200 transition-all"
                >
                  <span>Owner Sign In</span>
                </Link>
              </div>

              {/* Trust Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">100%</p>
                  <p className="text-xs text-slate-500">Auto-Confirmed Slots</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-emerald-600">6+ Tools</p>
                  <p className="text-xs text-slate-500">Full Arena Suite</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">India</p>
                  <p className="text-xs text-slate-500">Multi-City Network</p>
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
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Zero Manual Booking Confirmations
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Razorpay payments lock &amp; confirm slots automatically
                    </p>
                  </div>
                </div>
                <Link
                  to="/owner-login"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold text-center shrink-0 transition-colors"
                >
                  Open Owner Portal
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Owner Portal Highlights Banner ── */}
        <ScrollReveal>
          <section className="bg-emerald-600 text-white mt-4 sm:mt-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold">Zero Calls</p>
                <p className="text-xs text-emerald-100 mt-1">Automated Online Bookings</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold">Real-Time</p>
                <p className="text-xs text-emerald-100 mt-1">Distributed Slot Locking</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold">Live Charts</p>
                <p className="text-xs text-emerald-100 mt-1">Revenue &amp; Payout Tracking</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold">Staff Access</p>
                <p className="text-xs text-emerald-100 mt-1">Manager &amp; Ground Controls</p>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ── Live Partner Venues ── */}
        {(loadingVenues || featuredVenues.length > 0) && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Live Partner Arenas
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Active Box Cricket Venues on BoxCricket
                </h2>
              </div>
              <Link
                to="/owner-register"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1"
              >
                <span>List your venue here</span>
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
                      <img
                        src={venue.imageUrl || '/cricket-box-arena.jpg'}
                        alt={venue.venue_name || venue.name}
                        className="w-full h-full object-cover"
                      />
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
                          Verified Partner
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Owner Workflow & Slot Control Showcase ── */}
        <ScrollReveal>
          <section className="bg-slate-50 border-y border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-white">
                  <img
                    src="/images/match-action.jpg"
                    alt="Evening box cricket match hosted on a partner arena"
                    className="w-full h-72 sm:h-96 object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200">
                  <Zap className="w-3.5 h-3.5" />
                  <span>FULL ARENA OPERATIONS</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                  Keep Online Bookings &amp; Walk-In Matches 100% In Sync
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every online Razorpay booking confirms immediately and appears on your Owner Slots calendar. Hosting an offline walk-in game or turf maintenance? Block those hours in one click so mobile players never double-book.
                </p>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Real-time player names, booking durations, and check-in status</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>One-click walk-in &amp; maintenance slot blocks per court</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Assign Manager, Receptionist, or Ground Staff to each venue</span>
                  </li>
                </ul>

                <div className="pt-1">
                  <Link
                    to="/owner-register"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <span>Start Owner Onboarding</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* ── How Owner Onboarding Works ── */}
        <ScrollReveal>
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Simple 3-Step Onboarding
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                How Turf Owners Get Live on BoxCricket
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                From KYC verification to accepting automated online bookings across India.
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
        </ScrollReveal>

        {/* ── Supported Pitch Surfaces ── */}
        <ScrollReveal>
          <section className="bg-emerald-50/60 border-y border-emerald-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Court Surfaces Supported
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Configure Every Pitch Type Under Your Venue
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
        </ScrollReveal>

        {/* ── Owner Dashboard & Analytics Showcase ── */}
        <ScrollReveal>
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                <Users className="w-3.5 h-3.5" />
                <span>OWNER SUITE MODULES</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                Everything Inside Your Owner Dashboard
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Once your KYC is approved, your Owner Suite unlocks end-to-end tools to manage venues, courts, dynamic pricing, staff, reviews, and Razorpay payouts without spreadsheets.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-900">Owner Dashboard</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Live revenue &amp; booking charts</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-900">Slots &amp; Check-In</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Walk-in blocks &amp; player check-in</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-900">Pricing &amp; Staff</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Weekday/Weekend rules &amp; team roles</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-900">Reviews &amp; Payouts</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Player ratings &amp; settlement history</p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/owner-login"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all"
                >
                  <span>Sign In to Owner Dashboard</span>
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
        </ScrollReveal>

        {/* ── Owner Capabilities Grid ── */}
        <ScrollReveal>
          <section className="bg-slate-50 border-y border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Platform Capabilities
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Built for Serious Turf Operators
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {OWNER_MODULES.map((item) => {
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
        </ScrollReveal>

        {/* ── Quick FAQs ── */}
        <ScrollReveal>
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Owner FAQs
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Common Questions From Turf Owners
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
                <span>Need onboarding help? Contact our partner team</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </ScrollReveal>

        {/* ── Bottom CTA Banner ── */}
        <ScrollReveal>
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
            <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-slate-900 to-emerald-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xl shadow-emerald-600/20">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-100">
                  <Star className="w-4 h-4 fill-current" />
                  <span>Trusted by Box Cricket Arena Owners Across India</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  Ready to Digitize Your Box Cricket Turf?
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100">
                  Register as a Turf Owner, complete KYC verification, and start accepting instant online bookings from players on the BoxCricket mobile app.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link
                  to="/owner-register"
                  className="px-6 py-3.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-bold text-xs inline-flex items-center gap-2 transition-all"
                >
                  <span>Register as Turf Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/about"
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/25 transition-all"
                >
                  Explore Platform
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

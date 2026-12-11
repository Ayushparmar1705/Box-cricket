import { Link } from 'react-router-dom';
import { ArrowLeft, Building2, ShieldCheck, Mail } from 'lucide-react';

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using BoxCricket (web or mobile app), you agree to be bound by these Terms of Service. If you do not agree, please discontinue use of the platform.',
  },
  {
    title: '2. Use of the Platform',
    body: 'BoxCricket connects players with box cricket turf venues and enables venue owners to manage courts, slots, pricing, and staff. You must be at least 13 years old (or the legal age in your jurisdiction) to create an account and book slots.',
  },
  {
    title: '3. Bookings & Cancellations',
    body: 'All slot bookings are subject to court availability and venue confirmation. Players should arrive at least 10 minutes before their scheduled slot and share their booking ID (#BC) at the turf gate. Cancellations and refunds follow the platform and venue cancellation rules.',
  },
  {
    title: '4. Owner Subscriptions & Billing',
    body: 'BoxCricket offers Starter, Pro Arena, and Enterprise Turf plans for turf owners. Paid subscription plans renew according to the selected billing cycle unless changed or cancelled from the Owner Suite before renewal.',
  },
  {
    title: '5. User Accounts',
    body: 'You are responsible for maintaining the confidentiality of your login credentials and for all activities, bookings, and venue updates performed under your account.',
  },
  {
    title: '6. User Content & Reviews',
    body: 'You retain ownership of reviews, ratings, and venue media you submit on BoxCricket, while granting us a non-exclusive license to display and format that content across the platform.',
  },
  {
    title: '7. Privacy Policy',
    body: 'Your privacy matters to us. We collect and use your profile details, booking history, and payment verification records solely to deliver turf bookings, payouts, gate check-in, and customer support.',
  },
  {
    title: '8. Termination',
    body: 'We reserve the right to suspend or terminate accounts that engage in fraudulent bookings, payment abuse, or conduct that violates these Terms of Service.',
  },
  {
    title: '9. Limitation of Liability',
    body: 'BoxCricket acts as a booking and management platform for independent turf venues and shall not be liable for indirect, incidental, or consequential damages arising from on-ground play or venue operations.',
  },
  {
    title: '10. Governing Law',
    body: 'These Terms shall be governed by and construed in accordance with the applicable laws of India, without regard to conflict of law principles.',
  },
  {
    title: '11. Changes to Terms',
    body: 'We may update these Terms of Service from time to time. Continued use of BoxCricket after updates are posted constitutes acceptance of the revised Terms.',
  },
  {
    title: '12. Contact Us',
    body: 'If you have any questions about these Terms of Service, please contact us at support@boxcricket.com or reach out via our Support page.',
  },
];

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans antialiased">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <Link to="/player-login" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-amber-500 flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-base text-slate-900">BoxCricket</span>
          </Link>

          <div className="flex items-center gap-4 text-xs font-bold">
            <Link to="/support" className="text-slate-600 hover:text-emerald-700 transition-colors">
              Support
            </Link>
            <Link
              to="/player-login"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to App</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Last update: 11 December, 2026</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            These terms outline your rights and responsibilities when using BoxCricket. Please take a moment to read them before getting started.
          </p>

          <div className="mt-8 space-y-6 border-t border-slate-100 pt-8">
            {TERMS_SECTIONS.map((sec) => (
              <section key={sec.title} className="space-y-1.5">
                <h2 className="text-base font-extrabold text-slate-900">{sec.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{sec.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
            <span>©2026 All rights reserved by BoxCricket</span>
            <div className="flex items-center gap-4 font-semibold">
              <Link to="/support" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
                <Mail className="w-3.5 h-3.5" />
                <span>Contact Support</span>
              </Link>
              <Link to="/terms-service" className="text-slate-700 hover:underline">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

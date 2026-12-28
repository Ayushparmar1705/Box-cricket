import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  Mail,
  MessageSquare,
  Phone,
  Send,
  CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const FAQS = [
  {
    q: 'What is BoxCricket and who is it for?',
    a: 'BoxCricket is a turf discovery, slot booking, and venue management platform built for both cricket players and turf owners.',
  },
  {
    q: 'How do I cancel a booked slot?',
    a: 'Open My Bookings in the BoxCricket mobile app or web dashboard and tap Cancel on any upcoming Confirmed or Pending booking.',
  },
  {
    q: 'How do turf owners register and select a subscription?',
    a: 'Register as a Turf Owner, complete KYC verification, and choose your Starter, Pro Arena, or Enterprise plan on your first entry to the Owner Suite.',
  },
  {
    q: 'Is my payment and account data safe?',
    a: 'Yes. All payments are processed securely via Razorpay and your account details are protected with token-based authentication.',
  },
];

export default function SupportPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Booking & Payments');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in your name, email, and message.');
      return;
    }
    setSubmitted(true);
    toast.success('We received your message! We will respond within 48 hours.');
    setMessage('');
  };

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
            <Link to="/terms-service" className="text-slate-600 hover:text-emerald-700 transition-colors">
              Terms of Service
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

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Hero */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-3">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Support</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900">
            We’re Here to Help You!
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Whether you have a question, ran into a glitch, or want to share feedback — reach out and our team will respond within 48 hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Form */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">Contact Our Team</h2>

            {submitted && (
              <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>We received your message! We will respond within 48 hours.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Your Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rohit Sharma"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-emerald-500"
                >
                  <option>Booking & Payments</option>
                  <option>Owner Subscription & Payouts</option>
                  <option>Account & Verification</option>
                  <option>Other Query</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Message</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">
                  By clicking Agree & Send you are agreeing with our{' '}
                  <Link to="/terms-service" className="text-emerald-700 font-bold hover:underline">
                    Terms of Service
                  </Link>
                  .
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Agree & Send</span>
                </button>
              </div>
            </form>
          </div>

          {/* Direct Contact Card */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">Reach Out Directly</h2>
              <a
                href="tel:+919876543210"
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Call Us</div>
                  <div className="text-xs text-slate-500">+91 98765 43210</div>
                </div>
              </a>
              <a
                href="mailto:support@boxcricket.in"
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Email Us</div>
                  <div className="text-xs text-slate-500">support@boxcricket.in</div>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900 mb-4">Frequently Asked Questions</h2>
          <div className="divide-y divide-slate-100">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>©2026 All rights reserved by BoxCricket</span>
          <div className="flex items-center gap-5 font-semibold">
            <Link to="/support" className="hover:text-emerald-700">
              Support
            </Link>
            <Link to="/terms-service" className="hover:text-emerald-700">
              Terms of Service
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}

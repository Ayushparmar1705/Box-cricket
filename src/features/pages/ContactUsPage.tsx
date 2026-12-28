  import React, { useState } from 'react';
  import { Link } from 'react-router-dom';
  import {
    CheckCircle2,
    Clock,
    Mail,
    MapPin,
    MessageSquare,
    Phone,
    Send,
  } from 'lucide-react';
  import toast from 'react-hot-toast';
  import { PublicNavbar, PublicFooter } from '../../Components/Layout/PublicNavbar';
  import { ScrollReveal } from '../../Components/Common/ScrollReveal';

  export default function ContactUsPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [topic, setTopic] = useState('Turf Owner Onboarding & KYC');
    const [message, setMessage] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim() || !email.trim() || !message.trim()) {
        toast.error('Please enter your name, email, and message.');
        return;
      }
      setSubmitted(true);
      toast.success('Message sent! Our team will get back to you within 24–48 hours.');
      setMessage('');
    };

    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
        <PublicNavbar />

        {/* Top Blue-White Header */}
        <section className="bg-gradient-to-b from-blue-50 to-slate-50 border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>CONTACT US</span>
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
              Partner &amp; Owner Support
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Questions about Turf Owner KYC verification, setting up venues &amp; courts, dynamic pricing, or Razorpay payouts? Reach out to our partner support team.
            </p>
          </div>
        </section>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Contact Info Cards */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5">
                <h2 className="text-base font-extrabold text-slate-900">Direct Support Channels</h2>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Email Support</p>
                    <p className="text-xs text-slate-600 mt-0.5">support@boxcricket.in</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Phone Helpline</p>
                    <p className="text-xs text-slate-600 mt-0.5">+91 98765 43210</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Support Hours</p>
                    <p className="text-xs text-slate-600 mt-0.5">Mon – Sun • 8:00 AM – 10:00 PM IST</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Operations Base</p>
                    <p className="text-xs text-slate-600 mt-0.5">Ahmedabad &amp; Bengaluru, India</p>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-emerald-600 text-white space-y-2 shadow-md shadow-emerald-600/15">
                <p className="text-sm font-bold">Looking for quick answers?</p>
                <p className="text-xs text-emerald-100 leading-relaxed">
                  Browse our FAQs covering slot cancellations, KYC verification, and owner payouts.
                </p>
                <Link
                  to="/support"
                  className="inline-block pt-1 text-xs font-bold text-white underline underline-offset-4 hover:text-emerald-100"
                >
                  Visit Help &amp; FAQ →
                </Link>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Send Us a Message</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Fill out the form below and our team will reply to your email address.
                </p>
              </div>

              {submitted && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Thank you! Your message has been received by our support team.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Your Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rahul Patel"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Topic
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    >
                      <option value="Turf Owner Onboarding & KYC">Turf Owner Onboarding &amp; KYC</option>
                      <option value="Venue & Court Setup">Venue &amp; Court Setup</option>
                      <option value="Payouts & Razorpay Settlement">Payouts &amp; Razorpay Settlement</option>
                      <option value="Technical Support">Technical Support</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white resize-none"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Message</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
          </ScrollReveal>
        </main>

        <PublicFooter />
      </div>
    );
  }

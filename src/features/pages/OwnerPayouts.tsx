// ============================================================================
// File: OwnerPayouts.tsx
// Description: Owner Notifications & Payout Settlements (Coming Soon)
// ============================================================================

import { Bell, Clock, ShieldCheck, Sparkles } from 'lucide-react';

export default function OwnerPayouts() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200/90 shadow-sm p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <Bell className="w-7 h-7" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Coming Soon</span>
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Notifications &amp; Payouts
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Real-time booking alerts, today&apos;s match reminders, and automated Razorpay settlement breakdowns are coming soon to your Owner Suite.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-800">Live Match Alerts</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Instant updates for bookings &amp; cancellations
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-800">Payout Settlements</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Per-venue revenue &amp; bank settlement tracking
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

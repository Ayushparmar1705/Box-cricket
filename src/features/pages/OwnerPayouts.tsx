// ============================================================================
// File: OwnerPayouts.tsx
// Description: Owner Notifications, Upcoming Matches Today & Payout Summary
// ============================================================================

import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  IndianRupee,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Building2,
  ArrowUpRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchOwnerSummaryApi,
  type OwnerNotificationItem,
  type VenuePayoutItem,
  type BackendBookingItem
} from '../services/bookingService';
import { fetchMyVenuesApi } from '../services/venueService';
import { getCurrentUserId, isOwner, fetchUserNamesMapApi } from '../services/authService';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

export default function OwnerPayouts() {
  const [isLoading, setIsLoading] = useState(true);
  const [venueNameMap, setVenueNameMap] = useState<Map<number, string>>(new Map());
  const [notifications, setNotifications] = useState<OwnerNotificationItem[]>([]);
  const [upcomingToday, setUpcomingToday] = useState<BackendBookingItem[]>([]);
  const [payoutSummary, setPayoutSummary] = useState({
    totalGrossRevenue: 0,
    totalPlatformFee: 0,
    totalNetPayout: 0,
    venuePayouts: [] as VenuePayoutItem[],
  });

  const loadSummary = async () => {
    setIsLoading(true);
    try {
      const ownerId = isOwner() ? getCurrentUserId() : null;
      const venuesRes = await fetchMyVenuesApi(true, ownerId).catch(() => ({ data: [] }));
      const venueList = Array.isArray(venuesRes) ? venuesRes : venuesRes?.data || [];

      const map = new Map<number, string>();
      const venueIds: number[] = [];
      venueList.forEach((v: any) => {
        const id = Number(v.id);
        map.set(id, v.venue_name || v.name || `Venue #${id}`);
        venueIds.push(id);
      });
      setVenueNameMap(map);

      const summary = await fetchOwnerSummaryApi(venueIds);
      const todayRows = summary.upcomingToday || [];
      const missingIds = todayRows
        .filter((m) => (m.bookingStatus || '').toUpperCase() !== 'BLOCKED' && !m.userName?.trim())
        .map((m) => Number(m.userId));
      const userNameMap = missingIds.length > 0
        ? await fetchUserNamesMapApi(missingIds)
        : new Map<number, string>();

      setNotifications(summary.notifications || []);
      setUpcomingToday(
        todayRows.map((m) => ({
          ...m,
          userName: m.userName?.trim() || userNameMap.get(Number(m.userId)) || undefined,
        }))
      );
      setPayoutSummary(
        summary.payoutSummary || {
          totalGrossRevenue: 0,
          totalPlatformFee: 0,
          totalNetPayout: 0,
          venuePayouts: [],
        }
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load notifications & payout summary');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20">
        <CommonLoadingBar />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            <span>Notifications & Payout Settlements</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live booking alerts, today's match schedule, and per-venue payout breakdown.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSummary}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs self-start"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Payout KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Gross Slot Revenue
          </div>
          <div className="text-2xl font-extrabold text-slate-900 flex items-center gap-1">
            <IndianRupee className="w-5 h-5 text-emerald-600" />
            <span>{Number(payoutSummary.totalGrossRevenue || 0).toLocaleString('en-IN')}</span>
          </div>
          <p className="text-[11px] text-slate-500">Total active booking value</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">
            Platform Fee (5%)
          </div>
          <div className="text-2xl font-extrabold text-amber-700 flex items-center gap-1">
            <IndianRupee className="w-5 h-5 text-amber-600" />
            <span>{Number(payoutSummary.totalPlatformFee || 0).toLocaleString('en-IN')}</span>
          </div>
          <p className="text-[11px] text-slate-500">Standard Razorpay & platform charge</p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-md space-y-1">
          <div className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider flex items-center justify-between">
            <span>Net Settlement Payable</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-200" />
          </div>
          <div className="text-2xl font-extrabold flex items-center gap-1">
            <IndianRupee className="w-5 h-5" />
            <span>{Number(payoutSummary.totalNetPayout || 0).toLocaleString('en-IN')}</span>
          </div>
          <p className="text-[11px] text-emerald-100">Settled to your registered bank account</p>
        </div>
      </div>

      {/* Upcoming Today + Booking Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Matches Today */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Upcoming Matches Today</span>
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {upcomingToday.length} Today
            </span>
          </div>

          {upcomingToday.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matches scheduled for today yet.
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingToday.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {venueNameMap.get(Number(m.venueId)) || `Venue #${m.venueId}`} · Court #{m.courtId}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3 h-3 text-emerald-600" />
                      <span>
                        {m.startTime} ({m.duration || 1} hr) · {m.userName || `Player #${m.userId}`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900">₹{m.total}</div>
                    <span className="text-[10px] font-bold text-emerald-700">{m.bookingStatus}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booking Alerts / Notifications Feed */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500" />
              <span>Booking Alerts</span>
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Latest {notifications.length}
            </span>
          </div>

          {notifications.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No recent booking notifications.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.bookingId}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-start gap-3"
                >
                  <div className="mt-0.5 shrink-0">
                    {n.status === 'CONFIRMED' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : n.status === 'CANCELLED' ? (
                      <XCircle className="w-4 h-4 text-rose-600" />
                    ) : n.status === 'BLOCKED' ? (
                      <Ban className="w-4 h-4 text-slate-600" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900">{n.message}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {venueNameMap.get(Number(n.venueId)) || `Venue #${n.venueId}`} · {n.bookingDate} at {n.startTime}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Per-Venue Settlement & Payout History Table */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Per-Venue Settlement & Payout History</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-6">Venue</th>
                <th className="py-3.5 px-6">Bookings</th>
                <th className="py-3.5 px-6">Gross Amount</th>
                <th className="py-3.5 px-6">Platform Fee (5%)</th>
                <th className="py-3.5 px-6">Net Payout</th>
                <th className="py-3.5 px-6">Last Booking</th>
                <th className="py-3.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payoutSummary.venuePayouts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No venue payout records yet.
                  </td>
                </tr>
              ) : (
                payoutSummary.venuePayouts.map((vp) => (
                  <tr key={vp.venueId} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-bold text-slate-900">
                      {venueNameMap.get(Number(vp.venueId)) || `Venue #${vp.venueId}`}
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-slate-700">{vp.totalBookings}</td>
                    <td className="py-3.5 px-6 font-bold text-slate-800">
                      ₹{Number(vp.grossAmount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-6 text-amber-700 font-semibold">
                      - ₹{Number(vp.platformFee).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-6 font-extrabold text-emerald-700">
                      ₹{Number(vp.netPayout).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-6 text-slate-500">{vp.lastBookingDate || '—'}</td>
                    <td className="py-3.5 px-6">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {vp.settlementStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

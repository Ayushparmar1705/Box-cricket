// ============================================================================
// File: OwnerDashboard.tsx
// Description: Owner Dashboard Page — ONLY dashboard content
// Layout (sidebar, header) is handled by OwnerLayout.tsx
// ============================================================================

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Layers,
  DollarSign,
  TrendingUp,
  Zap,
  ChevronRight,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

// Services
import { type UserProfile, getCurrentUserId, isOwner, fetchUserNamesMapApi } from '../services/authService';
import { fetchMyVenuesApi, type VenueItem } from '../services/venueService';
import { fetchCourtsApi, type CourtItem } from '../services/courtService';
import { fetchAllBookingsApi } from '../services/bookingService';
import { updateOwnerProfileCache } from '../services/ownerProfileCache';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

interface DashboardBookingRow {
  id: string;
  playerName: string;
  turfName: string;
  date: string;
  timeSlot: string;
  amount: number;
  status: string;
}

interface WeeklyPoint {
  day: string;
  revenue: number;
  slots: number;
}

interface VenueChartPoint {
  name: string;
  revenue: number;
  bookings: number;
}

interface StatusChartPoint {
  name: string;
  value: number;
  color: string;
}

const toLocalIsoDate = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

// ============================================================================
// DASHBOARD COMPONENT — Only dashboard UI, no sidebar/header/layout
// ============================================================================

export default function OwnerDashboard() {
  const navigate = useNavigate();

  // State for stats
  const [user, setUser] = useState<UserProfile | null>(null);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [courts, setCourts] = useState<CourtItem[]>([]);
  const [recentBookings, setRecentBookings] = useState<DashboardBookingRow[]>([]);
  const [totalBookingsCount, setTotalBookingsCount] = useState<number>(0);
  const [totalRevenueAmount, setTotalRevenueAmount] = useState<number>(0);
  const [isLoadingBookings, setIsLoadingBookings] = useState<boolean>(true);
  const [chartMetric, setChartMetric] = useState<'revenue' | 'slots'>('revenue');
  const [weeklyChartData, setWeeklyChartData] = useState<WeeklyPoint[]>([]);
  const [venueRevenueData, setVenueRevenueData] = useState<VenueChartPoint[]>([]);
  const [statusChartData, setStatusChartData] = useState<StatusChartPoint[]>([]);
  const [liveInsights, setLiveInsights] = useState({
    peakHour: '—',
    confirmedRate: '0%',
    avgRatePerHour: 0,
  });

  // Load user and stats on page load
  useEffect(() => {
    try {
      const rawUser = localStorage.getItem('user_profile') || localStorage.getItem('user');
      if (rawUser) {
        setUser(JSON.parse(rawUser));
      }
    } catch {
      // fallback
    }

    const loadStats = async () => {
      try {
        const ownerId = isOwner() ? getCurrentUserId() : null;
        const [venuesRes, courtsRes, bookingsRes] = await Promise.all([
          fetchMyVenuesApi(true, ownerId).catch(() => ({ data: [] })),
          fetchCourtsApi(ownerId ? { ownerId } : undefined).catch(() => []),
          fetchAllBookingsApi().catch(() => []),
        ]);
        const venueList = Array.isArray(venuesRes) ? venuesRes : (venuesRes?.data || []);
        setVenues(venueList);
        const ownerVenueIds = new Set(venueList.map((v: any) => String(v.id)));
        const ownerCourts = (courtsRes || []).filter((c: CourtItem) =>
          ownerVenueIds.has(String(c.venue_id))
        );
        setCourts(ownerCourts);
        updateOwnerProfileCache(ownerId, {
          venues: venueList,
          courts: ownerCourts,
          inventoryUpdatedAt: Date.now(),
        });

        if (Array.isArray(bookingsRes)) {
          const venueMap = new Map<string, string>();
          venueList.forEach((v: any) => venueMap.set(String(v.id), v.venue_name || v.name || `Venue #${v.id}`));

          const ownerBookings = ownerId
            ? bookingsRes.filter((b) => ownerVenueIds.has(String(b.venueId)))
            : bookingsRes;

          setTotalBookingsCount(ownerBookings.length);
          const rev = ownerBookings.reduce((sum, b) => {
            const st = (b.bookingStatus || '').toUpperCase();
            return st === 'CONFIRMED' || st === 'CHECKED_IN' ? sum + Number(b.total || 0) : sum;
          }, 0);
          setTotalRevenueAmount(rev);

          // ── 1. Build Last 7 Days Weekly Chart Data from Live Bookings (local dates) ──
          const now = new Date();
          const last7Days: { iso: string; label: string; revenue: number; slots: number }[] = [];
          for (let i = 6; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const iso = toLocalIsoDate(d);
            const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
            last7Days.push({ iso, label, revenue: 0, slots: 0 });
          }

          // ── 2. Build Per-Venue Revenue & Booking Status Counts ──
          const venueStats = new Map<string, { name: string; revenue: number; bookings: number }>();
          venueList.forEach((v: any) => {
            const vName = v.venue_name || v.name || `Venue #${v.id}`;
            venueStats.set(String(v.id), {
              name: vName.length > 16 ? `${vName.slice(0, 15)}…` : vName,
              revenue: 0,
              bookings: 0,
            });
          });

          const statusCounts = { CONFIRMED: 0, CHECKED_IN: 0, PENDING: 0, BLOCKED: 0, CANCELLED: 0 };
          const hourFreq = new Map<string, number>();
          let settledHours = 0;

          ownerBookings.forEach((b) => {
            const st = (b.bookingStatus || 'PENDING').toUpperCase();
            const amt = Number(b.total || 0);
            const isSettled = st === 'CONFIRMED' || st === 'CHECKED_IN';

            if (st === 'CONFIRMED') statusCounts.CONFIRMED += 1;
            else if (st === 'CHECKED_IN') statusCounts.CHECKED_IN += 1;
            else if (st === 'BLOCKED') statusCounts.BLOCKED += 1;
            else if (st === 'CANCELLED') statusCounts.CANCELLED += 1;
            else statusCounts.PENDING += 1;

            if (st !== 'CANCELLED' && st !== 'BLOCKED') {
              const dayBucket = last7Days.find((d) => d.iso === b.bookingDate);
              if (dayBucket) {
                if (isSettled) dayBucket.revenue += amt;
                dayBucket.slots += 1;
              }

              const vEntry = venueStats.get(String(b.venueId));
              if (vEntry) {
                if (isSettled) vEntry.revenue += amt;
                vEntry.bookings += 1;
              }

              if (b.startTime) {
                const hr = b.startTime.slice(0, 5);
                hourFreq.set(hr, (hourFreq.get(hr) || 0) + 1);
              }
            }

            if (isSettled) {
              settledHours += Number(b.duration || 1);
            }
          });

          setWeeklyChartData(last7Days.map(({ label, revenue, slots }) => ({ day: label, revenue, slots })));
          setVenueRevenueData(Array.from(venueStats.values()));
          setStatusChartData(
            [
              { name: 'Confirmed', value: statusCounts.CONFIRMED, color: '#10b981' },
              { name: 'Checked In', value: statusCounts.CHECKED_IN, color: '#3b82f6' },
              { name: 'Pending', value: statusCounts.PENDING, color: '#f59e0b' },
              { name: 'Blocked', value: statusCounts.BLOCKED, color: '#64748b' },
              { name: 'Cancelled', value: statusCounts.CANCELLED, color: '#f43f5e' },
            ].filter((item) => item.value > 0)
          );

          let topHour = '—';
          let maxFreq = 0;
          hourFreq.forEach((cnt, hr) => {
            if (cnt > maxFreq) {
              maxFreq = cnt;
              topHour = hr;
            }
          });
          const settledCount = statusCounts.CONFIRMED + statusCounts.CHECKED_IN;
          const confPct =
            ownerBookings.length > 0
              ? `${Math.round((settledCount / ownerBookings.length) * 100)}%`
              : '0%';
          const avgHr = settledHours > 0 ? Math.round(rev / settledHours) : 0;
          setLiveInsights({ peakHour: topHour, confirmedRate: confPct, avgRatePerHour: avgHr });

          const sortedBookings = [...ownerBookings].sort((a, b) => {
            const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (tB !== tA) return tB - tA;
            return Number(b.id || 0) - Number(a.id || 0);
          });

          const recentSlice = sortedBookings.slice(0, 6);
          const missingIds = recentSlice
            .filter((b) => (b.bookingStatus || '').toUpperCase() !== 'BLOCKED' && !b.userName?.trim())
            .map((b) => Number(b.userId));
          const userNameMap = missingIds.length > 0
            ? await fetchUserNamesMapApi(missingIds)
            : new Map<number, string>();

          const mapped = recentSlice.map((b) => {
            const st = (b.bookingStatus || 'PENDING').toUpperCase();
            const resolvedPlayer =
              b.userName?.trim() ||
              userNameMap.get(Number(b.userId)) ||
              b.cancellationReason ||
              `Player #${b.userId}`;
            return {
              id: `#${b.id}`,
              playerName: st === 'BLOCKED' ? 'Maintenance Block' : resolvedPlayer,
              turfName: `${b.venueName || venueMap.get(String(b.venueId)) || `Venue #${b.venueId}`} (${b.courtName || `Court #${b.courtId}`})`,
              date: b.bookingDate || '—',
              timeSlot: `${b.startTime || ''} (${b.duration || 1} hr)`,
              amount: Number(b.total || 0),
              status: st,
            };
          });
          setRecentBookings(mapped);
        }
      } catch {
        setRecentBookings([]);
      } finally {
        setIsLoadingBookings(false);
      }
    };

    loadStats();
  }, []);

  // Computed values
  const ownerName = user?.username || 'Turf Owner';
  const totalVenues = venues.length;
  const totalCourts = courts.length;

  return (
    <div className="space-y-8">

      {/* ── Welcome Banner ── */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 bg-gradient-to-br from-emerald-100/60 to-amber-100/40 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>BOX CRICKET OWNER COMMAND CENTER</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, <span className="text-emerald-700">{ownerName}</span> 🏏
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Real-time overview of your turf occupancy, slot booking trends, night floodlight courts,
              and weekly financial yield.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            <button
              onClick={() => navigate('/owner-venues')}
              className="px-5 py-2.5 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-500 transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>Manage Venues</span>
            </button>
            <button
              onClick={() => navigate('/owner-slots')}
              className="px-5 py-2.5 rounded-xl font-bold text-xs text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>View Bookings</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 4 Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Venues Card */}
        <div
          onClick={() => navigate('/owner-venues')}
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 hover:border-emerald-300 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Venues</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{totalVenues}</span>
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-0.5 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              <Check className="w-3 h-3" />
              Active
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Registered box cricket grounds</p>
        </div>

        {/* Courts Card */}
        <div
          onClick={() => navigate('/owner-courts')}
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 hover:border-purple-300 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Courts & Lighting</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{totalCourts}</span>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" />
              Floodlit
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Individual playing courts</p>
        </div>

        {/* Slot Reservations Card */}
        <div
          onClick={() => navigate('/owner-slots')}
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 hover:border-blue-300 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Slot Reservations</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">{totalBookingsCount}</span>
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-0.5 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              <ArrowUpRight className="w-3 h-3" />
              Live
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Night & day matches scheduled</p>
        </div>

        {/* Revenue Card */}
        <div
          onClick={() => navigate('/owner-pricing')}
          className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3 hover:border-amber-300 hover:shadow-md transition-all group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Revenue</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center group-hover:scale-105 transition-transform">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              ₹{totalRevenueAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              Verified
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Total slot fees collected</p>
        </div>
      </div>

      {/* ── Weekly Analytics Chart + Quick Actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart Section */}
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>Last 7 Days Live Revenue & Slot Trends</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live match reservations and revenue computed directly from database bookings
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${chartMetric === 'revenue'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Revenue (₹)
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('slots')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${chartMetric === 'slots'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Slots
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            {isLoadingBookings ? (
              <div className="h-full flex items-center justify-center">
                <CommonLoadingBar />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#0f172a'
                    }}
                    formatter={(value: any) =>
                      chartMetric === 'revenue'
                        ? [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']
                        : [Number(value), 'Booked Slots']
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="#059669"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#revenueGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500 font-medium">Peak Slot Start</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">{liveInsights.peakHour}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500 font-medium">Confirmed Rate</div>
              <div className="text-sm font-bold text-emerald-700 mt-0.5">{liveInsights.confirmedRate}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] text-slate-500 font-medium">Average Rate</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                ₹{liveInsights.avgRatePerHour.toLocaleString('en-IN')} / hr
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Quick Arena Operations</span>
            </h3>

            <div className="space-y-2.5">
              <button
                onClick={() => navigate('/owner-venues')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between cursor-pointer group"
              >
                <span className="group-hover:text-emerald-700 transition-colors">Manage Venues & Turf</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </button>

              <button
                onClick={() => navigate('/owner-courts')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between cursor-pointer group"
              >
                <span className="group-hover:text-emerald-700 transition-colors">Courts & Floodlights Setup</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </button>

              <button
                onClick={() => navigate('/owner-slots')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between cursor-pointer group"
              >
                <span className="group-hover:text-emerald-700 transition-colors">Today's Reservations</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </button>

              <button
                onClick={() => navigate('/owner-pricing')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between cursor-pointer group"
              >
                <span className="group-hover:text-emerald-700 transition-colors">Slot Pricing Simulator</span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Certified Partner Arena</span>
            </div>
            <p className="text-[11px] text-emerald-950/80 leading-relaxed">
              Your turf meets BoxCricket standards for high-density grass and night lighting.
            </p>
          </div>
        </div>
      </div>

      {/* ── Live Venue Revenue & Booking Status Graphs ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-Venue Revenue Bar Chart */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                <span>Revenue by Venue</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Total booking revenue across each of your grounds
              </p>
            </div>
          </div>
          <div className="h-60 w-full">
            {isLoadingBookings ? (
              <div className="h-full flex items-center justify-center">
                <CommonLoadingBar />
              </div>
            ) : venueRevenueData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No venue revenue data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={venueRevenueData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Booking Status Donut Chart */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-500" />
              <span>Booking Status Breakdown</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribution of confirmed, pending, blocked & cancelled slots
            </p>
          </div>
          <div className="h-52 w-full">
            {isLoadingBookings ? (
              <div className="h-full flex items-center justify-center">
                <CommonLoadingBar />
              </div>
            ) : statusChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No booking records yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {statusChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {statusChartData.length > 0 && (
            <div className="flex items-center justify-center gap-4 flex-wrap text-xs">
              {statusChartData.map((s) => (
                <div key={s.name} className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span>
                    {s.name} ({s.value})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Bookings Table ── */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Recent Slot Bookings</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest player reservations across all arenas
            </p>
          </div>
          <button
            onClick={() => navigate('/owner-slots')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 transition-colors"
          >
            <span>View All Bookings</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Booking ID</th>
                <th className="py-3.5 px-4">Player</th>
                <th className="py-3.5 px-4">Venue Ground</th>
                <th className="py-3.5 px-4">Slot Time</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoadingBookings ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <CommonLoadingBar />
                  </td>
                </tr>
              ) : recentBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No bookings found in database yet.
                  </td>
                </tr>
              ) : (
                recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-emerald-700 font-mono">{b.id}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">{b.playerName}</td>
                    <td className="py-3.5 px-4 text-slate-600">{b.turfName}</td>
                    <td className="py-3.5 px-4 text-slate-700 font-semibold">{b.timeSlot}</td>
                    <td className="py-3.5 px-4 font-extrabold text-slate-900">₹{b.amount}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${b.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : b.status === 'CHECKED_IN'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : b.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : b.status === 'BLOCKED'
                                ? 'bg-slate-100 text-slate-700 border border-slate-300'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                      >
                        {b.status.replace('_', ' ')}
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

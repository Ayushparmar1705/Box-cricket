import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  CalendarDays,
  IndianRupee,
  ArrowUpRight,
  Clock,
  Activity,
  CheckCircle2,
  Users,
  TrendingUp,
  Flame,
  Globe2,
  Building2,
  Sparkles,
  ChevronRight,
  FileText,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Link } from 'react-router-dom';
import { fetchAllVenuesApi, type VenueItem } from '../services/venueService';
import { fetchCourtsApi, type CourtItem } from '../services/courtService';
import { getOwnerRequestsApi } from '../services/ProfileService';
import { fetchCountriesApi } from '../services/countryService';
import { fetchStatesApi } from '../services/stateService';
import { fetchCitiesApi } from '../services/cityService';
import { fetchAllBookingsApi, type BackendBookingItem } from '../services/bookingService';
import { fetchUserNamesMapApi } from '../services/authService';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

interface RevenuePoint {
  name: string;
  revenue: number;
  bookings: number;
}

interface PeakHourPoint {
  time: string;
  slots: number;
  peak: boolean;
}

interface VenueSharePoint {
  name: string;
  value: number;
  revenue: number;
  color: string;
}

interface RecentBookingRow {
  id: string;
  userLabel: string;
  venue: string;
  time: string;
  amount: number;
  status: string;
}

const CHART_COLORS = ['#8B5CF6', '#60A5FA', '#34D399', '#FBBF24', '#F472B6', '#A1A1AA'];

const toLocalIsoDate = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const isSettledStatus = (status: string): boolean =>
  status === 'CONFIRMED' || status === 'CHECKED_IN';

const SuperAdminDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('week');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [liveCounts, setLiveCounts] = useState({
    totalVenues: 0,
    activeVenues: 0,
    totalCourts: 0,
    activeCourts: 0,
    countries: 0,
    states: 0,
    cities: 0,
    pendingRequests: 0,
    totalRequests: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    totalRevenue: 0,
  });
  const [weeklyData, setWeeklyData] = useState<RevenuePoint[]>([]);
  const [monthlyData, setMonthlyData] = useState<RevenuePoint[]>([]);
  const [hourlyPeakData, setHourlyPeakData] = useState<PeakHourPoint[]>([]);
  const [venueShareData, setVenueShareData] = useState<VenueSharePoint[]>([]);
  const [recentBookings, setRecentBookings] = useState<RecentBookingRow[]>([]);
  const [peakHourLabel, setPeakHourLabel] = useState<string>('No peak data yet');

  const loadAdminStats = useCallback(async (showSpinner: boolean = true) => {
    if (showSpinner) {
      setIsLoading(true);
    }
    try {
      const [
        activeVenuesRes,
        inactiveVenuesRes,
        courtsRes,
        reqRes,
        countriesRes,
        statesRes,
        citiesRes,
        bookingsRes,
      ] = await Promise.all([
        fetchAllVenuesApi(true).catch(() => []),
        fetchAllVenuesApi(false).catch(() => []),
        fetchCourtsApi().catch(() => []),
        getOwnerRequestsApi().catch(() => []),
        fetchCountriesApi(true).catch(() => ({ data: [] })),
        fetchStatesApi(true).catch(() => ({ data: [] })),
        fetchCitiesApi(true).catch(() => ({ data: [] })),
        fetchAllBookingsApi().catch(() => []),
      ]);

      const activeVenuesList: VenueItem[] = Array.isArray(activeVenuesRes) ? activeVenuesRes : [];
      const inactiveVenuesList: VenueItem[] = Array.isArray(inactiveVenuesRes) ? inactiveVenuesRes : [];
      const allVenuesById = new Map<string, VenueItem>();
      [...activeVenuesList, ...inactiveVenuesList].forEach((v) => {
        if (v?.id !== undefined && v?.id !== null) {
          allVenuesById.set(String(v.id), v);
        }
      });

      const venueNameMap = new Map<string, string>();
      allVenuesById.forEach((v, id) => {
        venueNameMap.set(id, v.venue_name || v.name || `Venue #${id}`);
      });

      const courtsList: CourtItem[] = Array.isArray(courtsRes) ? courtsRes : [];
      const activeCourtsCount = courtsList.filter((c) => c.status === 'ACTIVE').length;

      const reqList = Array.isArray(reqRes) ? reqRes : reqRes?.data || [];
      const pendingRequests = reqList.filter(
        (r: { status?: string }) => (r?.status || '').toUpperCase() === 'PENDING'
      ).length;

      const countriesList = Array.isArray(countriesRes) ? countriesRes : countriesRes?.data || [];
      const statesList = Array.isArray(statesRes) ? statesRes : statesRes?.data || [];
      const citiesList = Array.isArray(citiesRes) ? citiesRes : citiesRes?.data || [];
      const bookingsList: BackendBookingItem[] = Array.isArray(bookingsRes) ? bookingsRes : [];

      let totalRevenue = 0;
      let confirmedBookings = 0;

      // Last 7 days buckets (local date to avoid UTC off-by-one)
      const now = new Date();
      const last7Days: { iso: string; name: string; revenue: number; bookings: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        last7Days.push({
          iso: toLocalIsoDate(d),
          name: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          revenue: 0,
          bookings: 0,
        });
      }
      const last7Map = new Map(last7Days.map((d) => [d.iso, d]));

      // Last 4 weeks buckets (rolling 28 days)
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekBuckets: RevenuePoint[] = [
        { name: 'Week 1', revenue: 0, bookings: 0 },
        { name: 'Week 2', revenue: 0, bookings: 0 },
        { name: 'Week 3', revenue: 0, bookings: 0 },
        { name: 'Week 4', revenue: 0, bookings: 0 },
      ];

      // Hourly & per-venue accumulators
      const hourCounts = new Map<string, number>();
      const venueTotals = new Map<string, { name: string; revenue: number; bookings: number }>();

      bookingsList.forEach((b) => {
        const st = (b.bookingStatus || 'PENDING').toUpperCase();
        const amt = Number(b.total || 0);
        const settled = isSettledStatus(st);
        const activeBooking = st !== 'CANCELLED' && st !== 'BLOCKED';

        if (settled) {
          totalRevenue += amt;
          confirmedBookings += 1;
        }

        if (activeBooking && b.bookingDate) {
          const dayEntry = last7Map.get(b.bookingDate);
          if (dayEntry) {
            dayEntry.bookings += 1;
            if (settled) {
              dayEntry.revenue += amt;
            }
          }

          const parts = b.bookingDate.split('-').map(Number);
          if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
            const bookingDay = new Date(parts[0], parts[1] - 1, parts[2]);
            const diffDays = Math.floor(
              (todayStart.getTime() - bookingDay.getTime()) / (1000 * 60 * 60 * 24)
            );
            if (diffDays >= 0 && diffDays < 28) {
              const bucketIdx = Math.min(3, Math.max(0, 3 - Math.floor(diffDays / 7)));
              weekBuckets[bucketIdx].bookings += 1;
              if (settled) {
                weekBuckets[bucketIdx].revenue += amt;
              }
            }
          }

          if (b.startTime) {
            const hourKey = `${b.startTime.slice(0, 2)}:00`;
            hourCounts.set(hourKey, (hourCounts.get(hourKey) || 0) + 1);
          }

          const vid = String(b.venueId);
          const vName = b.venueName || venueNameMap.get(vid) || `Venue #${vid}`;
          const prev = venueTotals.get(vid) || { name: vName, revenue: 0, bookings: 0 };
          prev.bookings += 1;
          if (settled) {
            prev.revenue += amt;
          }
          venueTotals.set(vid, prev);
        }
      });

      // Build sorted hourly occupancy data
      const sortedHours = Array.from(hourCounts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
      const maxHourSlots = sortedHours.reduce((m, [, cnt]) => Math.max(m, cnt), 0);
      const peakHours: PeakHourPoint[] = sortedHours.map(([time, slots]) => ({
        time,
        slots,
        peak: maxHourSlots > 0 && slots >= Math.ceil(maxHourSlots * 0.7),
      }));
      const topPeakEntries = peakHours.filter((p) => p.peak);
      if (topPeakEntries.length > 0) {
        const rangeText =
          topPeakEntries.length === 1
            ? topPeakEntries[0].time
            : `${topPeakEntries[0].time} – ${topPeakEntries[topPeakEntries.length - 1].time}`;
        const peakTotal = topPeakEntries.reduce((s, p) => s + p.slots, 0);
        setPeakHourLabel(`${rangeText} (${peakTotal} slot${peakTotal === 1 ? '' : 's'})`);
      } else {
        setPeakHourLabel('No bookings yet');
      }

      // Build top venue share (by settled revenue, falling back to active bookings if revenue is 0)
      const useRevenueMetric = Array.from(venueTotals.values()).some((v) => v.revenue > 0);
      const rankedVenues = Array.from(venueTotals.values())
        .map((v) => ({
          ...v,
          metric: useRevenueMetric ? v.revenue : v.bookings,
        }))
        .filter((v) => v.metric > 0)
        .sort((a, b) => b.metric - a.metric);

      const metricGrandTotal = rankedVenues.reduce((s, v) => s + v.metric, 0);
      const topFive = rankedVenues.slice(0, 5);
      const restMetric = rankedVenues.slice(5).reduce((s, v) => s + v.metric, 0);
      const restRevenue = rankedVenues.slice(5).reduce((s, v) => s + v.revenue, 0);

      const sharePoints: VenueSharePoint[] = topFive.map((v, idx) => ({
        name: v.name,
        revenue: v.revenue,
        value: metricGrandTotal > 0 ? Math.round((v.metric / metricGrandTotal) * 100) : 0,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));
      if (restMetric > 0 && metricGrandTotal > 0) {
        sharePoints.push({
          name: 'Others',
          revenue: restRevenue,
          value: Math.round((restMetric / metricGrandTotal) * 100),
          color: CHART_COLORS[5],
        });
      }

      // Sort recent bookings newest-first and resolve player names for legacy rows
      const recentSlice = [...bookingsList]
        .sort((a, b) => {
          const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          if (tB !== tA) return tB - tA;
          return Number(b.id || 0) - Number(a.id || 0);
        })
        .slice(0, 6);

      const missingUserIds = recentSlice
        .filter((b) => (b.bookingStatus || '').toUpperCase() !== 'BLOCKED' && !b.userName?.trim())
        .map((b) => Number(b.userId));
      const userNameMap = missingUserIds.length > 0
        ? await fetchUserNamesMapApi(missingUserIds)
        : new Map<number, string>();

      const sortedRecent = recentSlice.map((b) => {
        const st = (b.bookingStatus || 'PENDING').toUpperCase();
        const vName = b.venueName || venueNameMap.get(String(b.venueId)) || `Venue #${b.venueId}`;
        const cLabel = b.courtName || `Court #${b.courtId}`;
        const playerLabel =
          b.userName?.trim() ||
          userNameMap.get(Number(b.userId)) ||
          `Player #${b.userId}`;
        return {
          id: `BK-${b.id}`,
          userLabel: st === 'BLOCKED' ? 'Maintenance Block' : playerLabel,
          venue: `${vName} · ${cLabel}`,
          time: `${b.bookingDate || '—'}, ${(b.startTime || '').slice(0, 5)} (${b.duration || 1} hr)`,
          amount: Number(b.total || 0),
          status: st,
        };
      });

      setLiveCounts({
        totalVenues: allVenuesById.size,
        activeVenues: activeVenuesList.length,
        totalCourts: courtsList.length,
        activeCourts: activeCourtsCount,
        countries: countriesList.length,
        states: statesList.length,
        cities: citiesList.length,
        pendingRequests,
        totalRequests: reqList.length,
        totalBookings: bookingsList.length,
        confirmedBookings,
        totalRevenue,
      });
      setWeeklyData(last7Days.map(({ name, revenue, bookings }) => ({ name, revenue, bookings })));
      setMonthlyData(weekBuckets);
      setHourlyPeakData(peakHours);
      setVenueShareData(sharePoints);
      setRecentBookings(sortedRecent);
    } catch {
      // keep safe defaults on unexpected failure
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadAdminStats(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadAdminStats]);

  const activeChartSeries = timeRange === 'week' ? weeklyData : monthlyData;
  const seriesRevenueTotal = activeChartSeries.reduce((s, p) => s + p.revenue, 0);
  const avgSeriesYield =
    timeRange === 'week'
      ? Math.round(seriesRevenueTotal / 7)
      : Math.round(seriesRevenueTotal / 28);
  const peakPoint = activeChartSeries.reduce<RevenuePoint | null>(
    (best, cur) => (!best || cur.revenue > best.revenue ? cur : best),
    null
  );
  const confirmedRate =
    liveCounts.totalBookings > 0
      ? Math.round((liveCounts.confirmedBookings / liveCounts.totalBookings) * 100)
      : 0;

  const stats = [
    {
      title: 'Total Revenue',
      value: `₹${liveCounts.totalRevenue.toLocaleString('en-IN')}`,
      badge: `${liveCounts.confirmedBookings} Paid`,
      subtitle: `${liveCounts.totalBookings} total bookings`,
      icon: IndianRupee,
      color: 'text-[#A78BFA]',
      bg: 'bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)]',
    },
    {
      title: 'Total Venues',
      value: `${liveCounts.totalVenues}`,
      badge: `${liveCounts.activeVenues} Active`,
      subtitle: `Across ${liveCounts.cities} Cities`,
      icon: MapPin,
      color: 'text-[#60A5FA]',
      bg: 'bg-[#60A5FA]/10 border border-[#60A5FA]/25',
    },
    {
      title: 'Owner Requests',
      value: `${liveCounts.pendingRequests}`,
      badge: `${liveCounts.totalRequests} Total`,
      subtitle: 'Pending KYC Verification',
      icon: CalendarDays,
      color: 'text-[#FBBF24]',
      bg: 'bg-[#FBBF24]/10 border border-[#FBBF24]/25',
    },
    {
      title: 'Total Courts',
      value: `${liveCounts.totalCourts}`,
      badge: `${liveCounts.activeCourts} Active`,
      subtitle: 'Across all venues',
      icon: Users,
      color: 'text-[#34D399]',
      bg: 'bg-[#34D399]/10 border border-[#34D399]/25',
    },
  ];

  const quickLinks = [
    {
      name: 'Owner Requests',
      path: '/owner-requests',
      icon: FileText,
      count: `${liveCounts.pendingRequests} Pending`,
    },
    {
      name: 'Countries',
      path: '/countries',
      icon: Globe2,
      count: `${liveCounts.countries} Active`,
    },
    {
      name: 'States',
      path: '/states',
      icon: Building2,
      count: `${liveCounts.states} Active`,
    },
    {
      name: 'Cities',
      path: '/cities',
      icon: MapPin,
      count: `${liveCounts.cities} Active`,
    },
  ];

  return (
    <div className="space-y-6 text-[#D4D4D8] pb-10">
      {/* Header Summary Card */}
      <div className="rounded-[12px] bg-[#141416] border border-[#27272A] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] text-[12px] font-medium">
                <Sparkles size={12} />
                <span>Operations Overview</span>
              </div>
              <button
                type="button"
                onClick={() => void loadAdminStats(true)}
                disabled={isLoading}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] text-[12px] text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh live counts"
              >
                <RefreshCw size={11} className={isLoading ? 'animate-spin text-[#A78BFA]' : ''} />
                <span>Refresh</span>
              </button>
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-tight">
              Super Admin Analytics & Control
            </h1>
            <p className="text-[#A1A1AA] text-[14px] max-w-2xl">
              Live overview across turf venues, active courts, partner KYC approvals, locations, and booking activity.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-3">
            {quickLinks.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="bg-[#18181B] hover:bg-[#232326] border border-[#27272A] hover:border-[#3F3F46] rounded-[10px] px-3.5 py-2.5 transition-colors duration-[180ms] group"
              >
                <div className="flex items-center gap-2.5">
                  <item.icon size={16} className="text-[#A78BFA] shrink-0" />
                  <div>
                    <div className="text-[13px] font-medium text-[#FAFAFA] flex items-center gap-1">
                      <span>{item.name}</span>
                      <ChevronRight
                        size={13}
                        className="text-[#909099] group-hover:text-[#FAFAFA] group-hover:translate-x-0.5 transition-all duration-[180ms]"
                      />
                    </div>
                    <span className="text-[12px] text-[#909099]">{item.count}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-[#141416] rounded-[12px] p-5 sm:p-6 border border-[#27272A] hover:border-[#3F3F46] transition-colors duration-[180ms]"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center ${stat.bg} ${stat.color}`}>
                <stat.icon size={18} strokeWidth={1.75} />
              </div>
              <span className="inline-flex items-center text-[12px] font-medium px-2.5 py-0.5 rounded-full bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)]">
                <ArrowUpRight size={12} className="mr-0.5" />
                {stat.badge}
              </span>
            </div>

            <div>
              <h3 className="text-[28px] sm:text-[32px] font-semibold text-[#FAFAFA] tracking-[-0.02em] leading-tight">
                {isLoading ? '—' : stat.value}
              </h3>
              <div className="flex items-center justify-between mt-2">
                <p className="text-[13px] font-medium text-[#E4E4E7]">{stat.title}</p>
                <span className="text-[12px] text-[#909099]">{stat.subtitle}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Revenue Chart */}
        <div className="lg:col-span-2 bg-[#141416] rounded-[12px] border border-[#27272A] p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#FAFAFA] flex items-center gap-2">
                <TrendingUp size={18} className="text-[#A78BFA]" />
                <span>Revenue & Booking Trajectory</span>
              </h2>
              <p className="text-[13px] text-[#A1A1AA] mt-0.5">
                Live settled revenue across all operating courts
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#18181B] p-1 rounded-[8px] border border-[#27272A]">
              <button
                type="button"
                onClick={() => setTimeRange('week')}
                className={`px-3 py-1.5 text-[13px] font-medium rounded-[6px] transition-colors duration-[180ms] cursor-pointer ${
                  timeRange === 'week'
                    ? 'bg-[#27272A] text-[#FAFAFA]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setTimeRange('month')}
                className={`px-3 py-1.5 text-[13px] font-medium rounded-[6px] transition-colors duration-[180ms] cursor-pointer ${
                  timeRange === 'month'
                    ? 'bg-[#27272A] text-[#FAFAFA]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Last 4 Weeks
              </button>
            </div>
          </div>

          <div className="h-[270px] w-full">
            {isLoading ? (
              <div className="h-full flex items-center justify-center">
                <CommonLoadingBar />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeChartSeries}>
                  <defs>
                    <linearGradient id="violetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="name" stroke="#909099" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#909099"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => (val >= 1000 ? `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `₹${val}`)}
                  />
                  <Tooltip
                    formatter={(val: unknown, key: unknown) =>
                      key === 'revenue'
                        ? [`₹${Number(val).toLocaleString('en-IN')}`, 'Revenue']
                        : [Number(val), 'Bookings']
                    }
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderRadius: '10px',
                      border: '1px solid #303034',
                      color: '#FAFAFA',
                      fontSize: '13px',
                      fontWeight: 500,
                      boxShadow: '0 12px 24px rgba(0,0,0,0.45)',
                    }}
                    itemStyle={{ color: '#A78BFA' }}
                    labelStyle={{ color: '#A1A1AA' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#violetGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 mt-2 border-t border-[#27272A] text-center">
            <div>
              <span className="text-[#909099] block text-[12px]">Avg Daily Yield</span>
              <span className="text-[14px] font-semibold text-[#FAFAFA]">
                ₹{avgSeriesYield.toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <span className="text-[#909099] block text-[12px]">
                {timeRange === 'week' ? 'Peak Day' : 'Peak Week'}
              </span>
              <span className="text-[14px] font-semibold text-[#A78BFA]">
                {peakPoint && peakPoint.revenue > 0
                  ? `₹${peakPoint.revenue.toLocaleString('en-IN')} (${peakPoint.name})`
                  : '—'}
              </span>
            </div>
            <div>
              <span className="text-[#909099] block text-[12px]">Confirmed Rate</span>
              <span className="text-[14px] font-semibold text-[#FAFAFA]">{confirmedRate}%</span>
            </div>
          </div>
        </div>

        {/* Peak Hours Occupancy */}
        <div className="bg-[#141416] rounded-[12px] border border-[#27272A] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#FAFAFA] flex items-center gap-2">
                <Flame size={18} className="text-[#FBBF24]" />
                <span>Peak Hour Occupancy</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25">
                Live
              </span>
            </div>
            <p className="text-[13px] text-[#A1A1AA] mb-4">Slot reservation density by start hour</p>

            <div className="h-[220px] w-full">
              {isLoading ? (
                <div className="h-full flex items-center justify-center">
                  <CommonLoadingBar />
                </div>
              ) : hourlyPeakData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[13px] text-[#909099]">
                  No booking data yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyPeakData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                    <XAxis dataKey="time" stroke="#909099" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#909099" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      formatter={(val: unknown) => [`${val} Slots Booked`, 'Volume']}
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{
                        backgroundColor: '#18181B',
                        borderRadius: '10px',
                        border: '1px solid #303034',
                        color: '#FAFAFA',
                        fontSize: '13px',
                        boxShadow: '0 12px 24px rgba(0,0,0,0.45)',
                      }}
                      itemStyle={{ color: '#A78BFA' }}
                      labelStyle={{ color: '#A1A1AA' }}
                    />
                    <Bar dataKey="slots" radius={[4, 4, 0, 0]}>
                      {hourlyPeakData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.peak ? '#8B5CF6' : '#27272A'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="p-3 bg-[rgba(139,92,246,0.12)] rounded-[8px] border border-[rgba(139,92,246,0.25)] text-[13px] text-[#E4E4E7] font-normal flex items-center gap-2">
            <Activity size={15} className="text-[#A78BFA] shrink-0" />
            <span>
              Prime Hours: <strong className="font-medium text-[#FAFAFA]">{peakHourLabel}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Top Venues & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Venues Revenue Share */}
        <div className="bg-[#141416] rounded-[12px] border border-[#27272A] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-medium text-[#FAFAFA]">Top Revenue Venues</h2>
              <span className="text-[12px] text-[#909099] font-normal">Share %</span>
            </div>

            {isLoading ? (
              <div className="h-[180px] flex items-center justify-center">
                <CommonLoadingBar />
              </div>
            ) : venueShareData.length === 0 ? (
              <div className="h-[180px] flex items-center justify-center text-[13px] text-[#909099]">
                No venue bookings recorded yet.
              </div>
            ) : (
              <>
                <div className="h-[180px] w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={venueShareData}
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={4}
                        stroke="#141416"
                        strokeWidth={2}
                        dataKey="value"
                      >
                        {venueShareData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: unknown, _name: unknown, props: { payload?: VenueSharePoint }) => [
                          `${val}% (${props?.payload?.revenue ? `₹${props.payload.revenue.toLocaleString('en-IN')}` : 'Bookings'})`,
                          props?.payload?.name || 'Venue',
                        ]}
                        contentStyle={{
                          backgroundColor: '#18181B',
                          borderRadius: '10px',
                          border: '1px solid #303034',
                          color: '#FAFAFA',
                          fontSize: '12px',
                        }}
                        itemStyle={{ color: '#FAFAFA' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 pt-2">
                  {venueShareData.map((venue, i) => (
                    <div key={i} className="flex items-center justify-between text-[13px] gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: venue.color }}
                        />
                        <span className="font-normal text-[#A1A1AA] truncate">{venue.name}</span>
                      </div>
                      <span className="font-medium text-[#FAFAFA] shrink-0">{venue.value}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live Recent Bookings Table */}
        <div className="lg:col-span-2 bg-[#141416] rounded-[12px] border border-[#27272A] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#27272A] flex justify-between items-center bg-[#141416]">
              <div>
                <h2 className="text-[16px] font-medium text-[#FAFAFA]">Recent Turf Bookings</h2>
                <p className="text-[13px] text-[#A1A1AA]">Latest live platform booking activity</p>
              </div>
              <Link
                to="/venues"
                className="text-[13px] font-medium text-[#A78BFA] hover:text-[#FAFAFA] bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.2)] px-3 py-1.5 rounded-[8px] transition-colors duration-[180ms] border border-[rgba(139,92,246,0.25)]"
              >
                View Venues
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-[#18181B] text-[#A1A1AA] text-[12px] font-medium uppercase tracking-wider border-b border-[#27272A]">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Venue</th>
                    <th className="px-5 py-3.5">Slot Time</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center">
                        <CommonLoadingBar />
                      </td>
                    </tr>
                  ) : recentBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-[#909099] text-[13px]">
                        No bookings found in database yet.
                      </td>
                    </tr>
                  ) : (
                    recentBookings.map((bk) => (
                      <tr key={bk.id} className="hover:bg-[#1C1C1F] transition-colors duration-[150ms]">
                        <td className="px-5 py-3.5">
                          <div>
                            <p className="font-medium text-[#FAFAFA] text-[14px]">{bk.userLabel}</p>
                            <p className="text-[12px] text-[#909099]">{bk.id}</p>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-normal text-[#D4D4D8]">{bk.venue}</td>
                        <td className="px-5 py-3.5 text-[#A1A1AA] text-[13px]">
                          <div className="flex items-center gap-1.5">
                            <Clock size={13} className="text-[#909099]" />
                            <span>{bk.time}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#FAFAFA]">
                          ₹{bk.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1 ${
                              bk.status === 'CONFIRMED'
                                ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25'
                                : bk.status === 'CHECKED_IN'
                                ? 'bg-[#60A5FA]/10 text-[#60A5FA] border border-[#60A5FA]/25'
                                : bk.status === 'PENDING'
                                ? 'bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25'
                                : bk.status === 'CANCELLED'
                                ? 'bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25'
                                : 'bg-[#27272A] text-[#A1A1AA] border border-[#3F3F46]'
                            }`}
                          >
                            {bk.status === 'CONFIRMED' && <CheckCircle2 size={12} />}
                            {bk.status === 'CHECKED_IN' && <Activity size={12} />}
                            {bk.status.replace('_', ' ')}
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
      </div>
    </div>
  );
};

export default SuperAdminDashboard;

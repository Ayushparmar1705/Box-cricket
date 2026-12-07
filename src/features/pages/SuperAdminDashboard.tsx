import React, { useState, useEffect } from 'react';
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
  FileText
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
  Cell
} from 'recharts';
import { Link } from 'react-router-dom';
import { fetchAllVenuesApi } from '../services/venueService';
import { fetchCourtsApi } from '../services/courtService';
import { getOwnerRequestsApi } from '../services/ProfileService';
import { fetchCitiesApi } from '../services/cityService';

const REVENUE_DATA_WEEKLY = [
  { name: 'Mon', revenue: 38000, bookings: 78 },
  { name: 'Tue', revenue: 42000, bookings: 86 },
  { name: 'Wed', revenue: 49000, bookings: 102 },
  { name: 'Thu', revenue: 54000, bookings: 115 },
  { name: 'Fri', revenue: 78000, bookings: 168 },
  { name: 'Sat', revenue: 95000, bookings: 210 },
  { name: 'Sun', revenue: 88000, bookings: 195 }
];

const REVENUE_DATA_MONTHLY = [
  { name: 'Week 1', revenue: 260000, bookings: 580 },
  { name: 'Week 2', revenue: 310000, bookings: 690 },
  { name: 'Week 3', revenue: 395000, bookings: 880 },
  { name: 'Week 4', revenue: 420000, bookings: 940 }
];

const HOURLY_PEAK_DATA = [
  { time: '06:00', slots: 18, peak: false },
  { time: '08:00', slots: 26, peak: false },
  { time: '10:00', slots: 14, peak: false },
  { time: '14:00', slots: 12, peak: false },
  { time: '16:00', slots: 32, peak: false },
  { time: '18:00', slots: 68, peak: true },
  { time: '20:00', slots: 84, peak: true },
  { time: '22:00', slots: 76, peak: true },
  { time: '00:00', slots: 42, peak: false }
];

const VENUE_SHARE_DATA = [
  { name: 'Drive-In Box Cricket', value: 38, color: '#10b981' },
  { name: 'City Center Turf', value: 26, color: '#06b6d4' },
  { name: 'Neon Sports Arena', value: 20, color: '#8b5cf6' },
  { name: 'Skyline Turf', value: 16, color: '#f59e0b' }
];

const SuperAdminDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('week');
  const [liveCounts, setLiveCounts] = useState({
    venues: 0,
    courts: 0,
    cities: 0,
    pendingRequests: 0,
    totalRequests: 0,
  });

  useEffect(() => {
    const loadAdminStats = async () => {
      try {
        const [venuesRes, courtsRes, reqRes, citiesRes] = await Promise.all([
          fetchAllVenuesApi(true).catch(() => []),
          fetchCourtsApi().catch(() => []),
          getOwnerRequestsApi().catch(() => []),
          fetchCitiesApi(true).catch(() => ({ data: [] })),
        ]);

        const venuesList = Array.isArray(venuesRes) ? venuesRes : [];
        const courtsList = Array.isArray(courtsRes) ? courtsRes : [];
        const reqList = Array.isArray(reqRes) ? reqRes : reqRes?.data || [];
        const citiesList = Array.isArray(citiesRes) ? citiesRes : citiesRes?.data || [];
        const pendingCount = reqList.filter(
          (r: any) => (r.status || '').toUpperCase() === 'PENDING'
        ).length;

        setLiveCounts({
          venues: venuesList.length,
          courts: courtsList.length,
          cities: citiesList.length,
          pendingRequests: pendingCount,
          totalRequests: reqList.length,
        });
      } catch {
        // fallback to defaults
      }
    };
    loadAdminStats();
  }, []);

  const stats = [
    {
      title: 'Total Revenue',
      value: '₹4.24 Lakh',
      increase: '+18.4%',
      trend: 'up',
      subtitle: 'vs. last month',
      icon: IndianRupee,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border border-emerald-100'
    },
    {
      title: 'Active Venues',
      value: `${liveCounts.venues} Venues`,
      increase: `${liveCounts.courts} Courts`,
      trend: 'up',
      subtitle: `Across ${liveCounts.cities} Cities`,
      icon: MapPin,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50 border border-cyan-100'
    },
    {
      title: 'Owner Requests',
      value: `${liveCounts.pendingRequests} Pending`,
      increase: `${liveCounts.totalRequests} Total`,
      trend: 'up',
      subtitle: 'Partner KYC Verification',
      icon: CalendarDays,
      color: 'text-teal-600',
      bg: 'bg-teal-50 border border-teal-100'
    },
    {
      title: 'Active Courts',
      value: `${liveCounts.courts} Arenas`,
      increase: 'Live',
      trend: 'up',
      subtitle: 'Ready for Booking',
      icon: Users,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border border-amber-100'
    }
  ];

  const recentBookings = [
    {
      id: 'BK-8901',
      venue: 'Drive-In Box Cricket Arena',
      user: 'Rahul Sharma',
      time: 'Today, 18:00 - 20:00',
      amount: '₹2,400',
      status: 'In Play',
      avatar: 'https://ui-avatars.com/api/?name=Rahul+Sharma&background=10b981&color=ffffff'
    },
    {
      id: 'BK-8902',
      venue: 'City Center Floodlit Turf',
      user: 'Vikram Singh',
      time: 'Today, 19:00 - 21:00',
      amount: '₹3,000',
      status: 'Confirmed',
      avatar: 'https://ui-avatars.com/api/?name=Vikram+Singh&background=06b6d4&color=ffffff'
    },
    {
      id: 'BK-8903',
      venue: 'Neon Night Sports Turf',
      user: 'Ananya Patel',
      time: 'Today, 21:00 - 22:30',
      amount: '₹1,800',
      status: 'Pending',
      avatar: 'https://ui-avatars.com/api/?name=Ananya+Patel&background=8b5cf6&color=ffffff'
    },
    {
      id: 'BK-8904',
      venue: 'Drive-In Box Cricket Arena',
      user: 'Karan Desai',
      time: 'Today, 06:00 - 08:00',
      amount: '₹1,500',
      status: 'Completed',
      avatar: 'https://ui-avatars.com/api/?name=Karan+Desai&background=64748b&color=ffffff'
    },
    {
      id: 'BK-8905',
      venue: 'Skyline Rooftop Turf',
      user: 'Priya Kumar',
      time: 'Today, 20:00 - 22:00',
      amount: '₹2,800',
      status: 'Confirmed',
      avatar: 'https://ui-avatars.com/api/?name=Priya+Kumar&background=ec4899&color=ffffff'
    }
  ];

  const quickLinks = [
    { name: 'Owner Requests', path: '/owner-requests', icon: FileText, count: 'New' },
    { name: 'Countries', path: '/countries', icon: Globe2, count: '10+' },
    { name: 'States', path: '/states', icon: Building2, count: '28+' },
    { name: 'Cities', path: '/cities', icon: MapPin, count: '64+' }
  ];

  return (
    <div className="space-y-7 text-slate-800 pb-12">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm overflow-hidden relative">
        <div className="w-80 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none absolute -top-10 -right-10" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold tracking-wide uppercase">
              <Sparkles size={13} className="text-emerald-600" />
              Box Cricket Operations Center
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Super Admin Analytics & Control
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Real-time telemetry across court reservations, peak slot density, revenue analytics, and regional operations.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            {quickLinks.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="flex-1 sm:flex-initial bg-slate-50 hover:bg-emerald-50/80 border border-slate-200 hover:border-emerald-200 rounded-2xl p-3 px-4 transition-all hover:scale-105 active:scale-95 group shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <item.icon size={17} className="text-emerald-600 group-hover:rotate-12 transition-transform" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                      {item.name}
                      <ChevronRight size={12} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">{item.count} Active</span>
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
            className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm relative group hover:border-emerald-300 transition-all"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color} shadow-xs group-hover:scale-105 transition-transform`}>
                <stat.icon size={22} strokeWidth={2.2} />
              </div>
              <span className="flex items-center text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ArrowUpRight size={13} className="mr-0.5" />
                {stat.increase}
              </span>
            </div>

            <div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {stat.value}
              </h3>
              <div className="flex items-center justify-between mt-1.5">
                <p className="text-xs font-bold text-slate-700">{stat.title}</p>
                <span className="text-[11px] font-medium text-slate-400">{stat.subtitle}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Revenue Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <TrendingUp size={18} className="text-emerald-600" />
                Revenue & Booking Trajectory
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Real-time financial yield across all operating courts</p>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setTimeRange('week')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${timeRange === 'week' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Weekly View
              </button>
              <button
                type="button"
                onClick={() => setTimeRange('month')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${timeRange === 'month' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Monthly View
              </button>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeRange === 'week' ? REVENUE_DATA_WEEKLY : REVENUE_DATA_MONTHLY}>
                <defs>
                  <linearGradient id="emeraldDarkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    color: '#0f172a',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#emeraldDarkGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 mt-2 border-t border-slate-100 text-center text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Avg Daily Yield</span>
              <span className="font-extrabold text-slate-900">₹64,500</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Peak Day</span>
              <span className="font-extrabold text-emerald-700">₹95,000 (Sat)</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Slot Fill Rate</span>
              <span className="font-extrabold text-slate-900">92.4%</span>
            </div>
          </div>
        </div>

        {/* Peak Hours Occupancy */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Flame size={18} className="text-amber-500" />
                Peak Hour Occupancy
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                Night Rush
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Slot reservation density by time of day</p>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={HOURLY_PEAK_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val} Slots Booked`, 'Volume']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      color: '#0f172a',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="slots" radius={[5, 5, 0, 0]}>
                    {HOURLY_PEAK_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.peak ? '#10b981' : '#cbd5e1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <Activity size={15} className="text-emerald-600 shrink-0" />
            <span>Prime Hours: <strong>6:00 PM – 11:30 PM</strong> (96% booked)</span>
          </div>
        </div>
      </div>

      {/* Top Venues & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Venues Revenue Share */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900">Top Revenue Venues</h2>
              <span className="text-xs text-slate-400 font-semibold">Share %</span>
            </div>

            <div className="h-[180px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={VENUE_SHARE_DATA}
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {VENUE_SHARE_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${val}% Share`, 'Revenue']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      color: '#0f172a',
                      fontSize: '11px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3 pt-2">
              {VENUE_SHARE_DATA.map((venue, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: venue.color }} />
                    <span className="font-semibold text-slate-600">{venue.name}</span>
                  </div>
                  <span className="font-extrabold text-slate-900">{venue.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Recent Bookings Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 sm:p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/80">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Recent Turf Bookings</h2>
                <p className="text-xs text-slate-500">Live booking telemetry feed</p>
              </div>
              <button
                type="button"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-1.5 rounded-xl transition-colors border border-emerald-200 cursor-pointer shadow-xs"
              >
                View All
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Venue</th>
                    <th className="px-5 py-3.5">Slot Time</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((bk, i) => (
                    <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={bk.avatar}
                            alt={bk.user}
                            className="w-8 h-8 rounded-full border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{bk.user}</p>
                            <p className="text-[10px] text-slate-400">{bk.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-700">{bk.venue}</td>
                      <td className="px-5 py-3.5 text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock size={13} className="text-slate-400" />
                          <span>{bk.time}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-emerald-700">{bk.amount}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${bk.status === 'Confirmed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : bk.status === 'In Play'
                              ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                              : bk.status === 'Pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                        >
                          {bk.status === 'Confirmed' && <CheckCircle2 size={11} />}
                          {bk.status === 'In Play' && <Activity size={11} className="animate-pulse" />}
                          {bk.status}
                        </span>
                      </td>
                    </tr>
                  ))}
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

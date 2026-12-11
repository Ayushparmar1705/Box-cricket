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
  { name: 'Drive-In Box Cricket', value: 38, color: '#4F46E5' },
  { name: 'City Center Turf', value: 26, color: '#6366F1' },
  { name: 'Neon Sports Arena', value: 20, color: '#0EA5E9' },
  { name: 'Skyline Turf', value: 16, color: '#10B981' }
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
      color: 'text-[#4F46E5]',
      bg: 'bg-indigo-50 border border-indigo-100'
    },
    {
      title: 'Active Venues',
      value: `${liveCounts.venues} Venues`,
      increase: `${liveCounts.courts} Courts`,
      trend: 'up',
      subtitle: `Across ${liveCounts.cities} Cities`,
      icon: MapPin,
      color: 'text-[#4F46E5]',
      bg: 'bg-indigo-50 border border-indigo-100'
    },
    {
      title: 'Owner Requests',
      value: `${liveCounts.pendingRequests} Pending`,
      increase: `${liveCounts.totalRequests} Total`,
      trend: 'up',
      subtitle: 'Partner KYC Verification',
      icon: CalendarDays,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border border-amber-100'
    },
    {
      title: 'Active Courts',
      value: `${liveCounts.courts} Arenas`,
      increase: 'Live',
      trend: 'up',
      subtitle: 'Ready for Booking',
      icon: Users,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border border-emerald-100'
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
    <div className="space-y-6 text-[#111827] pb-10">
      {/* Header Summary Card */}
      <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-[#4F46E5] text-[11px] font-semibold">
              <Sparkles size={12} />
              <span>Operations Overview</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
              Super Admin Analytics & Control
            </h1>
            <p className="text-[#64748B] text-xs sm:text-sm max-w-2xl">
              Real-time overview across turf venues, active courts, partner KYC approvals, and booking density.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            {quickLinks.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className="bg-[#F8FAFC] hover:bg-indigo-50/50 border border-[#E5E7EB] hover:border-[#4F46E5]/40 rounded-xl px-3.5 py-2.5 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <item.icon size={16} className="text-[#4F46E5] shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-[#111827] flex items-center gap-1">
                      <span>{item.name}</span>
                      <ChevronRight size={12} className="text-[#64748B] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <span className="text-[11px] text-[#64748B]">{item.count} Active</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="bg-[#FFFFFF] rounded-xl p-5 border border-[#E5E7EB] shadow-xs hover:border-[#4F46E5]/30 transition-colors"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.bg} ${stat.color}`}>
                <stat.icon size={19} strokeWidth={2} />
              </div>
              <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-[#4F46E5] border border-indigo-100">
                <ArrowUpRight size={12} className="mr-0.5" />
                {stat.increase}
              </span>
            </div>

            <div>
              <h3 className="text-2xl font-bold text-[#111827] tracking-tight">
                {stat.value}
              </h3>
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs font-semibold text-[#111827]">{stat.title}</p>
                <span className="text-[11px] text-[#64748B]">{stat.subtitle}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Revenue Chart */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-xl border border-[#E5E7EB] shadow-xs p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <TrendingUp size={17} className="text-[#4F46E5]" />
                <span>Revenue & Booking Trajectory</span>
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">Financial yield across all operating courts</p>
            </div>

            <div className="flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-lg border border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setTimeRange('week')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  timeRange === 'week'
                    ? 'bg-white text-[#111827] shadow-xs border border-[#E5E7EB]'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setTimeRange('month')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  timeRange === 'month'
                    ? 'bg-white text-[#111827] shadow-xs border border-[#E5E7EB]'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeRange === 'week' ? REVENUE_DATA_WEEKLY : REVENUE_DATA_MONTHLY}>
                <defs>
                  <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB',
                    color: '#111827',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 4px 12px rgb(0 0 0 / 0.08)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4F46E5"
                  strokeWidth={2.25}
                  fillOpacity={1}
                  fill="url(#indigoGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 mt-2 border-t border-[#E5E7EB] text-center text-xs">
            <div>
              <span className="text-[#64748B] block text-[11px]">Avg Daily Yield</span>
              <span className="font-bold text-[#111827]">₹64,500</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">Peak Day</span>
              <span className="font-bold text-[#4F46E5]">₹95,000 (Sat)</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[11px]">Slot Fill Rate</span>
              <span className="font-bold text-[#111827]">92.4%</span>
            </div>
          </div>
        </div>

        {/* Peak Hours Occupancy */}
        <div className="bg-[#FFFFFF] rounded-xl border border-[#E5E7EB] shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <Flame size={17} className="text-amber-500" />
                <span>Peak Hour Occupancy</span>
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Night Rush
              </span>
            </div>
            <p className="text-xs text-[#64748B] mb-4">Slot reservation density by time of day</p>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={HOURLY_PEAK_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val} Slots Booked`, 'Volume']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '10px',
                      border: '1px solid #E5E7EB',
                      color: '#111827',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="slots" radius={[4, 4, 0, 0]}>
                    {HOURLY_PEAK_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.peak ? '#4F46E5' : '#CBD5E1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 bg-indigo-50/70 rounded-lg border border-indigo-100 text-xs text-[#111827] font-medium flex items-center gap-2">
            <Activity size={14} className="text-[#4F46E5] shrink-0" />
            <span>Prime Hours: <strong>6:00 PM – 11:30 PM</strong> (96% booked)</span>
          </div>
        </div>
      </div>

      {/* Top Venues & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Venues Revenue Share */}
        <div className="bg-[#FFFFFF] rounded-xl border border-[#E5E7EB] shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#111827]">Top Revenue Venues</h2>
              <span className="text-xs text-[#64748B] font-medium">Share %</span>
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
                      border: '1px solid #E5E7EB',
                      color: '#111827',
                      fontSize: '11px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 pt-2">
              {VENUE_SHARE_DATA.map((venue, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: venue.color }} />
                    <span className="font-medium text-[#64748B]">{venue.name}</span>
                  </div>
                  <span className="font-bold text-[#111827]">{venue.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Recent Bookings Table */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-xl border border-[#E5E7EB] shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex justify-between items-center bg-[#FFFFFF]">
              <div>
                <h2 className="text-base font-bold text-[#111827]">Recent Turf Bookings</h2>
                <p className="text-xs text-[#64748B]">Latest platform booking activity</p>
              </div>
              <Link
                to="/venues"
                className="text-xs font-semibold text-[#4F46E5] hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors border border-indigo-100"
              >
                View Venues
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold uppercase tracking-wider border-b border-[#E5E7EB]">
                  <tr>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Venue</th>
                    <th className="px-5 py-3">Slot Time</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]/60">
                  {recentBookings.map((bk, i) => (
                    <tr key={i} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={bk.avatar}
                            alt={bk.user}
                            className="w-7 h-7 rounded-full border border-[#E5E7EB]"
                          />
                          <div>
                            <p className="font-semibold text-[#111827]">{bk.user}</p>
                            <p className="text-[11px] text-[#64748B]">{bk.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#111827]">{bk.venue}</td>
                      <td className="px-5 py-3.5 text-[#64748B]">
                        <div className="flex items-center gap-1.5">
                          <Clock size={13} className="text-[#64748B]" />
                          <span>{bk.time}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#111827]">{bk.amount}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                            bk.status === 'Confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : bk.status === 'In Play'
                              ? 'bg-indigo-50 text-[#4F46E5] border border-indigo-200'
                              : bk.status === 'Pending'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-[#64748B] border border-[#E5E7EB]'
                          }`}
                        >
                          {bk.status === 'Confirmed' && <CheckCircle2 size={11} />}
                          {bk.status === 'In Play' && <Activity size={11} />}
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

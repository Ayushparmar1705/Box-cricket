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
  { name: 'Drive-In Box Cricket', value: 38, color: '#8B5CF6' },
  { name: 'City Center Turf', value: 26, color: '#60A5FA' },
  { name: 'Neon Sports Arena', value: 20, color: '#34D399' },
  { name: 'Skyline Turf', value: 16, color: '#FBBF24' }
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
      color: 'text-[#A78BFA]',
      bg: 'bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)]'
    },
    {
      title: 'Active Venues',
      value: `${liveCounts.venues} Venues`,
      increase: `${liveCounts.courts} Courts`,
      trend: 'up',
      subtitle: `Across ${liveCounts.cities} Cities`,
      icon: MapPin,
      color: 'text-[#60A5FA]',
      bg: 'bg-[#60A5FA]/10 border border-[#60A5FA]/25'
    },
    {
      title: 'Owner Requests',
      value: `${liveCounts.pendingRequests} Pending`,
      increase: `${liveCounts.totalRequests} Total`,
      trend: 'up',
      subtitle: 'Partner KYC Verification',
      icon: CalendarDays,
      color: 'text-[#FBBF24]',
      bg: 'bg-[#FBBF24]/10 border border-[#FBBF24]/25'
    },
    {
      title: 'Active Courts',
      value: `${liveCounts.courts} Arenas`,
      increase: 'Live',
      trend: 'up',
      subtitle: 'Ready for Booking',
      icon: Users,
      color: 'text-[#34D399]',
      bg: 'bg-[#34D399]/10 border border-[#34D399]/25'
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
    <div className="space-y-6 text-[#D4D4D8] pb-10">
      {/* Header Summary Card */}
      <div className="rounded-[12px] bg-[#141416] border border-[#27272A] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] text-[12px] font-medium">
              <Sparkles size={12} />
              <span>Operations Overview</span>
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-tight">
              Super Admin Analytics & Control
            </h1>
            <p className="text-[#A1A1AA] text-[14px] max-w-2xl">
              Real-time overview across turf venues, active courts, partner KYC approvals, and booking density.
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
                      <ChevronRight size={13} className="text-[#909099] group-hover:text-[#FAFAFA] group-hover:translate-x-0.5 transition-all duration-[180ms]" />
                    </div>
                    <span className="text-[12px] text-[#909099]">{item.count} Active</span>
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
                {stat.increase}
              </span>
            </div>

            <div>
              <h3 className="text-[28px] sm:text-[32px] font-semibold text-[#FAFAFA] tracking-[-0.02em] leading-tight">
                {stat.value}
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
              <p className="text-[13px] text-[#A1A1AA] mt-0.5">Financial yield across all operating courts</p>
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
                Weekly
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
                Monthly
              </button>
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeRange === 'week' ? REVENUE_DATA_WEEKLY : REVENUE_DATA_MONTHLY}>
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
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#18181B',
                    borderRadius: '10px',
                    border: '1px solid #303034',
                    color: '#FAFAFA',
                    fontSize: '13px',
                    fontWeight: 500,
                    boxShadow: '0 12px 24px rgba(0,0,0,0.45)'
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
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 mt-2 border-t border-[#27272A] text-center">
            <div>
              <span className="text-[#909099] block text-[12px]">Avg Daily Yield</span>
              <span className="text-[14px] font-semibold text-[#FAFAFA]">₹64,500</span>
            </div>
            <div>
              <span className="text-[#909099] block text-[12px]">Peak Day</span>
              <span className="text-[14px] font-semibold text-[#A78BFA]">₹95,000 (Sat)</span>
            </div>
            <div>
              <span className="text-[#909099] block text-[12px]">Slot Fill Rate</span>
              <span className="text-[14px] font-semibold text-[#FAFAFA]">92.4%</span>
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
                Night Rush
              </span>
            </div>
            <p className="text-[13px] text-[#A1A1AA] mb-4">Slot reservation density by time of day</p>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={HOURLY_PEAK_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="time" stroke="#909099" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#909099" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val} Slots Booked`, 'Volume']}
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderRadius: '10px',
                      border: '1px solid #303034',
                      color: '#FAFAFA',
                      fontSize: '13px',
                      boxShadow: '0 12px 24px rgba(0,0,0,0.45)'
                    }}
                    itemStyle={{ color: '#A78BFA' }}
                    labelStyle={{ color: '#A1A1AA' }}
                  />
                  <Bar dataKey="slots" radius={[4, 4, 0, 0]}>
                    {HOURLY_PEAK_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.peak ? '#8B5CF6' : '#27272A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 bg-[rgba(139,92,246,0.12)] rounded-[8px] border border-[rgba(139,92,246,0.25)] text-[13px] text-[#E4E4E7] font-normal flex items-center gap-2">
            <Activity size={15} className="text-[#A78BFA] shrink-0" />
            <span>Prime Hours: <strong className="font-medium text-[#FAFAFA]">6:00 PM – 11:30 PM</strong> (96% booked)</span>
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

            <div className="h-[180px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={VENUE_SHARE_DATA}
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    stroke="#141416"
                    strokeWidth={2}
                    dataKey="value"
                  >
                    {VENUE_SHARE_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${val}% Share`, 'Revenue']}
                    contentStyle={{
                      backgroundColor: '#18181B',
                      borderRadius: '10px',
                      border: '1px solid #303034',
                      color: '#FAFAFA',
                      fontSize: '12px'
                    }}
                    itemStyle={{ color: '#FAFAFA' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 pt-2">
              {VENUE_SHARE_DATA.map((venue, i) => (
                <div key={i} className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: venue.color }} />
                    <span className="font-normal text-[#A1A1AA]">{venue.name}</span>
                  </div>
                  <span className="font-medium text-[#FAFAFA]">{venue.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Recent Bookings Table */}
        <div className="lg:col-span-2 bg-[#141416] rounded-[12px] border border-[#27272A] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#27272A] flex justify-between items-center bg-[#141416]">
              <div>
                <h2 className="text-[16px] font-medium text-[#FAFAFA]">Recent Turf Bookings</h2>
                <p className="text-[13px] text-[#A1A1AA]">Latest platform booking activity</p>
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
                  {recentBookings.map((bk, i) => (
                    <tr key={i} className="hover:bg-[#1C1C1F] transition-colors duration-[150ms]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={bk.avatar}
                            alt={bk.user}
                            className="w-7 h-7 rounded-full border border-[#27272A]"
                          />
                          <div>
                            <p className="font-medium text-[#FAFAFA] text-[14px]">{bk.user}</p>
                            <p className="text-[12px] text-[#909099]">{bk.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-normal text-[#D4D4D8]">{bk.venue}</td>
                      <td className="px-5 py-3.5 text-[#A1A1AA] text-[13px]">
                        <div className="flex items-center gap-1.5">
                          <Clock size={13} className="text-[#909099]" />
                          <span>{bk.time}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#FAFAFA]">{bk.amount}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1 ${
                            bk.status === 'Confirmed'
                              ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25'
                              : bk.status === 'In Play'
                              ? 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)]'
                              : bk.status === 'Pending'
                              ? 'bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25'
                              : 'bg-[#27272A] text-[#A1A1AA] border border-[#3F3F46]'
                          }`}
                        >
                          {bk.status === 'Confirmed' && <CheckCircle2 size={12} />}
                          {bk.status === 'In Play' && <Activity size={12} />}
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

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Globe2,
  Building2,
  MapPin,
  Layers,
  ShieldCheck,
  Bell,
  Search,
  Menu,
  FileText,
  LogOut,
  X,
  ChevronRight,
  ChevronLeft,
  Activity
} from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { logoutUser, isAdmin } from '../../features/services/authService';

const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Route Guard: Require valid token and SUPER_ADMIN role
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !isAdmin()) {
      toast.error('Super Admin access required. Please sign in.');
      navigate('/admin-login', { replace: true });
    }
  }, [navigate]);

  const handleLogout = () => {
    logoutUser();
    toast.success('Logged out successfully');
    navigate('/admin-login');
  };

  const navSections = [
    {
      title: 'CORE PLATFORM',
      items: [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/admindashboard', badge: null }
      ]
    },
    {
      title: 'TURF OPERATIONS',
      items: [
        { name: 'Owner Requests', icon: FileText, path: '/owner-requests', badge: 'Review' },
        { name: 'Venues', icon: Building2, path: '/venues', badge: null },
        { name: 'Courts & Pitches', icon: Layers, path: '/courts', badge: null }
      ]
    },
    {
      title: 'GEO DIRECTORY',
      items: [
        { name: 'Countries', icon: Globe2, path: '/countries', badge: null },
        { name: 'States', icon: MapPin, path: '/states', badge: null },
        { name: 'Cities', icon: Building2, path: '/cities', badge: null }
      ]
    },
    {
      title: 'GOVERNANCE & ACCESS',
      items: [
        { name: 'Roles & Access', icon: ShieldCheck, path: '/roles', badge: null }
      ]
    }
  ];

  const getPageTitle = () => {
    if (location.pathname === '/admindashboard') return 'Dashboard';
    if (location.pathname === '/owner-requests') return 'Owner Requests';
    if (location.pathname === '/countries') return 'Countries Directory';
    if (location.pathname === '/states') return 'States Directory';
    if (location.pathname === '/cities') return 'Cities Directory';
    if (location.pathname === '/venues') return 'Venues Management';
    if (location.pathname === '/courts') return 'Courts & Pitches';
    if (location.pathname === '/roles') return 'Roles & Permissions';
    return 'Super Admin Console';
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-sans text-slate-800 relative overflow-hidden">
      {/* ── Soft Ambient Background Glows ── */}
      <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full bg-emerald-100/30 blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[35%] h-[35%] rounded-full bg-cyan-100/30 blur-[140px] pointer-events-none z-0" />

      {/* ── Mobile Sidebar Backdrop ── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* SIDEBAR                                         */}
      {/* ═══════════════════════════════════════════════ */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col justify-between bg-white border-r border-slate-200/90 shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'w-72' : 'w-[88px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Brand Header */}
          <div className="h-20 flex items-center justify-between px-5 border-b border-slate-100 shrink-0">
            {sidebarOpen ? (
              <Link to="/admindashboard" className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-600/25 text-white shrink-0 group-hover:scale-105 transition-transform">
                  <Activity size={20} className="stroke-[2.5]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-extrabold text-slate-900 tracking-tight block leading-tight">
                      BoxCricket
                    </span>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md inline-block mt-0.5">
                    SUPER ADMIN
                  </span>
                </div>
              </Link>
            ) : (
              <Link to="/admindashboard" className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-500 flex items-center justify-center mx-auto shadow-md shadow-emerald-600/25 text-white shrink-0 hover:scale-105 transition-transform" title="BoxCricket Admin">
                <Activity size={20} className="stroke-[2.5]" />
              </Link>
            )}

            {/* Desktop Collapse / Mobile Close Button */}
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="hidden md:flex p-1.5 rounded-xl border border-slate-200/80 bg-slate-50 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white hover:shadow-md hover:shadow-emerald-600/25 hover:scale-105 active:scale-95 text-slate-400 transition-all cursor-pointer"
                title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>

              <button
                onClick={() => setMobileOpen(false)}
                className="md:hidden p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Navigation Items List */}
          <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
            {navSections.map((section, sIdx) => (
              <div key={sIdx} className="space-y-1">
                {sidebarOpen ? (
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest px-3 mb-2 flex items-center gap-1.5">
                    <span>{section.title}</span>
                  </p>
                ) : (
                  <div className="w-6 h-px bg-slate-200 mx-auto my-3" />
                )}

                <div className="space-y-1">
                  {section.items.map((item, iIdx) => {
                    const isActive = location.pathname === item.path;
                    const IconComponent = item.icon;

                    return (
                      <Link
                        key={iIdx}
                        to={item.path}
                        onClick={() => setMobileOpen(false)}
                        className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 border ${
                          isActive
                            ? 'bg-emerald-50/90 text-emerald-950 font-bold border-emerald-200/90 shadow-xs'
                            : 'border-transparent text-slate-600 hover:text-emerald-950 hover:bg-emerald-50/70 hover:border-emerald-200/70 hover:shadow-xs hover:translate-x-1.5'
                        } ${!sidebarOpen ? 'justify-center px-0 hover:translate-x-0' : ''}`}
                        title={!sidebarOpen ? item.name : undefined}
                      >
                        {/* Dynamic vertical accent indicator */}
                        <span
                          className={`absolute left-1 rounded-full transition-all duration-200 ${
                            isActive
                              ? 'top-2 bottom-2 w-1.5 bg-emerald-600 shadow-xs'
                              : 'top-3 bottom-3 w-1 bg-emerald-500 opacity-0 group-hover:opacity-100 group-hover:top-2 group-hover:bottom-2'
                          }`}
                        />

                        {/* Icon Wrapper with Lift & Glow effect */}
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                            isActive
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-600 group-hover:text-white group-hover:shadow-md group-hover:shadow-emerald-600/30 group-hover:scale-110'
                          }`}
                        >
                          <IconComponent size={16} className={isActive ? 'stroke-[2.5]' : 'stroke-[2]'} />
                        </div>

                        {/* Title & Badge (when expanded) */}
                        {sidebarOpen && (
                          <>
                            <span className="flex-1 truncate tracking-tight transition-colors group-hover:text-emerald-950">
                              {item.name}
                            </span>

                            {item.badge && (
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/80 shrink-0 group-hover:bg-amber-100/80 transition-colors">
                                {item.badge}
                              </span>
                            )}

                            {/* Chevron smoothly reveals on hover or remains on active */}
                            <ChevronRight
                              size={14}
                              className={`shrink-0 transition-all duration-200 ${
                                isActive
                                  ? 'text-emerald-700 opacity-100 translate-x-0'
                                  : 'text-emerald-600 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
                              }`}
                            />
                          </>
                        )}

                        {/* Floating tooltip when collapsed */}
                        {!sidebarOpen && (
                          <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-2xl opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 pointer-events-none transition-all duration-200 whitespace-nowrap z-50 flex items-center gap-1.5 border border-slate-700">
                            <span>{item.name}</span>
                            {item.badge && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-white">
                                {item.badge}
                              </span>
                            )}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Quick System Status Card (Visible when sidebar is expanded) */}
          {sidebarOpen && (
            <div className="mx-3.5 my-2 p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-teal-50/40 border border-emerald-100/90 text-xs shadow-xs hover:border-emerald-200 transition-colors">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="font-extrabold text-slate-800 text-[11px] tracking-wide">SYSTEM LIVE</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200/60 shadow-xs">
                  v2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                All microservices operational.
              </p>
            </div>
          )}

          {/* User Profile Card & Logout Footer */}
          <div className="p-3 border-t border-slate-100 shrink-0">
            <div className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-slate-50 border border-slate-200/70 hover:bg-white hover:border-emerald-200/90 hover:shadow-xs transition-all">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
                    SA
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                </div>
                {sidebarOpen && (
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">Super Admin</p>
                    <p className="text-[10px] text-slate-500 truncate font-mono">admin@boxcricket.com</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowLogoutModal(true)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-rose-600 hover:shadow-md hover:shadow-rose-600/25 hover:scale-105 active:scale-95 rounded-xl transition-all cursor-pointer shrink-0 border border-transparent hover:border-rose-600"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════════ */}
      {/* MAIN CONTENT AREA                               */}
      {/* ═══════════════════════════════════════════════ */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        {/* Topbar */}
        <header className="h-20 bg-white/95 backdrop-blur-xl border-b border-slate-200/90 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 flex-1">
            {/* Mobile Hamburger Menu Toggle */}
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer shadow-xs"
              title="Open Navigation Menu"
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 hidden sm:inline">Console /</span>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
                {getPageTitle()}
              </h1>
            </div>

            {/* Global Search */}
            <div className="relative w-full max-w-xs ml-6 hidden lg:block group">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors"
                size={16}
              />
              <input
                type="text"
                placeholder="Search console resources..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all outline-none"
              />
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 bg-slate-200/70 px-1.5 py-0.5 rounded border border-slate-300">
                /
              </kbd>
            </div>
          </div>

          {/* Right Topbar Actions */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              className="relative p-2.5 text-slate-500 hover:text-slate-900 transition-colors bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 cursor-pointer shadow-xs"
              title="Notifications"
            >
              <Bell size={16} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
            </button>

            <button
              onClick={() => setShowLogoutModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
              title="Logout"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <div className="w-px h-6 bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5 cursor-pointer group">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  Super Admin
                </p>
                <p className="text-[11px] text-slate-500">Root Operations</p>
              </div>
              <div className="p-0.5 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-xs text-white">
                <div className="w-8 h-8 rounded-[10px] bg-emerald-600 border border-white flex items-center justify-center font-bold text-xs text-white">
                  SA
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 relative bg-[#f8fafc]">
          <Outlet />
        </div>
      </main>

      {/* ── LOGOUT CONFIRMATION MODAL ── */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md p-6 rounded-3xl bg-white border border-slate-200 shadow-2xl space-y-6">
            <button
              onClick={() => setShowLogoutModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <LogOut size={24} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Confirm Logout</h3>
                <p className="text-xs text-slate-500">BoxCricket Admin Platform</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to logout? All active session credentials will be cleared.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-2"
              >
                <LogOut size={14} />
                <span>Yes, Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;

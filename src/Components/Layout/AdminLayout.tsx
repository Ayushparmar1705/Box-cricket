import React, { useState, useEffect, useRef } from 'react';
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
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  UserCheck,
  Sparkles
} from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { logoutUser, isAdmin } from '../../features/services/authService';
import { getOwnerRequestsApi } from '../../features/services/ProfileService';

interface NavItem {
  name: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  path: string;
  badge?: string | null;
}

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard, path: '/admindashboard' }
    ]
  },
  {
    title: 'Operations',
    items: [
      { name: 'Owner Requests', icon: FileText, path: '/owner-requests', badge: 'Review' },
      { name: 'Venues', icon: Building2, path: '/venues' },
      { name: 'Courts & Pitches', icon: Layers, path: '/courts' }
    ]
  },
  {
    title: 'Directory',
    items: [
      { name: 'Countries', icon: Globe2, path: '/countries' },
      { name: 'States', icon: MapPin, path: '/states' },
      { name: 'Cities', icon: Building2, path: '/cities' }
    ]
  },
  {
    title: 'Access Control',
    items: [
      { name: 'Roles & Access', icon: ShieldCheck, path: '/roles' }
    ]
  }
];

const ROUTE_META: Record<string, { title: string; section: string }> = {
  '/admindashboard': { title: 'Dashboard', section: 'Overview' },
  '/owner-requests': { title: 'Owner Requests', section: 'Operations' },
  '/venues': { title: 'Venues Management', section: 'Operations' },
  '/courts': { title: 'Courts & Pitches', section: 'Operations' },
  '/countries': { title: 'Countries Directory', section: 'Directory' },
  '/states': { title: 'States Directory', section: 'Directory' },
  '/cities': { title: 'Cities Directory', section: 'Directory' },
  '/roles': { title: 'Roles & Permissions', section: 'Access Control' }
};

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

const AdminLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  // Route Guard: Require valid token and SUPER_ADMIN role
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !isAdmin()) {
      toast.error('Super Admin access required. Please sign in.');
      navigate('/admin-login', { replace: true });
      return;
    }

    getOwnerRequestsApi()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        const pending = list.filter((r: any) => String(r?.status || '').toUpperCase() === 'PENDING').length;
        setPendingRequestsCount(pending);
      })
      .catch(() => {});
  }, [navigate]);

  // Keyboard shortcut '/' for search + Escape to close dropdowns
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Click outside to close popovers
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logoutUser();
    toast.success('Logged out successfully');
    navigate('/admin-login');
  };

  const currentMeta = ROUTE_META[location.pathname] || {
    title: 'Admin Console',
    section: 'Workspace'
  };

  const filteredRoutes = searchQuery.trim()
    ? ALL_NAV_ITEMS.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : ALL_NAV_ITEMS.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-[#111827] antialiased">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] z-40 md:hidden transition-opacity"
        />
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* SIDEBAR                                         */}
      {/* ═══════════════════════════════════════════════ */}
      <aside
        aria-label="Admin Navigation"
        className={`fixed md:sticky top-0 inset-y-0 left-0 z-50 h-screen flex flex-col bg-[#FFFFFF] border-r border-[#E5E7EB] transition-all duration-200 ease-out shrink-0 ${
          sidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'
        } w-64 ${mobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E5E7EB] shrink-0">
          <Link
            to="/admindashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'md:mx-auto' : ''}`}
            title="BoxCricket Admin"
          >
            <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white shrink-0 shadow-xs">
              <Sparkles size={16} strokeWidth={2.2} />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[#111827] tracking-tight truncate">
                    BoxCricket
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-[#4F46E5] border border-indigo-100">
                    Admin
                  </span>
                </div>
                <p className="text-[11px] text-[#64748B] truncate leading-tight">
                  Platform Console
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              {!sidebarCollapsed ? (
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {section.title}
                </p>
              ) : (
                <div className="w-6 h-px bg-[#E5E7EB] mx-auto my-2" />
              )}

              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.path;
                  const IconComponent = item.icon;
                  const dynamicBadge =
                    item.path === '/owner-requests' && pendingRequestsCount > 0
                      ? String(pendingRequestsCount)
                      : item.badge;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={`group relative flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30 ${
                        isActive
                          ? 'bg-indigo-50 text-[#4F46E5] font-semibold'
                          : 'text-[#64748B] font-medium hover:text-[#111827] hover:bg-[#F8FAFC]'
                      } ${sidebarCollapsed ? 'md:justify-center md:px-0' : ''}`}
                      title={sidebarCollapsed ? item.name : undefined}
                    >
                      <IconComponent
                        size={18}
                        strokeWidth={isActive ? 2 : 1.75}
                        className={`shrink-0 transition-colors ${
                          isActive
                            ? 'text-[#4F46E5]'
                            : 'text-[#64748B] group-hover:text-[#111827]'
                        }`}
                      />

                      {!sidebarCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.name}</span>
                          {dynamicBadge && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                isActive
                                  ? 'bg-[#4F46E5] text-white'
                                  : 'bg-indigo-50 text-[#4F46E5]'
                              }`}
                            >
                              {dynamicBadge}
                            </span>
                          )}
                        </>
                      )}

                      {/* Tooltip when collapsed on desktop */}
                      {sidebarCollapsed && (
                        <div className="hidden md:flex items-center gap-1.5 absolute left-full ml-2.5 px-2.5 py-1.5 bg-[#111827] text-white text-xs font-medium rounded-lg shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                          <span>{item.name}</span>
                          {dynamicBadge && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#4F46E5] text-white">
                              {dynamicBadge}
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

        {/* Bottom Admin Profile & Logout */}
        <div className="p-3 border-t border-[#E5E7EB] shrink-0 bg-[#FFFFFF]">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'md:flex-col md:gap-2' : 'justify-between gap-2'
            } p-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB]`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center font-semibold text-xs shrink-0">
                SA
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] truncate">Super Admin</p>
                  <p className="text-[11px] text-[#64748B] truncate">admin@boxcricket.com</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* ═══════════════════════════════════════════════ */}
      {/* MAIN CONTENT AREA                               */}
      {/* ═══════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Clean White Header */}
        <header className="h-16 bg-[#FFFFFF] border-b border-[#E5E7EB] flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 shrink-0">
          {/* Left: Sidebar Toggle + Breadcrumb + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-[#E5E7EB] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden md:flex p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-[#E5E7EB] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={17} strokeWidth={1.75} />
              ) : (
                <PanelLeftClose size={17} strokeWidth={1.75} />
              )}
            </button>

            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                <span>Admin</span>
                <ChevronRight size={12} />
                <span>{currentMeta.section}</span>
                <ChevronRight size={12} />
                <span className="text-[#111827] font-semibold truncate">{currentMeta.title}</span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-[#111827] tracking-tight truncate sm:hidden">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          {/* Right: Search, Notifications, Profile Dropdown */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Search Box with Quick Route Jump */}
            <div className="relative hidden lg:block w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to page..."
                className="w-full pl-9 pr-8 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] placeholder-[#64748B] focus:bg-white focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 outline-none transition-all"
              />
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#64748B] bg-white px-1.5 py-0.5 rounded border border-[#E5E7EB]">
                /
              </kbd>

              {searchFocused && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E5E7EB] rounded-xl shadow-lg py-1.5 z-50">
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Quick Navigation
                  </p>
                  {filteredRoutes.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-[#64748B]">No matching pages</p>
                  ) : (
                    filteredRoutes.map((route) => {
                      const Icon = route.icon;
                      return (
                        <button
                          key={route.path}
                          type="button"
                          onMouseDown={() => {
                            navigate(route.path);
                            setSearchQuery('');
                            setSearchFocused(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#111827] hover:bg-[#F8FAFC] text-left cursor-pointer"
                        >
                          <Icon size={14} className="text-[#64748B]" />
                          <span className="font-medium">{route.name}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Notifications Dropdown */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F8FAFC] border border-[#E5E7EB] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={16} strokeWidth={1.75} />
                {pendingRequestsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#4F46E5] ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E5E7EB] rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E7EB]">
                    <span className="text-xs font-bold text-[#111827]">Notifications</span>
                    <span className="text-[11px] font-semibold text-[#4F46E5]">
                      {pendingRequestsCount} Pending
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/owner-requests');
                    }}
                    className="w-full flex items-start gap-2.5 p-2 rounded-lg hover:bg-[#F8FAFC] text-left transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5">
                      <UserCheck size={14} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">
                        Owner KYC Queue
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {pendingRequestsCount > 0
                          ? `${pendingRequestsCount} partner verification request(s) awaiting review.`
                          : 'All owner verification requests are reviewed.'}
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E5E7EB] hover:bg-[#F8FAFC] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30"
              >
                <div className="w-7 h-7 rounded-md bg-[#4F46E5] text-white flex items-center justify-center font-semibold text-xs">
                  SA
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-[#111827]">
                  Super Admin
                </span>
                <ChevronDown size={14} className="text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E7EB] rounded-xl shadow-lg py-1.5 z-50">
                  <div className="px-3 py-2 border-b border-[#E5E7EB]">
                    <p className="text-xs font-bold text-[#111827]">Super Admin</p>
                    <p className="text-[11px] text-[#64748B] truncate">admin@boxcricket.com</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/admindashboard');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <LayoutDashboard size={14} className="text-[#64748B]" />
                    <span>Dashboard Overview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/roles');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <ShieldCheck size={14} className="text-[#64748B]" />
                    <span>Roles & Access</span>
                  </button>
                  <div className="my-1 border-t border-[#E5E7EB]" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutModal(false);
          }}
        >
          <div className="relative w-full max-w-md p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-xl space-y-5">
            <button
              type="button"
              onClick={() => setShowLogoutModal(false)}
              className="absolute top-4 right-4 text-[#64748B] hover:text-[#111827] p-1.5 rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <LogOut size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#111827]">Confirm Sign Out</h3>
                <p className="text-xs text-[#64748B]">BoxCricket Admin Console</p>
              </div>
            </div>

            <p className="text-sm text-[#64748B] leading-relaxed">
              Are you sure you want to sign out? Your current admin session will be ended.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;

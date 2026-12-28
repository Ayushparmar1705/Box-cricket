import React, { Suspense, useState, useEffect, useRef } from 'react';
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
import { logoutUser, isAdmin, getValidToken } from '../../features/services/authService';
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
      { name: 'Country', icon: Globe2, path: '/countries' },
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
  '/countries': { title: 'Country (India)', section: 'Directory' },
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

  // Route Guard: Require valid non-expired token and SUPER_ADMIN role
  useEffect(() => {
    const token = getValidToken();
    if (!token || !isAdmin()) {
      toast.error('Super Admin access required. Please sign in.', { id: 'admin-guard' });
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
    <div className="admin-theme min-h-screen bg-[#09090B] flex text-[#D4D4D8] antialiased">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-[2px] z-40 md:hidden transition-opacity duration-[180ms]"
        />
      )}

      {/* ═══════════════════════════════════════════════ */}
      {/* SIDEBAR                                         */}
      {/* ═══════════════════════════════════════════════ */}
      <aside
        aria-label="Admin Navigation"
        className={`fixed md:sticky top-0 inset-y-0 left-0 z-50 h-screen flex flex-col bg-[#0C0C0F] border-r border-[#27272A] transition-all duration-[180ms] ease-out shrink-0 ${
          sidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'
        } w-64 ${mobileOpen ? 'translate-x-0 shadow-2xl shadow-black/60' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#202023] shrink-0">
          <Link
            to="/admindashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'md:mx-auto' : ''}`}
            title="BoxCricket Admin"
          >
            <div className="w-8 h-8 rounded-[8px] bg-[#7C3AED] flex items-center justify-center text-white shrink-0">
              <Sparkles size={16} strokeWidth={2} />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[14px] font-semibold text-[#FAFAFA] tracking-[-0.015em] truncate">
                    BoxCricket
                  </span>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[6px] bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)]">
                    Admin
                  </span>
                </div>
                <p className="text-[11px] text-[#909099] truncate leading-tight">
                  Platform Console
                </p>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-[8px] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] transition-colors duration-[180ms] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              {!sidebarCollapsed ? (
                <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-[#909099]">
                  {section.title}
                </p>
              ) : (
                <div className="w-6 h-px bg-[#202023] mx-auto my-2" />
              )}

              <div className="space-y-1">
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
                      className={`group relative h-[42px] flex items-center gap-3 px-3 rounded-[8px] text-[14px] transition-all duration-[180ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/40 ${
                        isActive
                          ? 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA] font-medium border border-[rgba(139,92,246,0.25)]'
                          : 'text-[#A1A1AA] font-normal hover:text-[#FAFAFA] hover:bg-[#232326] border border-transparent'
                      } ${sidebarCollapsed ? 'md:justify-center md:px-0' : ''}`}
                      title={sidebarCollapsed ? item.name : undefined}
                    >
                      <IconComponent
                        size={17}
                        strokeWidth={1.75}
                        className={`shrink-0 transition-colors duration-[180ms] ${
                          isActive
                            ? 'text-[#FAFAFA]'
                            : 'text-[#A1A1AA] group-hover:text-[#FAFAFA]'
                        }`}
                      />

                      {!sidebarCollapsed && (
                        <>
                          <span className="flex-1 truncate">{item.name}</span>
                          {dynamicBadge && (
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                isActive
                                  ? 'bg-[#7C3AED] text-white'
                                  : 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)]'
                              }`}
                            >
                              {dynamicBadge}
                            </span>
                          )}
                        </>
                      )}

                      {/* Tooltip when collapsed on desktop */}
                      {sidebarCollapsed && (
                        <div className="hidden md:flex items-center gap-1.5 absolute left-full ml-2.5 px-2.5 py-1.5 bg-[#1C1C1F] border border-[#303034] text-[#FAFAFA] text-xs font-medium rounded-[8px] shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-[180ms] whitespace-nowrap z-50">
                          <span>{item.name}</span>
                          {dynamicBadge && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#7C3AED] text-white">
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
        <div className="p-3 border-t border-[#202023] shrink-0 bg-[#0C0C0F]">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'md:flex-col md:gap-2' : 'justify-between gap-2'
            } p-2.5 rounded-[12px] bg-[#141416] border border-[#27272A]`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[8px] bg-[rgba(139,92,246,0.16)] border border-[rgba(139,92,246,0.3)] text-[#A78BFA] flex items-center justify-center font-semibold text-xs shrink-0">
                SA
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#FAFAFA] truncate">Super Admin</p>
                  <p className="text-[12px] text-[#909099] truncate">admin@boxcricket.com</p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="p-1.5 rounded-[8px] text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors duration-[180ms] cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/40"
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
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-[#09090B]">
        {/* Minimal Dark Header */}
        <header className="h-16 bg-[#09090B] border-b border-[#27272A] flex items-center justify-between px-6 lg:px-8 sticky top-0 z-30 shrink-0">
          {/* Left: Sidebar Toggle + Breadcrumb + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden h-10 w-10 flex items-center justify-center rounded-[8px] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] border border-[#27272A] hover:border-[#3F3F46] transition-colors duration-[180ms] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden md:flex h-9 w-9 items-center justify-center rounded-[8px] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] border border-[#27272A] hover:border-[#3F3F46] transition-colors duration-[180ms] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/40"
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
              <div className="hidden sm:flex items-center gap-1.5 text-[13px] font-normal text-[#909099]">
                <span>Admin</span>
                <ChevronRight size={13} className="text-[#62626B]" />
                <span>{currentMeta.section}</span>
                <ChevronRight size={13} className="text-[#62626B]" />
                <span className="text-[#FAFAFA] font-medium truncate">{currentMeta.title}</span>
              </div>
              <h1 className="text-[15px] font-semibold text-[#FAFAFA] tracking-[-0.01em] truncate sm:hidden">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          {/* Right: Search, Notifications, Profile Dropdown */}
          <div className="flex items-center gap-3">
            {/* Search Box with Quick Route Jump */}
            <div className="relative hidden lg:block w-64">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#909099] pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to page..."
                className="w-full h-10 pl-9 pr-9 bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] rounded-[8px] text-[13px] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 outline-none transition-all duration-[180ms]"
              />
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#909099] bg-[#141416] px-1.5 py-0.5 rounded border border-[#27272A]">
                /
              </kbd>

              {searchFocused && (
                <div className="absolute left-0 right-0 mt-2 bg-[#1C1C1F] border border-[#303034] rounded-[12px] shadow-2xl shadow-black/60 py-1.5 z-50">
                  <p className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[#909099]">
                    Quick Navigation
                  </p>
                  {filteredRoutes.length === 0 ? (
                    <p className="px-3 py-2 text-[13px] text-[#909099]">No matching pages</p>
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
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-[#D4D4D8] hover:text-[#FAFAFA] hover:bg-[#232326] text-left transition-colors duration-[150ms] cursor-pointer"
                        >
                          <Icon size={15} className="text-[#A1A1AA]" />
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
                className="relative h-10 w-10 flex items-center justify-center rounded-[8px] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326] bg-[#141416] border border-[#27272A] hover:border-[#3F3F46] transition-colors duration-[180ms] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/40"
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={16} strokeWidth={1.75} />
                {pendingRequestsCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#8B5CF6] ring-2 ring-[#09090B]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-[#1C1C1F] border border-[#303034] rounded-[12px] shadow-2xl shadow-black/60 p-3 z-50">
                  <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[#27272A]">
                    <span className="text-[13px] font-medium text-[#FAFAFA]">Notifications</span>
                    <span className="text-[11px] font-medium text-[#A78BFA] bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] px-2 py-0.5 rounded-full">
                      {pendingRequestsCount} Pending
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/owner-requests');
                    }}
                    className="w-full flex items-start gap-2.5 p-2.5 rounded-[8px] hover:bg-[#232326] text-left transition-colors duration-[150ms] cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-[8px] bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] flex items-center justify-center shrink-0 mt-0.5">
                      <UserCheck size={14} />
                    </div>
                    <div>
                      <p className="text-[13px] font-medium text-[#FAFAFA]">
                        Owner KYC Queue
                      </p>
                      <p className="text-[12px] text-[#A1A1AA]">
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
                className="h-10 flex items-center gap-2 pl-2 pr-3 rounded-[8px] bg-[#141416] border border-[#27272A] hover:border-[#3F3F46] hover:bg-[#232326] transition-colors duration-[180ms] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/40"
              >
                <div className="w-7 h-7 rounded-[6px] bg-[#7C3AED] text-white flex items-center justify-center font-semibold text-xs">
                  SA
                </div>
                <span className="hidden sm:inline text-[13px] font-medium text-[#E4E4E7]">
                  Super Admin
                </span>
                <ChevronDown size={14} className="text-[#A1A1AA]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#1C1C1F] border border-[#303034] rounded-[12px] shadow-2xl shadow-black/60 py-1.5 z-50">
                  <div className="px-3 py-2 border-b border-[#27272A]">
                    <p className="text-[13px] font-medium text-[#FAFAFA]">Super Admin</p>
                    <p className="text-[12px] text-[#909099] truncate">admin@boxcricket.com</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/admindashboard');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#D4D4D8] hover:text-[#FAFAFA] hover:bg-[#232326] transition-colors duration-[150ms] cursor-pointer"
                  >
                    <LayoutDashboard size={15} className="text-[#A1A1AA]" />
                    <span>Dashboard Overview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/roles');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#D4D4D8] hover:text-[#FAFAFA] hover:bg-[#232326] transition-colors duration-[150ms] cursor-pointer"
                  >
                    <ShieldCheck size={15} className="text-[#A1A1AA]" />
                    <span>Roles & Access</span>
                  </button>
                  <div className="my-1 border-t border-[#27272A]" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#F87171] hover:bg-[#F87171]/10 transition-colors duration-[150ms] cursor-pointer"
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-6 lg:p-8 bg-[#09090B]">
          <div className="max-w-7xl mx-auto">
            <Suspense fallback={null}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutModal(false);
          }}
        >
          <div className="relative w-full max-w-md p-6 rounded-[16px] bg-[#18181B] border border-[#303034] shadow-2xl shadow-black/70 space-y-5">
            <button
              type="button"
              onClick={() => setShowLogoutModal(false)}
              className="absolute top-4 right-4 text-[#A1A1AA] hover:text-[#FAFAFA] p-1.5 rounded-[8px] hover:bg-[#232326] transition-colors duration-[180ms] cursor-pointer"
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-[10px] bg-[#F87171]/10 border border-[#F87171]/25 text-[#F87171] flex items-center justify-center shrink-0">
                <LogOut size={18} />
              </div>
              <div>
                <h3 className="text-[16px] font-semibold text-[#FAFAFA] tracking-[-0.01em]">Confirm Sign Out</h3>
                <p className="text-[12px] text-[#909099]">BoxCricket Admin Console</p>
              </div>
            </div>

            <p className="text-[14px] text-[#A1A1AA] leading-relaxed">
              Are you sure you want to sign out? Your current admin session will be ended.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#27272A]">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="h-10 px-4 rounded-[8px] border border-[#3F3F46] bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA] text-[14px] font-medium transition-colors duration-[180ms] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="h-10 px-4 rounded-[8px] bg-[#B91C1C] hover:bg-[#991B1B] text-white text-[14px] font-medium transition-colors duration-[180ms] cursor-pointer flex items-center gap-1.5"
              >
                <LogOut size={16} />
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

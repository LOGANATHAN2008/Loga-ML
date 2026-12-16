import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileText,
  FolderKanban,
  HelpCircle,
  Image,
  KeyRound,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  MessageSquare,
  Navigation,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Search,
  Settings,
  Shield,
  Sparkles,
  Terminal,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { isMaintenanceActive } from '../../utils/maintenance';
import BrandLogo, { BrandMark } from '../ui/BrandLogo';
import NotificationBell from '../ui/NotificationBell';
import UserAvatar from '../ui/UserAvatar';

export const ADMIN_NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { id: 'analytics', label: 'Dashboard', icon: BarChart3, roles: ['owner', 'manager', 'support'] },
    ],
  },
  {
    group: 'Operations',
    items: [
      { id: 'bookings', label: 'Bookings & Slots', icon: Calendar, roles: ['owner', 'manager', 'support'] },
      { id: 'inquiries', label: 'Contact Inquiries', icon: MessageSquare, roles: ['owner', 'manager', 'support'] },
      { id: 'communication', label: 'Client Inbox & Voice', icon: MessageCircle, roles: ['owner', 'manager', 'support'] },
      { id: 'projects', label: 'Projects', icon: FolderKanban, roles: ['owner', 'manager', 'support'] },
      { id: 'payments', label: 'Payments & Razorpay', icon: Wallet, roles: ['owner', 'manager', 'support'] },
      { id: 'orders', label: 'Orders & Reports', icon: CreditCard, roles: ['owner', 'manager', 'support'] },
      { id: 'invoices', label: 'Invoices', icon: FileText, roles: ['owner', 'manager', 'support'] },
      { id: 'users', label: 'Users & Team', icon: Users, roles: ['owner', 'manager', 'support'] },
    ],
  },
  {
    group: 'Marketing & Content',
    items: [
      { id: 'packages', label: 'Package Manager', icon: Package, roles: ['owner', 'manager', 'support'] },
      { id: 'offers', label: 'Pricing & Offers', icon: Percent, roles: ['owner', 'manager'] },
      { id: 'settings_announcement', label: 'Announcement Bar', icon: Megaphone, roles: ['owner', 'manager'] },
      { id: 'festivals', label: 'Festival Theme Manager', icon: Sparkles, roles: ['owner', 'manager'] },
      { id: 'ad_generator', label: 'Ad Generator', icon: Image, roles: ['owner', 'manager', 'support'] },
      { id: 'reviews', label: 'Reviews & Coupons', icon: Briefcase, roles: ['owner', 'manager', 'support'] },
    ],
  },
  {
    group: 'Insights',
    items: [
      { id: 'audit_logs', label: 'Audit Log', icon: Activity, roles: ['owner', 'manager'] },
    ],
  },
  {
    group: 'Settings',
    items: [
      { id: 'settings_site', label: 'Site & Brand', icon: Settings, roles: ['owner', 'manager'] },
      { id: 'settings_theme', label: 'Theme & Colors', icon: Palette, roles: ['owner', 'manager'] },
      { id: 'settings_navigation', label: 'Navbar & Footer', icon: Navigation, roles: ['owner', 'manager'] },
      { id: 'notifications', label: 'Notifications & Alerts', icon: Bell, roles: ['owner', 'manager', 'support'] },
      { id: 'settings_maintenance', label: 'Maintenance & Features', icon: Wrench, roles: ['owner', 'manager'] },
      { id: 'settings_integrations', label: 'Integrations', icon: KeyRound, roles: ['owner'] },
    ],
  },
];

export function canAccessAdminSection(adminRole, sectionId) {
  const effective = adminRole || 'owner';
  for (const grp of ADMIN_NAV_GROUPS) {
    const found = grp.items.find((i) => i.id === sectionId);
    if (found) return found.roles.includes(effective);
  }
  return false;
}

export default function AdminShell({
  activeTab,
  onSelectTab,
  unreadBookingsCount = 0,
  bookingsCount = 0,
  unreadInquiriesCount = 0,
  inquiriesCount = 0,
  searchableRecords = { bookings: [], inquiries: [], orders: [], projects: [], users: [] },
  children,
}) {
  const { firebaseUser, profile, adminRole, logout } = useAuth();
  const site = useSettings('site');
  const features = useSettings('features');
  const maintenanceOn = isMaintenanceActive(features?.maintenanceMode);
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const effectiveAdminRole = adminRole || 'owner';

  const visibleGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((grp) => ({
        ...grp,
        items: grp.items.filter((item) => item.roles.includes(effectiveAdminRole)),
      })).filter((grp) => grp.items.length > 0),
    [effectiveAdminRole]
  );

  const quickNavItems = useMemo(() => {
    const preferredIds = [
      'analytics',
      'bookings',
      'inquiries',
      'communication',
      'projects',
      'payments',
      'orders',
      'invoices',
      'packages',
      'offers',
      'festivals',
      'ad_generator',
      'users',
      'settings_site',
      'settings_theme',
    ];
    const flat = visibleGroups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.group })));
    const ordered = preferredIds
      .map((id) => flat.find((item) => item.id === id))
      .filter(Boolean);
    const rest = flat.filter((item) => !preferredIds.includes(item.id));
    return [...ordered, ...rest];
  }, [visibleGroups]);

  const quickTabRefs = useRef({});
  const dockGridRef = useRef(null);
  const dockPillRef = useRef(null);
  const dockDragRef = useRef({ active: false, dragging: false, startX: 0, pointerId: null, slot: 0 });
  const dockJustDraggedRef = useRef(false);
  const [dockDragSlot, setDockDragSlot] = useState(null);

  useEffect(() => {
    const el = quickTabRefs.current[activeTab];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab]);

  const currentMeta = useMemo(() => {
    for (const grp of ADMIN_NAV_GROUPS) {
      const found = grp.items.find((i) => i.id === activeTab);
      if (found) return { group: grp.group, label: found.label };
    }
    return { group: 'Overview', label: 'Admin Console' };
  }, [activeTab]);

  usePageMeta({
    title: `${currentMeta.label} — Admin Console`,
    canonicalPath: '/admin',
    robots: 'noindex,nofollow',
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        e.key === '?' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    visibleGroups.forEach((grp) => {
      grp.items.forEach((item) => {
        if (item.label.toLowerCase().includes(q) || grp.group.toLowerCase().includes(q)) {
          results.push({
            type: 'Admin Page',
            title: item.label,
            sub: grp.group,
            onPick: () => onSelectTab(item.id),
          });
        }
      });
    });

    (searchableRecords.bookings || []).forEach((b) => {
      if (
        b.id?.toLowerCase().includes(q) ||
        b.name?.toLowerCase().includes(q) ||
        b.email?.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Booking',
          title: `${b.name} (${b.id})`,
          sub: b.websiteType,
          onPick: () => onSelectTab('bookings'),
        });
      }
    });

    (searchableRecords.inquiries || []).forEach((inq) => {
      if (
        inq.name?.toLowerCase().includes(q) ||
        inq.email?.toLowerCase().includes(q) ||
        inq.phone?.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Inquiry',
          title: inq.name || inq.email,
          sub: `${inq.phone || ''} • ${String(inq.message || '').slice(0, 48)}`,
          onPick: () => onSelectTab('inquiries'),
        });
      }
    });

    (searchableRecords.orders || []).forEach((o) => {
      if (o.id?.toLowerCase().includes(q) || o.customerName?.toLowerCase().includes(q)) {
        results.push({
          type: 'Order',
          title: `${o.id} — ${o.customerName}`,
          sub: o.packageName,
          onPick: () => onSelectTab('orders'),
        });
      }
    });

    (searchableRecords.projects || []).forEach((p) => {
      if (p.title?.toLowerCase().includes(q) || p.customerName?.toLowerCase().includes(q)) {
        results.push({
          type: 'Project',
          title: p.title,
          sub: `${p.customerName} • ${p.stage}`,
          onPick: () => onSelectTab('projects'),
        });
      }
    });

    (searchableRecords.users || []).forEach((u) => {
      if (u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)) {
        results.push({
          type: 'User',
          title: u.name || u.email,
          sub: `${u.email} (${u.role})`,
          onPick: () => onSelectTab('users'),
        });
      }
    });

    return results.slice(0, 12);
  }, [globalQuery, visibleGroups, searchableRecords, onSelectTab]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const displayName =
    profile?.name || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Admin';

  const dockBaseIds = ['analytics', 'bookings', 'communication', 'payments'];
  const dockTabIdx = dockBaseIds.indexOf(activeTab);
  const dockActiveIndex = mobileOpen || dockTabIdx === -1 ? 4 : dockTabIdx;

  useEffect(() => {
    const onMove = (e) => {
      const st = dockDragRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      const grid = dockGridRef.current;
      const pill = dockPillRef.current;
      if (!grid || !pill) return;

      const dx = Math.abs(e.clientX - st.startX);
      if (!st.dragging && dx > 6) {
        st.dragging = true;
      }
      if (!st.dragging) return;
      e.preventDefault();

      const rect = grid.getBoundingClientRect();
      const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const floatSlot = Math.max(0, Math.min(4, rel * 5 - 0.5));
      const snapped = Math.round(floatSlot);
      st.slot = snapped;
      setDockDragSlot(snapped);

      pill.style.transition = 'none';
      pill.style.transform = `translateX(${floatSlot * 100}%) scale(1.06)`;
    };

    const onUp = (e) => {
      const st = dockDragRef.current;
      if (!st.active || (e && e.pointerId !== st.pointerId)) return;
      const wasDragging = st.dragging;
      const chosenSlot = st.slot;

      st.active = false;
      st.dragging = false;
      st.pointerId = null;
      setDockDragSlot(null);

      if (dockPillRef.current) {
        dockPillRef.current.style.transition = 'transform 320ms cubic-bezier(0.22,1,0.36,1)';
        dockPillRef.current.style.transform = `translateX(${dockActiveIndex * 100}%)`;
      }

      if (wasDragging) {
        dockJustDraggedRef.current = true;
        window.setTimeout(() => {
          dockJustDraggedRef.current = false;
        }, 120);
        if (chosenSlot === 4) {
          setMobileOpen(true);
        } else {
          const targetId = dockBaseIds[chosenSlot];
          if (targetId) {
            setMobileOpen(false);
            onSelectTab(targetId);
          }
        }
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dockActiveIndex, onSelectTab]);

  const renderSidebarLinks = (isMobile = false) => (
    <div className="flex-1 overflow-y-auto space-y-5 p-3">
      {visibleGroups.map((grp) => (
        <div key={grp.group}>
          {(!collapsed || isMobile) && (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              {grp.group}
            </p>
          )}
          <div className="space-y-1">
            {grp.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    if (isMobile) setMobileOpen(false);
                  }}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-btn px-3 text-xs font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 text-white font-semibold border border-amber-300/70 shadow-[0_6px_16px_rgba(29,78,216,0.2)]'
                      : 'text-slate-700 hover:bg-amber-50/60 hover:text-blue-700'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon size={16} className={`shrink-0 ${active ? 'text-amber-300' : 'text-blue-600/80'}`} />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </span>

                  {(!collapsed || isMobile) && item.id === 'bookings' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        unreadBookingsCount > 0
                          ? 'bg-emerald-500 text-white animate-pulse'
                          : active
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {unreadBookingsCount > 0 ? `+${unreadBookingsCount}` : bookingsCount}
                    </span>
                  )}

                  {(!collapsed || isMobile) && item.id === 'inquiries' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        unreadInquiriesCount > 0
                          ? 'bg-emerald-500 text-white animate-pulse'
                          : active
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {unreadInquiriesCount > 0 ? `+${unreadInquiriesCount}` : inquiriesCount}
                    </span>
                  )}

                  {(!collapsed || isMobile) && item.id === 'settings_maintenance' && maintenanceOn && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white animate-pulse">
                      ON
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div data-admin-shell="true" className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-amber-200/70 bg-white/95 backdrop-blur-sm transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-amber-200/60 bg-gradient-to-r from-white via-blue-50/30 to-amber-50/30 px-3.5">
          {!collapsed ? (
            <Link to="/" aria-label="Home">
              <BrandLogo size="sm" subtitle="ADMIN STUDIO" />
            </Link>
          ) : (
            <Link to="/" aria-label="Home" className="mx-auto">
              <BrandMark className="h-8 w-8" />
            </Link>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="p-2 flex justify-center border-b border-blue-100">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
            >
              <PanelLeftOpen size={16} />
            </button>
          </div>
        )}

        {renderSidebarLinks(false)}

        <div className="border-t border-blue-100 p-3 space-y-2">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-btn px-3 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut size={16} className="shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer (Native App Sheet) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-[85vw] max-w-xs flex-col bg-white rounded-r-3xl shadow-2xl overflow-hidden border-r border-amber-300/60">
            {/* Mobile Drawer Brand + Admin Profile Card (White + Royal Blue + Gold) */}
            <div className="bg-gradient-to-br from-[#0B1B3F] via-[#1E3A8A] to-[#2563EB] border-b border-amber-300/45 p-4 text-white">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm border border-amber-300/50 shadow-sm">
                    <BrandMark className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold leading-tight text-white">
                      {site?.brand || 'Loga ML'}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                      Admin Studio
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sidebar"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 border border-amber-200/35 text-white hover:bg-white/25"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 p-2.5 border border-amber-300/35 backdrop-blur-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    profile={profile}
                    firebaseUser={firebaseUser}
                    size={36}
                    className="h-9 w-9 shrink-0 ring-2 ring-amber-300/80"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{displayName}</p>
                    <span className="inline-block rounded-full border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200">
                      {effectiveAdminRole}
                    </span>
                  </div>
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 shadow-sm"
                >
                  <ExternalLink size={12} />
                  <span>Site</span>
                </a>
              </div>
            </div>

            {renderSidebarLinks(true)}

            <div className="border-t border-blue-100 p-3 bg-slate-50/70">
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 active:scale-[0.99]"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-white/60 ios-liquid-header md:border-blue-100 md:bg-white/95">
          <div className="flex h-14 sm:h-16 items-center justify-between gap-2.5 px-3.5 sm:px-6">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-white to-amber-50/70 text-blue-700 shadow-sm active:scale-95 md:hidden"
              >
                <Menu size={18} />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-amber-700 font-semibold">
                  <span>{currentMeta.group}</span>
                  <ChevronRight size={11} className="hidden sm:inline text-amber-500" />
                  <span className="hidden sm:inline font-bold text-blue-700">
                    {currentMeta.label}
                  </span>
                </div>
                <h1 className="font-heading text-sm sm:text-lg font-bold text-slate-900 truncate leading-tight">
                  {currentMeta.label}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Quick search"
                className="inline-flex h-9 sm:min-h-[38px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-slate-50 px-2.5 sm:px-3 text-xs text-slate-600 hover:border-blue-400 hover:bg-white"
              >
                <Search size={15} className="text-blue-600" />
                <span className="hidden sm:inline">Quick search...</span>
                <kbd className="hidden lg:inline rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]">
                  Ctrl K
                </kbd>
              </button>

              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View public site"
                className="inline-flex h-9 sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">View site</span>
              </a>

              <Link
                to="/developer"
                aria-label="Open Developer Workspace"
                className="hidden sm:inline-flex h-9 sm:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-semibold text-cyan-300 hover:bg-slate-800"
              >
                <Terminal size={13} />
                <span>Dev Studio</span>
              </Link>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard shortcuts"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-white text-slate-600 hover:text-blue-600"
              >
                <HelpCircle size={16} />
              </button>

              <NotificationBell />

              <Link
                to="/dashboard/profile"
                className="flex items-center gap-2.5 rounded-full border border-amber-300/75 bg-white p-0.5 sm:py-1 sm:pl-1 sm:pr-3 text-xs shadow-sm hover:border-amber-400"
              >
                <UserAvatar
                  profile={profile}
                  firebaseUser={firebaseUser}
                  size={32}
                  className="h-8 w-8 ring-2 ring-amber-300/70"
                />
                <span className="hidden lg:flex flex-col leading-tight text-left">
                  <span className="font-semibold text-slate-900 truncate max-w-[140px]">
                    {displayName}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-amber-600">
                    {effectiveAdminRole}
                  </span>
                </span>
              </Link>
            </div>
          </div>

          {/* Mobile Horizontal Quick-Tab Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-amber-200/50 bg-gradient-to-r from-white/50 via-blue-50/35 to-amber-50/35 px-3.5 py-2 md:hidden">
            {quickNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badgeCount =
                item.id === 'bookings' && unreadBookingsCount > 0
                  ? `+${unreadBookingsCount}`
                  : item.id === 'inquiries' && unreadInquiriesCount > 0
                    ? `+${unreadInquiriesCount}`
                    : null;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    quickTabRefs.current[item.id] = el;
                  }}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white border border-amber-300/80 shadow-[0_4px_12px_rgba(29,78,216,0.26)]'
                      : 'border border-amber-200/70 bg-white/80 text-slate-700 backdrop-blur-md hover:border-amber-300'
                  }`}
                >
                  <Icon size={13} className={`shrink-0 ${active ? 'text-amber-300' : 'text-blue-600'}`} />
                  <span>{item.label}</span>
                  {badgeCount && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                        active ? 'bg-white text-blue-700' : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 min-w-0 w-full px-3.5 py-3.5 pb-28 sm:p-6 lg:p-8 md:pb-8 max-w-7xl mx-auto">
          {children}
        </main>
      </div>

      {/* Floating Apple iOS-Style Liquid Transparent Glass Bottom Dock (Draggable Pill) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-40 rounded-[28px] ios-liquid-dock p-1.5 md:hidden select-none touch-none"
      >
        {/* Specular top rim glint (White + Gold) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-amber-200 to-transparent opacity-95"
        />

        <div
          ref={dockGridRef}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dockDragRef.current = {
              active: true,
              dragging: false,
              startX: e.clientX,
              pointerId: e.pointerId,
              slot: dockActiveIndex,
            };
          }}
          className="relative grid grid-cols-5 items-center cursor-grab active:cursor-grabbing"
        >
          {/* Sliding / Draggable liquid glass capsule indicator */}
          <div
            ref={dockPillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 p-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: '20%',
              transform: `translateX(${dockActiveIndex * 100}%)`,
            }}
          >
            <div className="h-full w-full rounded-[22px] ios-liquid-pill" />
          </div>

          {[
            { id: 'analytics', label: 'Home', icon: BarChart3 },
            {
              id: 'bookings',
              label: 'Bookings',
              icon: Calendar,
              badge: unreadBookingsCount > 0 ? unreadBookingsCount : null,
            },
            { id: 'communication', label: 'Inbox', icon: MessageCircle },
            { id: 'payments', label: 'Payments', icon: Wallet },
          ].map((dock, idx) => {
            const Icon = dock.icon;
            const active =
              dockDragSlot !== null ? dockDragSlot === idx : activeTab === dock.id && !mobileOpen;
            return (
              <button
                key={dock.id}
                type="button"
                draggable={false}
                onClick={(e) => {
                  if (dockJustDraggedRef.current) {
                    e.preventDefault();
                    return;
                  }
                  setMobileOpen(false);
                  onSelectTab(dock.id);
                }}
                className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[22px] py-2 text-[10px] transition-all duration-200 active:scale-95 ${
                  active
                    ? 'text-blue-600 font-bold'
                    : 'text-slate-700/90 font-semibold hover:text-slate-900'
                }`}
              >
                <div className="relative">
                  <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                  {dock.badge ? (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-white shadow-sm ring-1 ring-white">
                      {dock.badge}
                    </span>
                  ) : null}
                </div>
                <span className="leading-tight tracking-[-0.01em]">{dock.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            draggable={false}
            onClick={(e) => {
              if (dockJustDraggedRef.current) {
                e.preventDefault();
                return;
              }
              setMobileOpen(true);
            }}
            className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[22px] py-2 text-[10px] transition-all duration-200 active:scale-95 ${
              (dockDragSlot !== null ? dockDragSlot === 4 : dockActiveIndex === 4)
                ? 'text-blue-600 font-bold'
                : 'text-slate-700/90 font-semibold hover:text-slate-900'
            }`}
          >
            <LayoutGrid
              size={18}
              strokeWidth={
                (dockDragSlot !== null ? dockDragSlot === 4 : dockActiveIndex === 4) ? 2.4 : 1.9
              }
            />
            <span className="leading-tight tracking-[-0.01em]">More</span>
          </button>
        </div>
      </nav>

      {/* Global Search Modal (Ctrl/Cmd+K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-20 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-blue-100 px-4 py-3">
              <Search size={18} className="text-blue-600" />
              <input
                autoFocus
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Jump to admin screen, booking, order, project, or client..."
                className="flex-1 text-sm text-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {!globalQuery.trim() ? (
                <p className="p-4 text-center text-xs text-slate-500">
                  Type to search across {site?.brand || 'Loga ML'} bookings, orders, clients, or settings pages.
                </p>
              ) : searchResults.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-500">No matches found.</p>
              ) : (
                searchResults.map((r, idx) => (
                  <button
                    key={`${r.type}-${idx}`}
                    type="button"
                    onClick={() => {
                      r.onPick();
                      setSearchOpen(false);
                      setGlobalQuery('');
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-blue-50"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{r.title}</p>
                      <p className="text-[11px] text-slate-500">{r.sub}</p>
                    </div>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                      {r.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                <Shield size={16} className="text-blue-600" />
                <span>Admin Shortcuts &amp; Role</span>
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex justify-between">
                <span>Global search</span>
                <kbd className="rounded border px-2 py-0.5 font-mono text-[11px]">Ctrl / Cmd + K</kbd>
              </li>
              <li className="flex justify-between">
                <span>Shortcuts help</span>
                <kbd className="rounded border px-2 py-0.5 font-mono text-[11px]">?</kbd>
              </li>
              <li className="flex justify-between">
                <span>Close modal</span>
                <kbd className="rounded border px-2 py-0.5 font-mono text-[11px]">Esc</kbd>
              </li>
            </ul>
            <p className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-[11px] text-blue-900">
              Current Admin Role: <strong className="uppercase">{effectiveAdminRole}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

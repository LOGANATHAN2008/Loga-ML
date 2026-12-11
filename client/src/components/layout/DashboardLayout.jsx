import {
  Briefcase,
  Calendar,
  CalendarPlus,
  CreditCard,
  ExternalLink,
  FolderKanban,
  Gift,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Package,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getWhatsAppUrl, SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { isMaintenanceActive } from '../../utils/maintenance';
import BrandLogo, { BrandMark } from '../ui/BrandLogo';
import MaintenanceScreen from './MaintenanceScreen';
import NotificationBell from '../ui/NotificationBell';
import SwipeablePager from '../ui/SwipeablePager';
import UserAvatar from '../ui/UserAvatar';

const CUSTOMER_SWIPE_NAV = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Projects', to: '/dashboard/projects', icon: FolderKanban },
  { label: 'Inbox & Chat', to: '/dashboard/inbox', icon: MessageSquare },
  { label: 'Bookings', to: '/dashboard/bookings', icon: Calendar },
  { label: 'Orders', to: '/dashboard/orders', icon: Package },
  { label: 'Payments', to: '/dashboard/payments', icon: CreditCard },
  { label: 'Profile', to: '/dashboard/profile', icon: User },
];

const buildCustomerGroups = (whatsappHref) => [
  {
    group: 'Workspace',
    items: [
      { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'My Projects', to: '/dashboard/projects', icon: FolderKanban },
      { label: 'Inbox & Voice Chat', to: '/dashboard/inbox', icon: MessageSquare },
      { label: 'Consultations & Meet', to: '/dashboard/bookings', icon: Calendar },
    ],
  },
  {
    group: 'Billing & Invoices',
    items: [
      { label: 'Orders & Invoices', to: '/dashboard/orders', icon: Package },
      { label: 'Payment History', to: '/dashboard/payments', icon: CreditCard },
    ],
  },
  {
    group: 'Explore & Book',
    items: [
      { label: 'Book Free Call', to: '/book', icon: CalendarPlus },
      { label: 'Website Packages', to: '/packages', icon: Sparkles },
      { label: '100+ Templates', to: '/templates', icon: LayoutGrid },
      { label: 'All Services', to: '/services', icon: Briefcase },
      { label: 'Portfolio Work', to: '/portfolio', icon: Globe },
    ],
  },
  {
    group: 'Account & Support',
    items: [
      {
        label: 'Refer & Earn',
        to: '/dashboard/profile#referral-section',
        icon: Gift,
        hashMatch: '#referral-section',
        badge: 'Share',
      },
      {
        label: 'Profile & Password',
        to: '/dashboard/profile',
        icon: User,
        end: true,
        hashMatch: '',
      },
      {
        label: 'Privacy & Legal',
        to: '/dashboard/profile#privacy-controls',
        icon: ShieldCheck,
        hashMatch: '#privacy-controls',
      },
      { label: 'FAQ & Help', to: '/faq', icon: HelpCircle },
      {
        label: 'WhatsApp Support',
        to: whatsappHref,
        icon: MessageCircle,
        external: true,
        badge: 'Live',
      },
    ],
  },
];

const buildDeveloperGroups = (whatsappHref) => [
  {
    group: 'Developer Hub',
    items: [
      { label: 'Workspace', to: '/developer', icon: FolderKanban, end: true },
      {
        label: 'Refer & Earn',
        to: '/dashboard/profile#referral-section',
        icon: Gift,
        hashMatch: '#referral-section',
      },
      {
        label: 'Profile & Password',
        to: '/dashboard/profile',
        icon: User,
        end: true,
        hashMatch: '',
      },
      {
        label: 'Privacy & Legal',
        to: '/dashboard/profile#privacy-controls',
        icon: ShieldCheck,
        hashMatch: '#privacy-controls',
      },
    ],
  },
  {
    group: 'Resources & Help',
    items: [
      { label: '100+ Templates', to: '/templates', icon: LayoutGrid },
      { label: 'All Services', to: '/services', icon: Briefcase },
      { label: 'FAQ & Help', to: '/faq', icon: HelpCircle },
      {
        label: 'WhatsApp Support',
        to: whatsappHref,
        icon: MessageCircle,
        external: true,
        badge: 'Live',
      },
    ],
  },
];

export default function DashboardLayout({ title = 'Dashboard', navItems = null, children }) {
  const { firebaseUser, profile, role, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const features = useSettings('features');
  const site = useSettings('site');

  usePageMeta({
    title,
    canonicalPath: pathname,
    robots: 'noindex,nofollow',
  });

  const whatsappHref = useMemo(
    () =>
      getWhatsAppUrl(
        `Hi ${site?.owner || SITE.owner}, I am ${
          profile?.name || firebaseUser?.displayName || 'a client'
        } reaching out from my ${site?.brand || SITE.brand} portal.`
      ),
    [firebaseUser?.displayName, profile?.name, site?.brand, site?.owner]
  );

  const sidebarGroups = useMemo(() => {
    if (navItems) return [{ group: 'Navigation', items: navItems }];
    if (role === 'developer') return buildDeveloperGroups(whatsappHref);
    const customerGroups = buildCustomerGroups(whatsappHref);
    if (role === 'admin') {
      return [
        {
          group: 'Admin Switch',
          items: [
            {
              label: 'Admin Console',
              to: '/admin',
              icon: Shield,
              end: true,
              badge: 'Studio',
            },
          ],
        },
        ...customerGroups,
      ];
    }
    return customerGroups;
  }, [navItems, role, whatsappHref]);

  const swipeItems = useMemo(() => {
    if (navItems) return navItems;
    if (role === 'admin') {
      return [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
        { label: 'Projects', to: '/dashboard/projects', icon: FolderKanban },
        { label: 'Inbox & Chat', to: '/dashboard/inbox', icon: MessageSquare },
        { label: 'Bookings', to: '/dashboard/bookings', icon: Calendar },
        { label: 'Orders', to: '/dashboard/orders', icon: Package },
        { label: 'Payments', to: '/dashboard/payments', icon: CreditCard },
        { label: 'Profile', to: '/dashboard/profile', icon: User },
        { label: 'Admin', to: '/admin', icon: Shield, end: true },
      ];
    }
    if (role === 'developer') {
      return [
        { label: 'Workspace', to: '/developer', icon: FolderKanban, end: true },
        { label: 'Profile', to: '/dashboard/profile', icon: User },
      ];
    }
    return CUSTOMER_SWIPE_NAV;
  }, [navItems, role]);

  const dockItems = useMemo(() => {
    if (navItems) return navItems.slice(0, 5);
    if (role === 'admin') {
      return [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
        { label: 'Projects', to: '/dashboard/projects', icon: FolderKanban },
        { label: 'Orders', to: '/dashboard/orders', icon: Package },
        { label: 'Profile', to: '/dashboard/profile', icon: User },
        { label: 'Admin', to: '/admin', icon: Shield, end: true },
      ];
    }
    if (role === 'developer') {
      return [
        { label: 'Workspace', to: '/developer', icon: FolderKanban, end: true },
        { label: 'Profile', to: '/dashboard/profile', icon: User },
      ];
    }
    return [
      { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Projects', to: '/dashboard/projects', icon: FolderKanban },
      { label: 'Inbox', to: '/dashboard/inbox', icon: MessageSquare },
      { label: 'Orders', to: '/dashboard/orders', icon: Package },
      { label: 'Profile', to: '/dashboard/profile', icon: User },
    ];
  }, [navItems, role]);

  const displayName =
    profile?.name || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Account';

  const currentNavIndex = Math.max(
    0,
    swipeItems.findIndex((it) => (it.end ? pathname === it.to : pathname.startsWith(it.to)))
  );
  const dockCount = Math.max(1, dockItems.length);
  const dockActiveIdx = Math.max(
    0,
    dockItems.findIndex((it) => (it.end ? pathname === it.to : pathname.startsWith(it.to)))
  );
  const dashDockGridRef = useRef(null);
  const dashDockPillRef = useRef(null);
  const dashDockDragRef = useRef({ active: false, dragging: false, startX: 0, pointerId: null, slot: 0 });
  const [dashDockDragSlot, setDashDockDragSlot] = useState(null);

  useEffect(() => {
    const onMove = (e) => {
      const st = dashDockDragRef.current;
      if (!st.active || e.pointerId !== st.pointerId) return;
      const grid = dashDockGridRef.current;
      const pill = dashDockPillRef.current;
      if (!grid || !pill || dockCount < 2) return;

      if (!st.dragging && Math.abs(e.clientX - st.startX) > 6) {
        st.dragging = true;
      }
      if (!st.dragging) return;
      e.preventDefault();

      const rect = grid.getBoundingClientRect();
      const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const floatSlot = Math.max(0, Math.min(dockCount - 1, rel * dockCount - 0.5));
      const snapped = Math.round(floatSlot);
      st.slot = snapped;
      setDashDockDragSlot(snapped);

      pill.style.transition = 'none';
      pill.style.transform = `translateX(${floatSlot * 100}%) scale(1.06)`;
    };

    const onUp = (e) => {
      const st = dashDockDragRef.current;
      if (!st.active || (e && e.pointerId !== st.pointerId)) return;
      const wasDragging = st.dragging;
      const chosenSlot = st.slot;

      st.active = false;
      st.dragging = false;
      st.pointerId = null;
      setDashDockDragSlot(null);

      if (dashDockPillRef.current) {
        dashDockPillRef.current.style.transition = 'transform 320ms cubic-bezier(0.22,1,0.36,1)';
        dashDockPillRef.current.style.transform = `translateX(${dockActiveIdx * 100}%)`;
      }

      if (wasDragging && dockItems[chosenSlot]) {
        navigate(dockItems[chosenSlot].to);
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
  }, [dockActiveIdx, dockCount, dockItems, navigate]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const maintenance = features?.maintenanceMode;
  const allowAdminBypass =
    pathname.startsWith('/admin') ||
    (role === 'admin' && maintenance?.allowAdmins !== false);
  if (isMaintenanceActive(maintenance) && !allowAdminBypass) {
    return <MaintenanceScreen maintenance={maintenance} site={site} />;
  }

  const isSidebarItemActive = (item) => {
    if (item.external) return false;
    const basePath = item.to.split('#')[0];
    if ('hashMatch' in item) {
      return pathname === basePath && (hash || '') === item.hashMatch;
    }
    return item.end ? pathname === basePath : pathname.startsWith(basePath);
  };

  const renderSidebarNav = (isMobile = false) => (
    <nav
      className="flex-1 overflow-y-auto space-y-4 p-3"
      aria-label="Dashboard navigation"
    >
      {sidebarGroups.map((grp) => (
        <div key={grp.group}>
          {(!collapsed || isMobile) ? (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-600/80">
              {grp.group}
            </p>
          ) : (
            <div className="my-2 border-t border-blue-100/80" />
          )}
          <div className="space-y-1">
            {grp.items.map((item) => {
              const Icon = item.icon;
              const active = isSidebarItemActive(item);
              const itemClass = `flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold shadow-[0_6px_16px_rgba(37,99,235,0.22)]'
                  : 'text-slate-600 hover:bg-blue-50/85 hover:text-blue-700'
              }`;

              const inner = (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      size={17}
                      className={`shrink-0 ${active ? 'text-white' : 'text-blue-600'}`}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </span>
                  {(!collapsed || isMobile) && item.badge && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? 'bg-white/20 text-white'
                          : item.badge === 'Live'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {(!collapsed || isMobile) && item.external && !item.badge && (
                    <ExternalLink size={13} className="shrink-0 text-slate-400" />
                  )}
                </>
              );

              if (item.external) {
                return (
                  <a
                    key={item.label}
                    href={item.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (isMobile) setMobileOpen(false);
                    }}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={itemClass}
                  >
                    {inner}
                  </a>
                );
              }

              return (
                <Link
                  key={`${item.to}-${item.label}`}
                  to={item.to}
                  onClick={() => {
                    if (isMobile) setMobileOpen(false);
                  }}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={itemClass}
                >
                  {inner}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div data-client-shell="true" className="min-h-screen w-full overflow-x-clip bg-white text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex md:sticky md:top-0 md:h-screen shrink-0 flex-col border-r border-blue-100/90 bg-white/95 backdrop-blur-sm transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-blue-100/80 bg-gradient-to-r from-white via-blue-50/40 to-white px-4">
          {!collapsed ? (
            <Link to="/" aria-label="Home">
              <BrandLogo
                size="sm"
                subtitle={role === 'developer' ? 'DEVELOPER HUB' : 'CLIENT PORTAL'}
              />
            </Link>
          ) : (
            <Link to="/" aria-label="Home">
              <BrandMark className="h-8 w-8" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200/80 bg-white text-blue-600 hover:bg-blue-50"
          >
            <Menu size={18} />
          </button>
        </div>

        {renderSidebarNav(false)}

        <div className="shrink-0 border-t border-blue-100 p-3">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={17} className="shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-white/60 ios-liquid-header px-3.5 sm:px-6 md:border-blue-100 md:bg-white/95">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50/70 text-blue-600 md:hidden"
            >
              <Menu size={18} />
            </button>
            <h1 className="font-heading text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center rounded-full border border-blue-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              Public Site
            </Link>
            <NotificationBell />
            <Link
              to={role === 'customer' ? '/dashboard/profile' : '#'}
              className="flex items-center gap-2.5 rounded-full border border-blue-200/90 bg-white p-0.5 sm:py-1 sm:pl-1 sm:pr-3 shadow-sm hover:border-blue-400"
            >
              <UserAvatar
                profile={profile}
                firebaseUser={firebaseUser}
                size={32}
                className="h-8 w-8 ring-2 ring-blue-100"
              />
              <span className="hidden sm:inline text-xs font-semibold text-slate-900 max-w-[160px] truncate">
                {displayName}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-x-clip p-3.5 pb-28 sm:p-6 lg:p-8 md:pb-8 max-w-6xl w-full mx-auto">
          <SwipeablePager
            items={swipeItems}
            currentIndex={currentNavIndex}
            onSelectIndex={(idx) => {
              const target = swipeItems[idx];
              if (target?.to) navigate(target.to);
            }}
            onDragProgress={(progress) => {
              if (dashDockPillRef.current && !dashDockDragRef.current.dragging) {
                dashDockPillRef.current.style.transition =
                  progress === 0 ? 'transform 320ms cubic-bezier(0.22,1,0.36,1)' : 'none';
                dashDockPillRef.current.style.transform = `translateX(${
                  (dockActiveIdx + progress * 0.42) * 100
                }%)`;
              }
            }}
            disabled={mobileOpen}
          >
            {children}
          </SwipeablePager>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full max-h-dvh w-[84vw] max-w-xs flex-col rounded-r-3xl border-r border-blue-200 bg-white shadow-2xl overflow-hidden">
            <div className="shrink-0 bg-gradient-to-br from-[#0B245B] via-[#1D4ED8] to-[#3B82F6] p-4 text-white">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/15 backdrop-blur-sm">
                    <BrandMark className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold leading-tight text-white">
                      {site?.brand || SITE.brand}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100">
                      {role === 'developer' ? 'Developer Hub' : 'Client Portal'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white hover:bg-white/25"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/20 bg-white/10 p-2.5 backdrop-blur-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    profile={profile}
                    firebaseUser={firebaseUser}
                    size={36}
                    className="h-9 w-9 shrink-0 ring-2 ring-white/40"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{displayName}</p>
                    <p className="truncate text-[10px] text-blue-100">
                      {firebaseUser?.email || 'Verified Account'}
                    </p>
                  </div>
                </div>
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="shrink-0 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 shadow-sm"
                >
                  Site
                </Link>
              </div>
            </div>

            {renderSidebarNav(true)}

            <div className="shrink-0 border-t border-blue-100 p-3 bg-slate-50/70">
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Apple iOS-Style Liquid Transparent Glass Bottom Tab Bar (Draggable Pill) */}
      <nav
        className="fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 rounded-[28px] ios-liquid-dock p-1.5 md:hidden select-none touch-none"
        aria-label="Mobile dashboard bar"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-95"
        />
        <div
          ref={dashDockGridRef}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dashDockDragRef.current = {
              active: true,
              dragging: false,
              startX: e.clientX,
              pointerId: e.pointerId,
              slot: dockActiveIdx,
            };
          }}
          className="relative flex items-center"
        >
          <div
            ref={dashDockPillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 p-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${100 / dockCount}%`,
              transform: `translateX(${dockActiveIdx * 100}%)`,
            }}
          >
            <div className="h-full w-full rounded-[22px] ios-liquid-pill" />
          </div>

          {dockItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => {
                  const active = dashDockDragSlot !== null ? dashDockDragSlot === idx : isActive;
                  return `relative z-10 flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] py-2 text-[10px] transition-all duration-200 active:scale-95 ${
                    active
                      ? 'text-blue-600 font-bold'
                      : 'text-slate-700/90 font-semibold'
                  }`;
                }}
              >
                <Icon size={18} />
                <span
                  className={`truncate leading-tight tracking-[-0.01em] ${
                    dockCount <= 3 ? 'max-w-full px-1' : 'max-w-[60px]'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

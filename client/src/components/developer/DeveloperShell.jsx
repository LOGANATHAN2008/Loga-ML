import {
  Briefcase,
  CheckSquare,
  Code2,
  ExternalLink,
  FolderKanban,
  FolderPlus,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Terminal,
  User,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getWhatsAppUrl, SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { isMaintenanceActive } from '../../utils/maintenance';
import MaintenanceScreen from '../layout/MaintenanceScreen';
import { BrandMark } from '../ui/BrandLogo';
import NotificationBell from '../ui/NotificationBell';
import UserAvatar from '../ui/UserAvatar';

const DEV_ACCENT_KEY = 'lml_dev_accent';
const ACCENT_OPTIONS = [
  { id: 'cyan', label: 'Cyan IDE', dot: 'bg-cyan-400' },
  { id: 'emerald', label: 'Emerald Matrix', dot: 'bg-emerald-400' },
  { id: 'violet', label: 'Violet Night', dot: 'bg-violet-400' },
];

export default function DeveloperShell({
  title = 'Developer Workspace',
  activeView = 'dashboard',
  onSelectView,
  activeFilter = 'all',
  onSelectFilter,
  counts = { all: 0, active: 0, testing: 0, overdue: 0, completed: 0, pendingTasks: 0 },
  activeTab = 'build',
  onSelectTab,
  onOpenCreateProject,
  children,
}) {
  const { firebaseUser, profile, role, logout } = useAuth();
  const site = useSettings('site');
  const features = useSettings('features');
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accent, setAccent] = useState(() => {
    try {
      return localStorage.getItem(DEV_ACCENT_KEY) || 'cyan';
    } catch {
      return 'cyan';
    }
  });

  usePageMeta({
    title,
    canonicalPath: pathname,
    robots: 'noindex,nofollow',
  });

  const handleAccentChange = (nextAccent) => {
    setAccent(nextAccent);
    try {
      localStorage.setItem(DEV_ACCENT_KEY, nextAccent);
    } catch {
      // ignore storage errors
    }
  };

  const whatsappHref = useMemo(
    () =>
      getWhatsAppUrl(
        `Hi ${site?.owner || SITE.owner}, I am ${
          profile?.name || firebaseUser?.displayName || 'a developer'
        } reaching out from Developer Workspace.`
      ),
    [firebaseUser?.displayName, profile?.name, site?.owner]
  );

  const maintenance = features?.maintenanceMode;
  const allowAdminBypass = role === 'admin' && maintenance?.allowAdmins !== false;
  if (isMaintenanceActive(maintenance) && !allowAdminBypass) {
    return <MaintenanceScreen maintenance={maintenance} site={site} />;
  }

  const displayName =
    profile?.name || firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'Developer';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const queueFilters = [
    { id: 'all', label: 'All Projects', count: counts.all },
    { id: 'active', label: 'In Progress', count: counts.active },
    { id: 'testing', label: 'QA & Testing', count: counts.testing },
    { id: 'overdue', label: 'Overdue', count: counts.overdue, danger: counts.overdue > 0 },
    { id: 'completed', label: 'Shipped', count: counts.completed },
  ];

  const resourceLinks = [
    ...(role === 'admin'
      ? [{ label: 'Admin Console', to: '/admin', icon: Shield, badge: 'Owner' }]
      : []),
    { label: '100+ Templates', to: '/templates', icon: LayoutGrid },
    { label: 'All Services', to: '/services', icon: Briefcase },
    { label: 'Profile & Password', to: '/dashboard/profile', icon: User },
    { label: 'FAQ & Docs', to: '/faq', icon: HelpCircle },
    { label: 'Support Chat', to: whatsappHref, icon: MessageCircle, external: true, badge: 'Live' },
  ];

  const renderSidebarBody = (isMobile = false) => (
    <div className="flex-1 overflow-y-auto space-y-5 p-3">
      <div>
        {(!collapsed || isMobile) && (
          <p className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-400/80">
            {'// Workspace'}
          </p>
        )}
        <div className="space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: counts.pendingTasks },
            { id: 'projects', label: 'Project Management', icon: FolderKanban, badge: counts.all },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView?.(item.id);
                  if (isMobile) setMobileOpen(false);
                }}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 font-semibold shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                    : 'text-slate-400 border border-transparent hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={15} className={`shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </span>
                {(!collapsed || isMobile) && item.badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      isActive ? 'bg-cyan-400/20 text-cyan-200' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {onOpenCreateProject && (
            <button
              type="button"
              onClick={() => {
                onOpenCreateProject();
                if (isMobile) setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? 'Create New Project' : undefined}
              className="mt-1.5 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all"
            >
              <FolderPlus size={15} className="shrink-0" />
              {(!collapsed || isMobile) && <span>New Project</span>}
            </button>
          )}
        </div>
      </div>

      <div>
        {(!collapsed || isMobile) && (
          <p className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-400/80">
            {'// Project Queue'}
          </p>
        )}
        <div className="space-y-1">
          {queueFilters.map((flt) => {
            const isActive = activeView === 'projects' && activeFilter === flt.id;
            return (
              <button
                key={flt.id}
                type="button"
                onClick={() => {
                  onSelectFilter?.(flt.id);
                  onSelectView?.('projects');
                  if (isMobile) setMobileOpen(false);
                }}
                title={collapsed && !isMobile ? flt.label : undefined}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/40 font-semibold shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                    : 'text-slate-400 border border-transparent hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <FolderKanban
                    size={15}
                    className={`shrink-0 ${
                      isActive ? 'text-cyan-400' : flt.danger ? 'text-red-400' : 'text-slate-500'
                    }`}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{flt.label}</span>}
                </span>
                {(!collapsed || isMobile) && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      flt.danger
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                        : isActive
                          ? 'bg-cyan-400/20 text-cyan-200'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {flt.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {(!collapsed || isMobile) ? (
          <p className="mb-2 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            {'// Resources'}
          </p>
        ) : (
          <div className="my-2 border-t border-slate-800" />
        )}
        <div className="space-y-1">
          {resourceLinks.map((item) => {
            const Icon = item.icon;
            const baseClass =
              'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors';
            const inner = (
              <>
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={15} className="shrink-0 text-slate-500" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </span>
                {(!collapsed || isMobile) && item.badge && (
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                    {item.badge}
                  </span>
                )}
                {(!collapsed || isMobile) && item.external && !item.badge && (
                  <ExternalLink size={12} className="shrink-0 text-slate-500" />
                )}
              </>
            );
            return item.external ? (
              <a
                key={item.label}
                href={item.to}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (isMobile) setMobileOpen(false);
                }}
                className={baseClass}
              >
                {inner}
              </a>
            ) : (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (isMobile) setMobileOpen(false);
                }}
                className={baseClass}
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-dev-shell="true"
      data-dev-accent={accent}
      className="min-h-screen w-full overflow-x-clip flex text-slate-100"
    >
      {/* Desktop IDE Sidebar */}
      <aside
        className={`hidden md:flex md:sticky md:top-0 md:h-screen shrink-0 flex-col border-r border-slate-800/90 bg-[#090E1A]/95 backdrop-blur-md transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/90 px-4">
          {!collapsed ? (
            <Link to="/" className="flex items-center gap-2.5 min-w-0" aria-label="Home">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-slate-900 shadow-inner">
                <BrandMark className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-sm font-bold text-white truncate">
                  {site?.brand || SITE.brand}
                </p>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                  DEV STUDIO
                </p>
              </div>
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
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="px-3 pt-3">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex h-9 w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <PanelLeftOpen size={16} />
            </button>
          </div>
        )}

        {renderSidebarBody(false)}

        <div className="shrink-0 border-t border-slate-800/90 p-3 space-y-2">
          {!collapsed && (
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
              <span className="text-slate-500 uppercase">{role || 'dev'}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 text-xs font-semibold text-slate-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut size={15} className="shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Engineering Canvas */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-slate-800/90 bg-[#090E1A]/85 px-3.5 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-cyan-400 md:hidden"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                <Terminal size={16} />
              </span>
              <div className="min-w-0">
                <h1 className="font-heading text-sm sm:text-base font-bold text-white truncate flex items-center gap-2">
                  <span>{title}</span>
                  <span className="hidden lg:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE SYNC
                  </span>
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onSelectView && (
              <div className="hidden lg:flex items-center rounded-full border border-slate-800 bg-slate-900/90 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => onSelectView('dashboard')}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    activeView === 'dashboard'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView('projects')}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    activeView === 'projects'
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Projects
                </button>
              </div>
            )}

            {onOpenCreateProject && (
              <button
                type="button"
                onClick={onOpenCreateProject}
                className="dev-btn-primary inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs"
              >
                <FolderPlus size={14} />
                <span className="hidden sm:inline">New Project</span>
              </button>
            )}

            {/* Developer Accent Theme Selector */}
            <div
              className="hidden sm:flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900/90 p-1"
              role="group"
              aria-label="Developer IDE theme accent"
            >
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleAccentChange(opt.id)}
                  title={opt.label}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                    accent === opt.id
                      ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                  <span className="hidden xl:inline">{opt.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <Code2 size={13} />
              <span>Site</span>
            </Link>

            <NotificationBell theme="dark" />

            <Link
              to="/dashboard/profile"
              className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 p-0.5 sm:py-1 sm:pl-1 sm:pr-3 hover:border-cyan-500/50"
            >
              <UserAvatar
                profile={profile}
                firebaseUser={firebaseUser}
                size={30}
                className="h-8 w-8 ring-2 ring-cyan-500/30"
              />
              <span className="hidden sm:inline text-xs font-semibold text-slate-100 max-w-[140px] truncate">
                {displayName}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 overflow-x-clip p-3.5 pb-28 sm:p-6 lg:p-8 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full max-h-dvh w-[84vw] max-w-xs flex-col rounded-r-3xl border-r border-slate-800 bg-[#090E1A] shadow-2xl overflow-hidden">
            <div className="shrink-0 border-b border-slate-800 bg-gradient-to-br from-[#0F172A] to-[#090E1A] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-slate-900">
                    <BrandMark className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-white">
                      {site?.brand || SITE.brand}
                    </p>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                      DEV STUDIO
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs">
                <span className="truncate font-semibold text-slate-200">{displayName}</span>
                <span className="font-mono text-[10px] uppercase text-cyan-400">
                  {role || 'dev'}
                </span>
              </div>
            </div>

            {renderSidebarBody(true)}

            <div className="shrink-0 border-t border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-1.5">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleAccentChange(opt.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium ${
                      accent === opt.id ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                    <span>{opt.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-bold text-red-300"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Dark Glassmorphic Dock */}
      {onSelectTab && (
        <nav
          className="fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 rounded-[26px] dev-dock p-1.5 md:hidden"
          aria-label="Developer workspace tabs"
        >
          <div className="grid grid-cols-5 items-center gap-1">
            {[
              { id: 'dashboard', label: 'Home', icon: LayoutDashboard, isView: true },
              { id: 'build', label: 'Build', icon: Terminal },
              { id: 'spec', label: 'Tasks', icon: CheckSquare },
              { id: 'files', label: 'Files', icon: FolderKanban },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = item.isView
                ? activeView === 'dashboard'
                : activeView === 'projects' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.isView) {
                      onSelectView?.('dashboard');
                    } else {
                      onSelectView?.('projects');
                      onSelectTab(item.id);
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-[20px] py-2 text-[10px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400'
                  }`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 rounded-[20px] py-2 text-[10px] font-semibold text-slate-400"
            >
              <Menu size={16} />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSettings, useSettingsMeta } from '../../context/SettingsContext';
import { getDashboardPathForRole } from '../auth/ProtectedRoute';
import BrandLogo from '../ui/BrandLogo';
import NotificationBell from '../ui/NotificationBell';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const { pathname } = useLocation();
  const { firebaseUser, role } = useAuth();
  const navSettings = useSettings('navigation');
  const site = useSettings('site');
  const theme = useSettings('theme');
  const { isDarkEffective, toggleDarkMode } = useSettingsMeta();

  const navRef = useRef(null);
  const closeTimerRef = useRef(null);

  const navbarCfg = navSettings?.navbar || {};
  const navItems = Array.isArray(navbarCfg.links) ? navbarCfg.links : [];
  const ctaLabel = navbarCfg.ctaLabel || 'Book Free Call';
  const ctaLink = navbarCfg.ctaLink || '/book';
  const isSticky = navbarCfg.sticky !== false;

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
    setMobileExpanded(null);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setOpenMenu(null);
      }
    };
    const onPointerDown = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const dashboardHref = getDashboardPathForRole(role);

  const isItemActive = (item) => {
    if (item.external) return false;
    if (item.end) return pathname === item.to;
    if (pathname === item.to) return true;
    return (item.matchPrefixes || []).some((prefix) => pathname.startsWith(prefix));
  };

  const handleMouseEnter = (label) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setOpenMenu(label);
  };

  const handleMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => setOpenMenu(null), 130);
  };

  return (
    <header
      className={`${
        isSticky ? 'sticky top-0' : 'relative'
      } z-40 bg-white/95 shadow-[0_2px_16px_rgba(37,99,235,0.06)] backdrop-blur-md`}
    >
      <div className="container-luxury flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          aria-label={`${site?.brand || 'Loga ML'} by ${site?.owner || 'Loganathan M'} home`}
          className="flex items-center rounded-lg py-1 pr-2 focus-visible:outline-blue-600 shrink-0"
        >
          <BrandLogo />
        </Link>

        {/* Desktop Navigation */}
        <nav
          ref={navRef}
          className="hidden items-center gap-1 xl:gap-2 lg:flex"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const active = isItemActive(item);
            const hasChildren = Boolean(item.children?.length);
            const isOpen = openMenu === item.label;
            const isExternal = Boolean(item.external || /^https?:\/\//i.test(item.to || ''));

            const pillClass = `relative inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-sm transition-colors duration-150 ${
              active
                ? 'bg-blue-50 font-semibold text-blue-600 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-[2.5px] after:w-5 after:rounded-full after:bg-blue-600'
                : 'font-medium text-slate-700 hover:bg-blue-50/70 hover:text-blue-600'
            }`;

            if (!hasChildren) {
              return isExternal ? (
                <a
                  key={`${item.label}-${item.to}`}
                  href={item.to}
                  target={item.newTab ? '_blank' : undefined}
                  rel={item.newTab ? 'noopener noreferrer' : undefined}
                  className={pillClass}
                >
                  <span>{item.label}</span>
                </a>
              ) : (
                <NavLink
                  key={`${item.label}-${item.to}`}
                  to={item.to || '/'}
                  end={Boolean(item.end)}
                  target={item.newTab ? '_blank' : undefined}
                  className={pillClass}
                >
                  <span>{item.label}</span>
                </NavLink>
              );
            }

            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => handleMouseEnter(item.label)}
                onMouseLeave={handleMouseLeave}
              >
                <div className={pillClass}>
                  {isExternal ? (
                    <a
                      href={item.to}
                      target={item.newTab ? '_blank' : undefined}
                      rel={item.newTab ? 'noopener noreferrer' : undefined}
                      className="focus:outline-none"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.to || '/'} className="focus:outline-none">
                      {item.label}
                    </Link>
                  )}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`${item.label} menu`}
                    onClick={() => setOpenMenu(isOpen ? null : item.label)}
                    className="inline-flex items-center justify-center rounded p-0.5 text-current"
                  >
                    <ChevronDown
                      size={14}
                      strokeWidth={2.2}
                      className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="absolute left-0 top-full pt-2 z-50 w-64">
                    <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white p-2 shadow-[0_14px_34px_rgba(37,99,235,0.14)]">
                      {item.children.map((sub) =>
                        sub.external ? (
                          <a
                            key={sub.label}
                            href={sub.external}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setOpenMenu(null)}
                            className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-blue-50"
                          >
                            <span className="block text-xs font-semibold text-slate-900">
                              {sub.label}
                            </span>
                            {sub.desc && (
                              <span className="mt-0.5 block text-[11px] text-slate-500">
                                {sub.desc}
                              </span>
                            )}
                          </a>
                        ) : (
                          <Link
                            key={sub.label}
                            to={sub.to}
                            onClick={() => setOpenMenu(null)}
                            className="block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-blue-50"
                          >
                            <span className="block text-xs font-semibold text-slate-900">
                              {sub.label}
                            </span>
                            {sub.desc && (
                              <span className="mt-0.5 block text-[11px] text-slate-500">
                                {sub.desc}
                              </span>
                            )}
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex shrink-0">
          {theme?.allowThemeToggle && (
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle color theme"
              className="flex h-10 w-10 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
            >
              {isDarkEffective ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}
          {firebaseUser ? (
            <>
              <NotificationBell />
              <Link to={dashboardHref} className="btn-gold-outline px-4 py-2 text-xs">
                Dashboard
              </Link>
            </>
          ) : (
            <Link to="/login" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-blue-600">
              Sign In
            </Link>
          )}
          {/^https?:\/\//i.test(ctaLink) ? (
            <a href={ctaLink} target="_blank" rel="noopener noreferrer" className="btn-gold px-4 py-2.5 text-xs">
              {ctaLabel}
            </a>
          ) : (
            <Link to={ctaLink} className="btn-gold px-4 py-2.5 text-xs">
              {ctaLabel}
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 lg:hidden"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-blue-100 bg-white/95 backdrop-blur-md lg:hidden"
        >
          <nav className="container-luxury flex flex-col gap-1 py-4" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const active = isItemActive(item);
              const hasChildren = Boolean(item.children?.length);
              const expanded = mobileExpanded === item.label;
              const isExternal = Boolean(item.external || /^https?:\/\//i.test(item.to || ''));

              if (!hasChildren) {
                return isExternal ? (
                  <a
                    key={`${item.label}-${item.to}`}
                    href={item.to}
                    target={item.newTab ? '_blank' : undefined}
                    rel={item.newTab ? 'noopener noreferrer' : undefined}
                    className="min-h-[44px] flex items-center rounded-xl px-4 text-sm font-medium text-slate-600 hover:bg-blue-50/70 hover:text-slate-900"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={`${item.label}-${item.to}`}
                    to={item.to || '/'}
                    className={`min-h-[44px] flex items-center rounded-xl px-4 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#EFF6FF] font-semibold text-blue-600'
                        : 'text-slate-600 hover:bg-blue-50/70 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              }

              return (
                <div key={item.label}>
                  <div
                    className={`min-h-[44px] flex items-center justify-between rounded-xl px-4 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#EFF6FF] font-semibold text-blue-600'
                        : 'text-slate-600 hover:bg-blue-50/70 hover:text-slate-900'
                    }`}
                  >
                    <Link to={item.to || '/'} className="flex-1 py-2">
                      {item.label}
                    </Link>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-label={`Toggle ${item.label} submenu`}
                      onClick={() => setMobileExpanded(expanded ? null : item.label)}
                      className="p-2 text-current"
                    >
                      <ChevronDown
                        size={16}
                        className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                  {expanded && (
                    <div className="ml-4 mt-1 space-y-1 border-l border-blue-100 pl-3">
                      {item.children.map((sub) =>
                        sub.external ? (
                          <a
                            key={sub.label}
                            href={sub.external}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                          >
                            {sub.label}
                          </a>
                        ) : (
                          <Link
                            key={sub.label}
                            to={sub.to}
                            className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                          >
                            {sub.label}
                          </Link>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-blue-100 pt-4">
              {firebaseUser ? (
                <Link to={dashboardHref} className="btn-gold-outline min-h-[44px] px-4 py-2.5 text-center">
                  Dashboard
                </Link>
              ) : (
                <Link to="/login" className="btn-gold-outline min-h-[44px] px-4 py-2.5 text-center">
                  Sign In
                </Link>
              )}
              <Link to={ctaLink} className="btn-gold min-h-[44px] px-4 py-2.5 text-center">
                {ctaLabel}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

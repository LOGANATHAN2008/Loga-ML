import { collection, getDocs } from 'firebase/firestore';
import {
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  FileCode2,
  Home,
  Layers,
  MessageCircle,
  Package,
  Rocket,
  Scale,
  Search,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../config/firebase';
import { PUBLIC_ROUTES, ROUTE_GROUPS_ORDER } from '../config/routes.config';
import { getWhatsAppUrl, SITE } from '../config/site';
import { usePageMeta } from '../hooks/usePageMeta';

const GROUP_ICONS = {
  Main: Home,
  Services: Layers,
  Packages: Package,
  Portfolio: Briefcase,
  'Get Started': Rocket,
  Account: User,
  Legal: Scale,
};

function sortByOrder(a, b) {
  return Number(a.sortOrder ?? 999) - Number(b.sortOrder ?? 999);
}

export default function SitemapPage() {
  usePageMeta({
    title: 'Sitemap',
    description: `Browse every public page, service, website package, portfolio case study, and legal policy on ${SITE.brand}.`,
    canonicalPath: '/sitemap',
    robots: 'index,follow',
  });

  const [query, setQuery] = useState('');
  const [dynamicItems, setDynamicItems] = useState({
    Services: [],
    Packages: [],
    Portfolio: [],
  });
  const [loadingDynamic, setLoadingDynamic] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const searchInputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [srvSnap, pkgSnap, portSnap] = await Promise.all([
          getDocs(collection(db, 'services')),
          getDocs(collection(db, 'packages')),
          getDocs(collection(db, 'portfolio')),
        ]);

        if (!active) return;

        const services = srvSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((d) => d.isActive === true)
          .sort(sortByOrder)
          .map((d) => ({
            group: 'Services',
            label: d.title || d.id,
            path: `/services/${d.slug || d.id}`,
            desc: d.description || 'Custom digital engineering service',
          }));

        const packages = pkgSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((d) => d.isActive === true)
          .sort(sortByOrder)
          .map((d) => ({
            group: 'Packages',
            label: d.subtitle ? `${d.name} – ${d.subtitle}` : `${d.name} Package`,
            path: `/packages/${d.slug || d.id}`,
            desc: d.invoiceDesc || `${d.deliveryDays || '-'} days delivery plan`,
          }));

        const portfolio = portSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((d) => d.isActive === true)
          .sort(sortByOrder)
          .map((d) => ({
            group: 'Portfolio',
            label: d.title || d.id,
            path: `/portfolio/${d.slug || d.id}`,
            desc: d.category
              ? `${d.category} — ${d.description || ''}`
              : d.description || 'Delivered client project case study',
          }));

        setDynamicItems({ Services: services, Packages: packages, Portfolio: portfolio });
      } catch {
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoadingDynamic(false);
      }
    }

    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const groupedRoutes = useMemo(() => {
    const groups = {};
    for (const groupName of ROUTE_GROUPS_ORDER) {
      groups[groupName] = [];
    }
    for (const route of PUBLIC_ROUTES) {
      if (!groups[route.group]) groups[route.group] = [];
      groups[route.group].push(route);
    }
    for (const key of Object.keys(dynamicItems)) {
      if (!groups[key]) groups[key] = [];
      groups[key] = [...groups[key], ...dynamicItems[key]];
    }
    return groups;
  }, [dynamicItems]);

  const totalPagesCount = useMemo(
    () =>
      ROUTE_GROUPS_ORDER.reduce((sum, name) => sum + (groupedRoutes[name]?.length || 0), 0),
    [groupedRoutes]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    return ROUTE_GROUPS_ORDER.map((groupName) => {
      const items = groupedRoutes[groupName] || [];
      const matching = normalizedQuery
        ? items.filter(
            (item) =>
              item.label.toLowerCase().includes(normalizedQuery) ||
              (item.desc || '').toLowerCase().includes(normalizedQuery) ||
              groupName.toLowerCase().includes(normalizedQuery)
          )
        : items;

      return { groupName, items: matching, totalInGroup: items.length };
    }).filter((section) => {
      if (normalizedQuery) return section.items.length > 0;
      const isDynamicGroup = ['Services', 'Packages', 'Portfolio'].includes(section.groupName);
      return section.totalInGroup > 0 || (loadingDynamic && isDynamicGroup);
    });
  }, [groupedRoutes, normalizedQuery, loadingDynamic]);

  const toggleGroupExpand = (groupName) => {
    setExpandedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  return (
    <div className="bg-gradient-to-b from-blue-50/60 via-white to-white">
      {/* Hero */}
      <section className="pt-10 pb-8 md:pt-14 md:pb-10">
        <div className="container-luxury">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link to="/" className="hover:text-blue-600">
              Home
            </Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="font-medium text-slate-900">Sitemap</span>
          </nav>

          <p className="font-heading text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
            SITEMAP
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Sitemap
            </h1>
            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
              {loadingDynamic ? 'Loading pages...' : `${totalPagesCount} pages`}
            </span>
          </div>
          <p className="mt-2.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            Every page on {SITE.brand} in one place.
          </p>

          {loadFailed && (
            <p
              role="status"
              className="mt-3 inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800"
            >
              Some dynamic catalog pages couldn&apos;t load — showing core pages.
            </p>
          )}

          {/* Search Input */}
          <div className="mt-6 max-w-xl">
            <label htmlFor="sitemap-search" className="sr-only">
              Filter pages on {SITE.brand}
            </label>
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="sitemap-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, services, packages, policies..."
                className="min-h-[48px] w-full rounded-btn border border-blue-200 bg-white pl-11 pr-24 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear sitemap search"
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                >
                  <X size={16} />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500 sm:inline-block">
                  Ctrl + K
                </kbd>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Group Cards Grid */}
      <section className="pb-14 md:pb-16">
        <div className="container-luxury">
          {filteredSections.length === 0 ? (
            <div className="rounded-card border border-blue-200 bg-white p-10 text-center shadow-card">
              <p className="font-heading text-lg font-semibold text-slate-900">
                No pages match &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Try searching for services, pricing, privacy, booking, or portfolio.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn-gold-outline mt-5 min-h-[40px] px-4 text-xs"
              >
                Show all pages
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredSections.map(({ groupName, items }) => {
                const Icon = GROUP_ICONS[groupName] || Layers;
                const headingId = `sitemap-group-${groupName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                const isDynamicGroup = ['Services', 'Packages', 'Portfolio'].includes(groupName);
                const isExpanded = Boolean(normalizedQuery || expandedGroups[groupName]);
                const hasMore = !normalizedQuery && items.length > 6;
                const visibleItems = isExpanded ? items : items.slice(0, 6);

                return (
                  <section
                    key={groupName}
                    aria-labelledby={headingId}
                    className="card-luxury flex flex-col p-6"
                  >
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-blue-100 pb-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                          <Icon size={19} aria-hidden="true" />
                        </div>
                        <h2 id={headingId} className="font-heading text-lg font-bold text-slate-900">
                          {groupName}
                        </h2>
                      </div>
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {items.length}
                      </span>
                    </div>

                    <ul className="flex-1 space-y-1.5">
                      {visibleItems.map((item) => (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            className="group flex items-start justify-between gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-blue-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                          >
                            <div className="min-w-0">
                              <span className="inline-block font-medium text-sm text-slate-900 transition-all duration-200 group-hover:translate-x-1 group-hover:text-blue-600">
                                {item.label}
                              </span>
                              {item.desc && (
                                <p className="line-clamp-1 text-xs text-slate-500 mt-0.5">
                                  {item.desc}
                                </p>
                              )}
                            </div>
                            <ArrowUpRight
                              size={15}
                              aria-hidden="true"
                              className="mt-0.5 shrink-0 text-slate-300 transition-colors group-hover:text-blue-600"
                            />
                          </Link>
                        </li>
                      ))}

                      {loadingDynamic && isDynamicGroup && (
                        <>
                          <li className="px-2.5 py-2">
                            <div className="h-4 w-3/4 rounded bg-blue-50 animate-pulse" />
                            <div className="mt-1.5 h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
                          </li>
                          <li className="px-2.5 py-2">
                            <div className="h-4 w-2/3 rounded bg-blue-50 animate-pulse" />
                            <div className="mt-1.5 h-3 w-5/6 rounded bg-slate-100 animate-pulse" />
                          </li>
                        </>
                      )}
                    </ul>

                    {hasMore && (
                      <div className="mt-4 border-t border-blue-100 pt-3">
                        <button
                          type="button"
                          onClick={() => toggleGroupExpand(groupName)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded px-1 py-0.5"
                        >
                          {isExpanded ? 'Show fewer' : `Show all (${items.length})`}
                        </button>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* Bottom Strip */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-card border border-blue-200 bg-white p-6 shadow-card sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-900">
                Looking for something else?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Reach out directly or inspect our XML index for search engines.
              </p>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                <FileCode2 size={14} aria-hidden="true" />
                <span>XML sitemap for search engines (/sitemap.xml)</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/contact" className="btn-gold min-h-[44px] px-5 text-xs">
                Contact Us
              </Link>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold-outline min-h-[44px] gap-1.5 px-4 text-xs"
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

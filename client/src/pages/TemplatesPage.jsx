import {
  Box,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import SectionHeading from '../components/ui/SectionHeading';
import {
  TEMPLATE_CATEGORIES,
  TOTAL_TEMPLATES_COUNT,
  WEBSITE_TEMPLATES,
} from '../data/templatesCatalog';
import { usePageMeta } from '../hooks/usePageMeta';
import { renderTemplateHtml } from '../templates/renderTemplateHtml';

const VIEWPORT_OPTIONS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, widthClass: 'w-full' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, widthClass: 'w-full max-w-[768px]' },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, widthClass: 'w-full max-w-[390px]' },
];

const BATCH_SIZE = 24;

export default function TemplatesPage() {
  usePageMeta({
    title: `${TOTAL_TEMPLATES_COUNT}+ Website & 3D Interactive Templates`,
    description:
      `Browse and live-preview ${TOTAL_TEMPLATES_COUNT}+ Standard and 3D interactive Three.js templates across 18 categories including Hotels, Schools, Colleges, Portfolios, Businesses, Coaching, Photography, Automobile & Law.`,
    canonicalPath: '/templates',
  });

  const [category, setCategory] = useState('All');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | '3d' | 'classic'
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [previewTpl, setPreviewTpl] = useState(null);
  const [viewport, setViewport] = useState('desktop');
  const [copiedId, setCopiedId] = useState('');

  const categoryCounts = useMemo(() => {
    const map = { All: WEBSITE_TEMPLATES.length };
    for (const t of WEBSITE_TEMPLATES) {
      map[t.category] = (map[t.category] || 0) + 1;
    }
    return map;
  }, []);

  const total3dCount = useMemo(
    () => WEBSITE_TEMPLATES.filter((t) => t.is3d).length,
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WEBSITE_TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (typeFilter === '3d' && !t.is3d) return false;
      if (typeFilter === 'classic' && t.is3d) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.style.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q)
      );
    });
  }, [category, typeFilter, query]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [category, typeFilter, query]);

  useEffect(() => {
    if (!previewTpl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewTpl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewTpl]);

  const previewHtml = useMemo(() => {
    if (!previewTpl || previewTpl.id === 'hotel-01') return '';
    return renderTemplateHtml(previewTpl);
  }, [previewTpl]);

  const visibleTemplates = filtered.slice(0, visibleCount);
  const activeVp = VIEWPORT_OPTIONS.find((v) => v.id === viewport) || VIEWPORT_OPTIONS[0];

  const handleCopyShortUrl = async (tpl) => {
    const url = `${window.location.origin}/${tpl.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(tpl.id);
      toast.success(`Copied ${url.replace(/^https?:\/\//, '')}`);
      window.setTimeout(() => setCopiedId((prev) => (prev === tpl.id ? '' : prev)), 2000);
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow={`${TOTAL_TEMPLATES_COUNT}+ Ready Templates`}
          title="Standard &amp; 3D Interactive Website Templates"
          description="Explore view-only demos across Hotels, Schools, Colleges, Portfolios, Businesses, Restaurants, Hospitals, Gyms, Coaching, Photography, Automobile &amp; Law — every template opens with a short link like /hotel-01 or /school-01."
        />

        {/* Search + 3D / Standard Switcher */}
        <div className="mb-6 flex flex-col gap-3 rounded-card border border-blue-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${TOTAL_TEMPLATES_COUNT} templates (e.g. hotel-01, college-02, 3d, school, coaching, law)...`}
              aria-label="Search templates"
              className="min-h-[44px] w-full rounded-btn border border-blue-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All (${TOTAL_TEMPLATES_COUNT})` },
              { id: '3d', label: `3D Interactive (${total3dCount})`, icon: Box },
              { id: 'classic', label: `Classic & Luxury (${TOTAL_TEMPLATES_COUNT - total3dCount})` },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = typeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-btn px-3.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'border border-blue-200 bg-blue-50/50 text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {Icon && <Icon size={14} aria-hidden="true" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filter Chips */}
        <div
          className="mb-9 flex flex-wrap items-center justify-center gap-2"
          role="group"
          aria-label="Filter templates by business category"
        >
          {TEMPLATE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-blue-200 bg-white text-slate-600 hover:border-blue-500 hover:text-blue-600'
                }`}
              >
                {cat} ({categoryCounts[cat] || 0})
              </button>
            );
          })}
        </div>

        {/* Results Status */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-900">{visibleTemplates.length}</strong> of{' '}
            <strong className="text-slate-900">{filtered.length}</strong> matching templates
          </span>
          {(category !== 'All' || typeFilter !== 'all' || query) && (
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setTypeFilter('all');
                setQuery('');
              }}
              className="font-semibold text-blue-600 hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Template Grid */}
        {visibleTemplates.length === 0 ? (
          <div className="rounded-card border border-blue-200 bg-white p-12 text-center shadow-card">
            <p className="font-heading text-lg font-bold text-slate-900">
              No templates match &ldquo;{query}&rdquo;
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Try searching for Hotel, College, School, Portfolio, Gym, Hospital, or 3D.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="card-luxury overflow-hidden flex flex-col justify-between h-full transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  {/* Cover Preview Frame */}
                  <div
                    className="relative h-48 overflow-hidden border-b border-blue-100"
                    style={{
                      background: `linear-gradient(135deg, ${tpl.styleConfig.bgCanvas}, ${tpl.styleConfig.bgElevated})`,
                    }}
                  >
                    {tpl.previewImage && (
                      <img
                        src={tpl.previewImage}
                        alt={`${tpl.title} ${tpl.category} template preview`}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-full w-full object-cover opacity-85 transition-transform duration-500 hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-900">
                            {tpl.category}
                          </span>
                          {tpl.is3d && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-sm">
                              <Box size={11} aria-hidden="true" />
                              3D
                            </span>
                          )}
                        </div>
                        <span className="rounded-full border border-amber-300/60 bg-slate-950/85 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300">
                          /{tpl.id}
                        </span>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                          {tpl.style} • {tpl.city}
                        </p>
                        <h2 className="font-heading text-lg font-bold text-white leading-tight">
                          {tpl.title}
                        </h2>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-3.5">
                    <p className="text-xs font-semibold text-blue-600">{tpl.tagline}</p>
                    <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {tpl.description}
                    </p>

                    {/* Shareable Short Link Bar */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2 text-[11px]">
                      <span className="truncate font-mono text-slate-700">
                        book.loganathanm.in/{tpl.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyShortUrl(tpl)}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-600 hover:underline"
                      >
                        {copiedId === tpl.id ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === tpl.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    {/* Palette + Fonts */}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div className="flex items-center gap-1.5" aria-label="Color palette">
                        {(tpl.palette || []).map((hex) => (
                          <span
                            key={hex}
                            title={hex}
                            className="h-3.5 w-3.5 rounded-full border border-slate-300"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="truncate">{(tpl.fonts || []).join(' + ')}</span>
                    </div>

                    <ul className="space-y-1 text-[11px] text-slate-600">
                      {(tpl.highlights || []).slice(0, 2).map((item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <CheckCircle2
                            size={13}
                            className="mt-0.5 shrink-0 text-blue-600"
                            aria-hidden="true"
                          />
                          <span className="line-clamp-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="border-t border-blue-100 bg-slate-50/70 p-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewport('desktop');
                      setPreviewTpl(tpl);
                    }}
                    className="btn-gold min-h-[40px] flex-1 gap-1.5 text-xs"
                  >
                    <Eye size={14} />
                    <span>Live Preview</span>
                  </button>

                  <Link
                    to={`/${tpl.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open book.loganathanm.in/${tpl.id}`}
                    className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-btn border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <ExternalLink size={14} />
                    <span>Open</span>
                  </Link>

                  <Link
                    to={`/book?websiteType=Website%20Development&template=${encodeURIComponent(
                      tpl.id
                    )}`}
                    className="btn-gold-outline w-full min-h-[38px] gap-1.5 text-xs"
                  >
                    <Sparkles size={13} />
                    <span>Order This Template</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Load More Pagination */}
        {visibleCount < filtered.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
              className="btn-gold-outline min-h-[46px] px-7 text-sm"
            >
              Show More Templates ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="mt-14 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-7 sm:p-10 text-center shadow-card">
          <h2 className="font-heading text-2xl font-bold text-slate-900">
            Want Any Template Customized With Your Brand?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            Tell us your template code (like <strong>hotel-01</strong>,{' '}
            <strong>college-02</strong>, or <strong>portfolio-01</strong>) and we will connect your
            domain, booking, WhatsApp, and Razorpay payments.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/book" className="btn-gold min-h-[44px] gap-2">
              <Calendar size={16} />
              <span>Book Free Consultation</span>
            </Link>
            <Link to="/packages" className="btn-gold-outline min-h-[44px]">
              Compare Packages (From ₹599)
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive Device Preview Modal */}
      {previewTpl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/90 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tpl-preview-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  /{previewTpl.id}
                </span>
                {previewTpl.is3d && (
                  <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    3D WebGL
                  </span>
                )}
                <h2 id="tpl-preview-title" className="truncate font-heading text-sm sm:text-base font-bold">
                  {previewTpl.title}
                </h2>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {previewTpl.category} • {previewTpl.style} • {previewTpl.city}
              </p>
            </div>

            <div className="hidden md:flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 p-1">
              {VIEWPORT_OPTIONS.map((vp) => {
                const Icon = vp.icon;
                const active = viewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon size={14} />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/${previewTpl.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">Open Fullscreen</span>
              </Link>
              <Link
                to={`/book?websiteType=Website%20Development&template=${encodeURIComponent(
                  previewTpl.id
                )}`}
                onClick={() => setPreviewTpl(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Sparkles size={14} />
                <span>Order Template</span>
              </Link>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                aria-label="Close live preview"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-2 sm:p-4 flex justify-center">
            <div
              className={`${activeVp.widthClass} h-full min-h-[75vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl transition-all duration-300`}
            >
              {previewTpl.id === 'hotel-01' ? (
                <iframe
                  src="/templates/hotel-01/index.html"
                  title={`${previewTpl.title} Interactive Demo`}
                  className="h-full w-full border-0 bg-slate-950"
                />
              ) : (
                <iframe
                  srcDoc={previewHtml}
                  title={`${previewTpl.title} Interactive Demo`}
                  className="h-full w-full border-0 bg-slate-950"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

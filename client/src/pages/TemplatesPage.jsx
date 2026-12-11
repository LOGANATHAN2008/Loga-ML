import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FadeUp from '../components/ui/FadeUp';
import SectionHeading from '../components/ui/SectionHeading';
import { TEMPLATE_CATEGORIES, WEBSITE_TEMPLATES } from '../data/templates';
import { usePageMeta } from '../hooks/usePageMeta';

const VIEWPORT_OPTIONS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, widthClass: 'w-full' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, widthClass: 'w-full max-w-[768px]' },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, widthClass: 'w-full max-w-[390px]' },
];

export default function TemplatesPage() {
  usePageMeta({
    title: 'Website Templates — Live Demo Showcase',
    description:
      'Browse and preview ready-to-customize business website templates including luxury hotels, portfolios, clinics, and stores by Loga ML.',
    canonicalPath: '/templates',
  });

  const [category, setCategory] = useState('All');
  const [previewTpl, setPreviewTpl] = useState(null);
  const [viewport, setViewport] = useState('desktop');

  const filtered = useMemo(() => {
    if (category === 'All') return WEBSITE_TEMPLATES;
    return WEBSITE_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  useEffect(() => {
    if (!previewTpl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewTpl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewTpl]);

  const activeVp = VIEWPORT_OPTIONS.find((v) => v.id === viewport) || VIEWPORT_OPTIONS[0];

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Demo Templates"
          title="Interactive Website Templates"
          description="Explore live, responsive website blueprints you can customize with your brand colors, content, booking, and payments."
        />

        {/* Category Filter Chips */}
        <div
          className="mb-10 flex flex-wrap items-center justify-center gap-2.5"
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
                className={`min-h-[42px] rounded-btn px-5 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white font-semibold shadow-card'
                    : 'border border-blue-200 bg-white text-slate-600 hover:border-blue-500 hover:text-blue-600'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl, idx) => (
            <FadeUp key={tpl.id} delay={idx * 0.05}>
              <article className="card-luxury overflow-hidden flex flex-col justify-between h-full">
                <div>
                  {/* Cover Preview Frame */}
                  <div className="relative h-52 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 border-b border-blue-100">
                    {tpl.previewImage && (
                      <img
                        src={tpl.previewImage}
                        alt={`${tpl.title} live website template preview`}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-full w-full object-cover opacity-85 transition-transform duration-500 hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-900">
                          {tpl.category}
                        </span>
                        <span className="rounded-full border border-amber-300/60 bg-slate-950/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          {tpl.templateId}
                        </span>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                          {tpl.style}
                        </p>
                        <h2 className="font-heading text-xl font-bold text-white leading-tight">
                          {tpl.title}
                        </h2>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-6 space-y-4">
                    <p className="text-xs font-semibold text-blue-600">{tpl.tagline}</p>
                    <p className="text-sm leading-relaxed text-slate-600">{tpl.description}</p>

                    {/* Color Palette + Fonts */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/50 px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5" aria-label="Color palette">
                        {(tpl.palette || []).map((hex) => (
                          <span
                            key={hex}
                            title={hex}
                            className="h-4 w-4 rounded-full border border-slate-300 shadow-xs"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-slate-600">
                        {(tpl.fonts || []).join(' + ')}
                      </span>
                    </div>

                    {/* Highlights */}
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {(tpl.highlights || []).slice(0, 3).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2
                            size={14}
                            className="mt-0.5 shrink-0 text-blue-600"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="border-t border-blue-100 bg-slate-50/60 p-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewport('desktop');
                      setPreviewTpl(tpl);
                    }}
                    className="btn-gold min-h-[42px] flex-1 gap-1.5 text-xs"
                  >
                    <Eye size={15} />
                    <span>Live Preview</span>
                  </button>

                  <a
                    href={tpl.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open fullscreen template demo"
                    className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-btn border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <ExternalLink size={14} />
                    <span>New Tab</span>
                  </a>

                  <Link
                    to={`/book?websiteType=Website%20Development&template=${encodeURIComponent(
                      tpl.templateId
                    )}`}
                    className="btn-gold-outline w-full min-h-[40px] gap-1.5 text-xs"
                  >
                    <Sparkles size={14} />
                    <span>Order This Template</span>
                  </Link>
                </div>
              </article>
            </FadeUp>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 rounded-card border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-7 sm:p-10 text-center shadow-card">
          <h2 className="font-heading text-2xl font-bold text-slate-900">
            Want This Customized for Your Business?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            We tailor every template with your brand logo, domain, WhatsApp integration, Razorpay
            checkout, and live project tracking dashboard.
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
          {/* Preview Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {previewTpl.templateId}
                </span>
                <h2 id="tpl-preview-title" className="truncate font-heading text-sm sm:text-base font-bold">
                  {previewTpl.title}
                </h2>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{previewTpl.style}</p>
            </div>

            {/* Viewport Switcher (Desktop / Tablet / Mobile) */}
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
              <a
                href={previewTpl.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">Open Fullscreen</span>
              </a>
              <Link
                to={`/book?websiteType=Website%20Development&template=${encodeURIComponent(
                  previewTpl.templateId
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

          {/* Embedded Template Frame */}
          <div className="flex-1 overflow-auto p-2 sm:p-4 flex justify-center">
            <div
              className={`${activeVp.widthClass} h-full min-h-[75vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl transition-all duration-300`}
            >
              <iframe
                src={previewTpl.demoUrl}
                title={`${previewTpl.title} Interactive Demo`}
                className="h-full w-full border-0 bg-slate-950"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

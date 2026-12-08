import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Hash,
  Mail,
  MessageCircle,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation } from 'react-router-dom';
import { getWhatsAppUrl, SITE } from '../../config/site';
import cookiesDoc from '../../content/legal/cookies';
import privacyDoc from '../../content/legal/privacy';
import refundDoc from '../../content/legal/refund';
import termsDoc from '../../content/legal/terms';
import { useConsent } from '../../context/ConsentContext';
import { usePageMeta } from '../../hooks/usePageMeta';

const ALL_LEGAL_DOCS = [privacyDoc, termsDoc, cookiesDoc, refundDoc];

function extractWordsFromSegment(seg) {
  if (!seg) return '';
  if (typeof seg === 'string') return seg;
  if (seg.rich) return seg.rich.map((part) => (typeof part === 'string' ? part : part.label || part.bold || '')).join(' ');
  if (seg.list) return seg.list.map(extractWordsFromSegment).join(' ');
  if (seg.table) {
    const heads = (seg.table.head || []).join(' ');
    const rows = (seg.table.rows || [])
      .map((row) => row.map(extractWordsFromSegment).join(' '))
      .join(' ');
    return `${heads} ${rows}`;
  }
  return seg.label || seg.bold || '';
}

function calculateReadMinutes(doc) {
  const wordsText = [
    doc.summary || '',
    ...(doc.quickSummary || []),
    ...(doc.sections || []).map((s) => `${s.heading} ${(s.body || []).map(extractWordsFromSegment).join(' ')}`),
  ]
    .join(' ')
    .trim();
  const count = wordsText ? wordsText.split(/\s+/).length : 200;
  return Math.max(1, Math.ceil(count / 190));
}

function RichSegments({ segments, onOpenCookieSettings }) {
  return segments.map((part, idx) => {
    if (typeof part === 'string') return <span key={idx}>{part}</span>;
    if (part.bold) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.bold}
        </strong>
      );
    }
    if (part.action === 'cookieSettings') {
      return (
        <button
          key={idx}
          type="button"
          onClick={onOpenCookieSettings}
          className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-700"
        >
          {part.label}
        </button>
      );
    }
    if (part.external) {
      return (
        <a
          key={idx}
          href={part.external}
          target={part.external.startsWith('mailto:') ? undefined : '_blank'}
          rel={part.external.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
          className="inline-flex items-center gap-0.5 font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700"
        >
          <span>{part.label}</span>
          {!part.external.startsWith('mailto:') && <ExternalLink size={12} aria-hidden="true" />}
        </a>
      );
    }
    if (part.to) {
      return (
        <Link
          key={idx}
          to={part.to}
          className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700"
        >
          {part.label}
        </Link>
      );
    }
    return null;
  });
}

function TableCellContent({ cell }) {
  if (typeof cell === 'string') return <span>{cell}</span>;
  if (cell?.external) {
    return (
      <a
        href={cell.external}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
      >
        <span>{cell.label}</span>
        <ExternalLink size={12} aria-hidden="true" />
      </a>
    );
  }
  return <span>{cell?.label || ''}</span>;
}

export default function LegalLayout({ doc }) {
  const { openSettings } = useConsent();
  const { hash } = useLocation();
  const [activeId, setActiveId] = useState(doc.sections?.[0]?.id || '');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  usePageMeta({
    title: doc.title,
    description: doc.summary,
    canonicalPath: `/${doc.slug}`,
    robots: 'index,follow',
  });

  const readMinutes = useMemo(() => calculateReadMinutes(doc), [doc]);
  const relatedDocs = useMemo(
    () => ALL_LEGAL_DOCS.filter((item) => item.slug !== doc.slug).slice(0, 3),
    [doc.slug]
  );

  // Scroll cleanly to deep-linked anchor section on mount/hash change
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveId(id);
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [hash, doc.slug]);

  // IntersectionObserver scroll-spy for TOC highlighting
  useEffect(() => {
    const ids = (doc.sections || []).map((s) => s.id);
    if (ids.length === 0) return undefined;

    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (elements.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: [0, 0.2, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [doc.sections]);

  const scrollToSection = (sectionId) => {
    setMobileTocOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${sectionId}`);
      setActiveId(sectionId);
    }
  };

  const handleCopyAnchor = async (sectionId) => {
    const url = `${window.location.origin}/${doc.slug}#${sectionId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      window.history.replaceState(null, '', `#${sectionId}`);
      toast.success('Link ready in address bar');
    }
  };

  return (
    <article className="legal-print-root bg-white pb-16">
      {/* Hero Band */}
      <header className="bg-gradient-to-b from-blue-50/80 via-white to-white pt-10 pb-8 md:pt-14 md:pb-10">
        <div className="container-luxury">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="no-print mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <Link to="/" className="hover:text-blue-600">
              Home
            </Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span>Legal</span>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="font-medium text-blue-700">{doc.title}</span>
          </nav>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700 shadow-sm">
            <ShieldCheck size={13} className="text-blue-600" aria-hidden="true" />
            <span>LEGAL</span>
          </span>

          <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl md:text-5xl">
            {doc.title}
          </h1>

          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            {doc.summary}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-full border border-blue-200 bg-white px-3.5 py-1 font-medium text-slate-700">
              Last updated: <strong className="text-slate-900">{doc.lastUpdatedLabel}</strong>
            </span>
            <span className="rounded-full border border-blue-200 bg-white px-3.5 py-1 font-medium text-slate-700">
              Version <strong className="text-slate-900">{doc.version}</strong>
            </span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 font-medium text-blue-700">
              ~{readMinutes} min read
            </span>
          </div>

          {/* Quick Summary Card */}
          {doc.quickSummary?.length > 0 && (
            <div className="mt-8 rounded-[18px] border border-blue-200 bg-blue-50/55 p-6 shadow-sm">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-blue-700 mb-3">
                In short…
              </h2>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {doc.quickSummary.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2
                      size={16}
                      className="mt-0.5 shrink-0 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Mobile Collapsible TOC */}
          <div className="no-print mt-6 lg:hidden">
            <button
              type="button"
              aria-expanded={mobileTocOpen}
              onClick={() => setMobileTocOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-btn border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm"
            >
              <span>On this page</span>
              <ChevronDown
                size={16}
                className={`text-blue-600 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {mobileTocOpen && (
              <nav
                aria-label="Mobile table of contents"
                className="mt-2 rounded-card border border-blue-200 bg-white p-3 shadow-card space-y-1"
              >
                {doc.sections.map((sec, idx) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`block w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                      activeId === sec.id
                        ? 'bg-blue-50 font-semibold text-blue-700'
                        : 'text-slate-600 hover:bg-blue-50/60 hover:text-blue-600'
                    }`}
                  >
                    {idx + 1}. {sec.heading}
                  </button>
                ))}
              </nav>
            )}
          </div>
        </div>
      </header>

      {/* Body Grid */}
      <div className="container-luxury mt-4">
        <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:items-start">
          {/* Desktop Sticky TOC */}
          <aside className="no-print hidden lg:sticky lg:top-24 lg:block">
            <div className="rounded-card border border-blue-200 bg-white p-4 shadow-card">
              <p className="mb-3 px-2 font-heading text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
                On This Page
              </p>
              <nav aria-label="Table of contents" className="space-y-1 max-h-[68vh] overflow-y-auto no-scrollbar">
                {doc.sections.map((sec, idx) => {
                  const isActive = activeId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`block w-full rounded-lg px-2.5 py-2 text-left text-xs transition-all ${
                        isActive
                          ? 'border-l-2 border-blue-600 bg-blue-50 font-semibold text-blue-700'
                          : 'text-slate-600 hover:bg-blue-50/60 hover:text-blue-600'
                      }`}
                    >
                      {idx + 1}. {sec.heading}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Legal Content */}
          <div className="min-w-0 max-w-3xl space-y-10 leading-8 text-slate-700">
            {doc.sections.map((sec, idx) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-24">
                <h2 className="group flex items-center gap-2 font-heading text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                  <span>
                    {idx + 1}. {sec.heading}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyAnchor(sec.id)}
                    aria-label={`Copy link to ${sec.heading}`}
                    className="no-print inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:bg-blue-50 hover:text-blue-600"
                  >
                    <Hash size={15} aria-hidden="true" />
                  </button>
                </h2>

                <div className="space-y-4 text-sm sm:text-base leading-8 text-slate-600">
                  {(sec.body || []).map((block, bIdx) => {
                    if (typeof block === 'string') {
                      return <p key={bIdx}>{block}</p>;
                    }
                    if (block.rich) {
                      return (
                        <p key={bIdx}>
                          <RichSegments
                            segments={block.rich}
                            onOpenCookieSettings={openSettings}
                          />
                        </p>
                      );
                    }
                    if (block.list) {
                      return (
                        <ul key={bIdx} className="space-y-2 pl-5 list-disc marker:text-blue-600">
                          {block.list.map((li, lIdx) => (
                            <li key={lIdx}>
                              {typeof li === 'string' ? (
                                li
                              ) : li.rich ? (
                                <RichSegments
                                  segments={li.rich}
                                  onOpenCookieSettings={openSettings}
                                />
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    if (block.table) {
                      return (
                        <div
                          key={bIdx}
                          className="overflow-x-auto rounded-card border border-blue-200 bg-white shadow-sm"
                        >
                          <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                            <thead>
                              <tr className="border-b border-blue-100 bg-blue-50 text-slate-900">
                                {block.table.head.map((colHead) => (
                                  <th
                                    key={colHead}
                                    scope="col"
                                    className="px-4 py-3 font-heading font-semibold"
                                  >
                                    {colHead}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-blue-100">
                              {block.table.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-blue-50/35">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`px-4 py-3 align-top ${
                                        cIdx === 0 ? 'font-medium text-slate-900' : 'text-slate-600'
                                      }`}
                                    >
                                      <TableCellContent cell={cell} />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </section>
            ))}

            {/* Bottom Print / Back to Top Bar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-gold-outline min-h-[42px] px-4 py-2 text-xs gap-2"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="btn-gold-outline min-h-[42px] px-4 py-2 text-xs gap-2"
              >
                <ArrowUp size={15} aria-hidden="true" />
                <span>Back to top</span>
              </button>
            </div>

            {/* Related Policies */}
            <div className="no-print pt-6">
              <h2 className="font-heading text-lg font-bold text-slate-900 mb-4">
                Related Policies
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {relatedDocs.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/${rel.slug}`}
                    className="card-luxury p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="font-heading text-sm font-bold text-slate-900">{rel.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-3">
                        {rel.summary}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                      <span>Read policy</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Questions Card */}
            <div className="no-print rounded-card border border-blue-200 bg-blue-50/50 p-6 sm:p-7">
              <h2 className="font-heading text-lg font-bold text-slate-900">
                Questions about this policy?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Contact {SITE.owner} directly for clarifications, consent updates, or data requests.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={`mailto:${SITE.email}?subject=${encodeURIComponent(`Question: ${doc.title} (${SITE.brand})`)}`}
                  className="btn-gold min-h-[44px] px-4 py-2 text-xs gap-2"
                >
                  <Mail size={15} aria-hidden="true" />
                  <span>{SITE.email}</span>
                </a>
                <a
                  href={getWhatsAppUrl(`Hi ${SITE.owner}, I have a question about ${SITE.brand}'s ${doc.title}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-btn border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
                <Link to="/contact" className="btn-gold-outline min-h-[44px] px-4 py-2 text-xs">
                  Contact Form
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

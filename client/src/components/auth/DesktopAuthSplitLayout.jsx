import { Calendar, CheckCircle2, FileText, Globe } from 'lucide-react';
import { useEffect, useState } from 'react';
import BrandLogo, { BrandMark } from '../ui/BrandLogo';
import { GoogleLogoIcon } from './MobileAuthIllustration';

const SLIDES = [
  {
    title: 'Connect every step of your launch.',
    subtitle: 'Everything you need in an easily customizable client dashboard.',
  },
  {
    title: 'Book calls & track 5 stages live.',
    subtitle: 'Schedule Google Meet consultations and inspect progress anytime.',
  },
  {
    title: 'Transparent packages & PDF receipts.',
    subtitle: 'Razorpay verified billing with instant downloadable invoices.',
  },
];

export default function DesktopAuthSplitLayout({ children }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[activeSlide];

  return (
    <section className="hidden md:flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#E8EEF6] px-6 py-10 lg:py-12">
      <div className="grid w-full max-w-[960px] overflow-hidden rounded-[20px] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.12)] md:grid-cols-2">
        {/* Left White Panel — Auth Form */}
        <div className="flex flex-col justify-center bg-white px-9 py-10 lg:px-14 lg:py-12">
          <div className="mb-6">
            <BrandLogo size="sm" subtitle="" />
          </div>
          {children}
        </div>

        {/* Right Royal Blue Showcase Panel */}
        <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0F56EB] via-[#0B4AD4] to-[#0636A8] px-8 py-12 text-white">
          {/* Concentric Circular Backdrop */}
          <div
            className="pointer-events-none relative flex h-[320px] w-[320px] items-center justify-center rounded-full bg-white/[0.06]"
            aria-hidden="true"
          >
            <div className="flex h-[240px] w-[240px] items-center justify-center rounded-full bg-white/[0.08]" />

            {/* Soft Connector Branches */}
            <svg
              viewBox="0 0 320 240"
              fill="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                d="M78 60 H106 Q116 60 116 70 V110 Q116 120 126 120 H156"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M66 120 H156"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M78 180 H106 Q116 180 116 170 V130 Q116 120 126 120 H156"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="12"
                strokeLinecap="round"
              />
            </svg>

            {/* Left Column: 3 Circular White Nodes */}
            <div className="absolute left-7 top-1/2 flex -translate-y-1/2 flex-col gap-6">
              <div className="ml-2 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_8px_20px_rgba(3,20,70,0.25)]">
                <Calendar size={20} className="text-[#0B57D0]" />
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_8px_20px_rgba(3,20,70,0.25)]">
                <BrandMark className="h-7 w-7" />
              </div>
              <div className="ml-2 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-[0_8px_20px_rgba(3,20,70,0.25)]">
                <GoogleLogoIcon size={21} />
              </div>
            </div>

            {/* Right Dashboard Preview Window */}
            <div className="absolute right-4 top-1/2 w-[198px] -translate-y-1/2 rounded-xl bg-white p-3 text-slate-900 shadow-[0_20px_42px_rgba(3,20,70,0.32)]">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-8 rounded-full bg-slate-200" />
                  <span className="h-2 w-5 rounded-full bg-blue-100" />
                </div>
              </div>

              <div className="space-y-2">
                {[
                  {
                    icon: Globe,
                    bg: 'bg-blue-50 text-blue-600',
                    w1: 'w-20 bg-slate-700',
                    w2: 'w-14 bg-blue-500',
                  },
                  {
                    icon: CheckCircle2,
                    bg: 'bg-emerald-50 text-emerald-600',
                    w1: 'w-24 bg-slate-700',
                    w2: 'w-16 bg-emerald-500',
                  },
                  {
                    icon: FileText,
                    bg: 'bg-sky-50 text-sky-600',
                    w1: 'w-16 bg-slate-700',
                    w2: 'w-20 bg-blue-400',
                  },
                ].map((row, idx) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${row.bg}`}
                      >
                        <Icon size={14} />
                      </span>
                      <div className="flex-1 space-y-1.5">
                        <div className={`h-2 rounded-full ${row.w1}`} />
                        <div className={`h-1.5 rounded-full ${row.w2}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Caption + Interactive Carousel Dots */}
          <div className="mt-7 max-w-[300px] text-center">
            <h2 className="font-heading text-lg font-bold tracking-tight text-white">
              {current.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-blue-100">{current.subtitle}</p>
          </div>

          <div className="mt-5 flex items-center gap-2" role="tablist" aria-label="Feature highlights">
            {SLIDES.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={idx === activeSlide}
                aria-label={`Slide ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === activeSlide ? 'w-5 bg-white' : 'w-2 bg-white/40 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

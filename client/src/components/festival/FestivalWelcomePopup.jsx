import { Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useActiveFestival, useSettings } from '../../context/SettingsContext';
import { BrandMark } from '../ui/BrandLogo';

const POPUP_SEEN_PREFIX = 'lml_festival_popup_seen_v1';

export default function FestivalWelcomePopup() {
  const activeFestival = useActiveFestival();
  const festivalSettings = useSettings('festivals');
  const site = useSettings('site');
  const { search } = useLocation();
  const [open, setOpen] = useState(false);

  const isPreview = Boolean(new URLSearchParams(search || '').get('previewFestival'));

  useEffect(() => {
    if (!activeFestival || festivalSettings?.showWelcomePopup === false) {
      setOpen(false);
      return;
    }

    const storageKey = `${POPUP_SEEN_PREFIX}:${activeFestival.id}`;
    try {
      const seen = localStorage.getItem(storageKey);
      if (seen && !isPreview) {
        setOpen(false);
        return;
      }
    } catch {
      // ignore storage failure
    }

    const timer = window.setTimeout(() => setOpen(true), 450);
    return () => window.clearTimeout(timer);
  }, [activeFestival, festivalSettings?.showWelcomePopup, isPreview]);

  const handleClose = () => {
    if (activeFestival && !isPreview) {
      try {
        localStorage.setItem(`${POPUP_SEEN_PREFIX}:${activeFestival.id}`, String(Date.now()));
      } catch {
        // ignore
      }
    }
    setOpen(false);
  };

  if (!open || !activeFestival) return null;

  const accentColor = activeFestival.colors?.primary || '#2563EB';
  const bannerGradient =
    activeFestival.gradients?.accent ||
    'linear-gradient(135deg, #2563EB, #1D4ED8)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeFestival.name} Welcome Greeting`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/25 bg-white text-slate-900 shadow-2xl">
        {/* Decorative Header */}
        <div
          className="relative flex flex-col items-center justify-center px-6 pt-8 pb-6 text-center text-white"
          style={{ background: bannerGradient }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close festive greeting"
            className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40"
          >
            <X size={16} />
          </button>

          {activeFestival.popupImageUrl ? (
            <img
              src={activeFestival.popupImageUrl}
              alt={activeFestival.name}
              className="mb-3 h-24 w-24 rounded-2xl object-cover ring-4 ring-white/30 shadow-lg"
            />
          ) : (
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-4xl ring-2 ring-white/30 shadow-md">
              {activeFestival.emoji || '🎉'}
            </div>
          )}

          <p className="inline-flex items-center gap-1 rounded-full bg-black/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Sparkles size={11} /> {activeFestival.badgeLabel || activeFestival.name}
          </p>
          <h2 className="mt-3 font-heading text-xl font-extrabold tracking-tight text-white">
            {activeFestival.popupTitle || activeFestival.greetingTitle}
          </h2>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6 text-center bg-white text-slate-800">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {activeFestival.popupMessage || activeFestival.greetingSubtitle}
          </p>

          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
            <BrandMark className="h-5 w-5" />
            <span>
              {site?.brand || 'Loga ML'} • {site?.owner || 'Loganathan M'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            style={{ background: activeFestival.gradients?.button || accentColor }}
            className="w-full rounded-xl px-5 py-3 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.01]"
          >
            Continue to Website
          </button>
        </div>
      </div>
    </div>
  );
}

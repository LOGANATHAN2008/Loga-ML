import { Bell, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useEffect } from 'react';
import { SITE } from '../../config/site';
import { useSettings } from '../../context/SettingsContext';
import { usePwaInstall } from '../../hooks/usePwaInstall';

export default function InstallPrompt() {
  const site = useSettings('site');
  const brand = site?.brand || SITE.brand;
  const {
    isInstalled,
    isIos,
    showInstallBanner,
    iosGuideOpen,
    setIosGuideOpen,
    triggerInstall,
    snoozeInstall,
  } = usePwaInstall();

  useEffect(() => {
    if (!iosGuideOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIosGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [iosGuideOpen, setIosGuideOpen]);

  if (isInstalled && !iosGuideOpen) return null;

  return (
    <>
      {showInstallBanner && (
        <aside
          aria-label={`Install ${brand} app`}
          className="no-print fixed bottom-20 left-3 right-3 z-40 sm:left-6 sm:right-auto sm:bottom-6 sm:w-[385px] rounded-[18px] border border-amber-300/80 bg-white/95 p-4 shadow-[0_18px_45px_rgba(11,18,32,0.18)] ring-1 ring-blue-200/70 backdrop-blur-md"
        >
          <div className="flex items-start gap-3.5">
            <img
              src="/icons/icon-192.png"
              alt={`${brand} app icon`}
              className="h-12 w-12 shrink-0 rounded-xl border border-blue-200 bg-[#0B1220] object-cover shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-slate-900">
                  Install {brand}
                </h2>
                <button
                  type="button"
                  onClick={snoozeInstall}
                  aria-label="Snooze install prompt for 14 days"
                  className="-mr-1 -mt-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Get booking updates and project tracking on your home screen.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="btn-gold min-h-[36px] px-4 py-1.5 text-xs gap-1.5"
                >
                  {isIos ? <Smartphone size={14} /> : <Download size={14} />}
                  <span>{isIos ? 'Install on iPhone' : 'Install'}</span>
                </button>
                <button
                  type="button"
                  onClick={snoozeInstall}
                  className="min-h-[36px] rounded-btn border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Not now
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/apple-touch-icon-180.png"
                  alt={`${brand} iOS icon`}
                  className="h-12 w-12 rounded-xl border border-blue-200 bg-[#0B1220]"
                />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    iPhone &amp; iPad Setup
                  </p>
                  <h2 id="ios-install-title" className="font-heading text-lg font-bold text-slate-900">
                    Install {brand} on iOS
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close iOS install instructions"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-slate-700">
              <li className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
                  1
                </span>
                <div>
                  <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>Tap the Share button in Safari</span>
                    <Share size={14} className="text-blue-600" />
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Look for the square icon with an upward arrow in your bottom browser bar.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
                  2
                </span>
                <div>
                  <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>Scroll &amp; choose &ldquo;Add to Home Screen&rdquo;</span>
                    <PlusSquare size={14} className="text-blue-600" />
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Swipe up the Share sheet menu and tap <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
                  3
                </span>
                <div>
                  <p className="font-semibold text-slate-900">
                    Tap &ldquo;Add&rdquo; in the top-right corner
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Launch <strong>{brand}</strong> straight from your iPhone home screen like a native app.
                  </p>
                </div>
              </li>
            </ol>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <Bell size={16} className="mt-0.5 shrink-0 text-amber-600" />
              <p>
                <strong>Note for iPhone users:</strong> Push notifications on iPhone work only after
                adding {brand} to your Home Screen (iOS 16.4+).
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="btn-gold w-full min-h-[42px] text-xs"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

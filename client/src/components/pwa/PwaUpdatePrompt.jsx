import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation } from 'react-router-dom';

const UPDATE_TOAST_ID = 'lml-pwa-update-toast';

export default function PwaUpdatePrompt() {
  const { pathname } = useLocation();
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateSwRef = useRef(null);

  const isDeferredRoute =
    pathname.startsWith('/checkout') ||
    (pathname.startsWith('/book') && !pathname.startsWith('/book/success'));

  useEffect(() => {
    if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return undefined;
    }

    let cancelled = false;
    let checkIntervalId = null;

    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const updateSW = registerSW({
          immediate: true,
          onNeedRefresh() {
            setNeedRefresh(true);
          },
          onRegisteredSW(_swUrl, registration) {
            if (!registration) return;
            if (registration.waiting) {
              setNeedRefresh(true);
            }
            registration.update().catch(() => {});
            checkIntervalId = window.setInterval(() => {
              if (document.visibilityState === 'visible') {
                registration.update().catch(() => {});
              }
            }, 30 * 60 * 1000);
          },
          onRegisterError(err) {
            console.warn('[PWA] Service worker registration error:', err);
          },
        });
        updateSwRef.current = updateSW;
      })
      .catch(() => {
        // virtual:pwa-register unavailable
      });

    return () => {
      cancelled = true;
      if (checkIntervalId) window.clearInterval(checkIntervalId);
    };
  }, []);

  useEffect(() => {
    if (!needRefresh) return;

    if (isDeferredRoute) {
      toast.dismiss(UPDATE_TOAST_ID);
      return;
    }

    toast.custom(
      (t) => (
        <div
          className={`flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-[0_16px_40px_rgba(15,23,42,0.16)] ${
            t.visible ? 'animate-enter' : 'animate-leave'
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <RefreshCw size={16} />
          </span>
          <div className="text-xs leading-snug text-slate-700">
            <p className="font-semibold text-slate-900">New version available</p>
            <p className="text-[11px] text-slate-500">Refresh to load the latest update.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              toast.dismiss(t.id);
              setNeedRefresh(false);
              updateSwRef.current?.(true);
            }}
            className="ml-1 shrink-0 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      ),
      {
        id: UPDATE_TOAST_ID,
        duration: Infinity,
        position: 'bottom-center',
      }
    );
  }, [needRefresh, isDeferredRoute]);

  return null;
}

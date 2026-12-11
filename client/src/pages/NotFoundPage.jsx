import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

const SW_HEAL_KEY = 'lml_sw_404_heal';

export default function NotFoundPage() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !import.meta.env.PROD ||
      !('serviceWorker' in navigator) ||
      !navigator.onLine
    ) {
      return;
    }

    let cancelled = false;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (cancelled || !reg) return;
        const attemptHealReload = (sw) => {
          try {
            const lastPath = sessionStorage.getItem(SW_HEAL_KEY);
            if (lastPath === pathname) return;
            sessionStorage.setItem(SW_HEAL_KEY, pathname);
          } catch {
            return;
          }
          if (sw) {
            let reloaded = false;
            const doReload = () => {
              if (reloaded) return;
              reloaded = true;
              window.location.reload();
            };
            navigator.serviceWorker.addEventListener('controllerchange', doReload, { once: true });
            sw.postMessage({ type: 'SKIP_WAITING' });
            window.setTimeout(doReload, 1200);
          }
        };

        if (reg.waiting) {
          attemptHealReload(reg.waiting);
          return;
        }
        if (reg.installing) {
          reg.installing.addEventListener('statechange', () => {
            if (!cancelled && reg.waiting) attemptHealReload(reg.waiting);
          });
        }
        reg.update().then(() => {
          if (cancelled) return;
          if (reg.waiting) {
            attemptHealReload(reg.waiting);
          } else if (reg.installing) {
            reg.installing.addEventListener('statechange', () => {
              if (!cancelled && reg.waiting) attemptHealReload(reg.waiting);
            });
          }
        }).catch(() => {});
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  usePageMeta({
    title: 'Page Not Found',
    description: 'The requested page could not be found.',
    canonicalPath: pathname || '/404',
    robots: 'noindex,nofollow',
  });
  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-2xl">
        <div className="rounded-card border border-blue-200 bg-white p-10 text-center shadow-card">
          <p className="font-heading text-6xl font-bold text-blue-600">404</p>
          <h1 className="mt-4 font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            The page you’re looking for doesn’t exist or may have been moved.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn-gold min-h-[44px] gap-2">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
            <Link to="/services" className="btn-gold-outline min-h-[44px]">
              Browse Services
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

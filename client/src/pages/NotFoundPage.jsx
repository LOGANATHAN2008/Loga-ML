import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFoundPage() {
  const { pathname } = useLocation();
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

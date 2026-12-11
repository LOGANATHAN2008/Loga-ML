import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import { findTemplateBySlug, TOTAL_TEMPLATES_COUNT } from '../data/templatesCatalog';
import { usePageMeta } from '../hooks/usePageMeta';
import { renderTemplateHtml } from '../templates/renderTemplateHtml';
import NotFoundPage from './NotFoundPage';

export default function TemplateViewerPage() {
  const { templateSlug } = useParams();
  const tpl = useMemo(() => findTemplateBySlug(templateSlug), [templateSlug]);

  usePageMeta({
    title: tpl ? `${tpl.title} (${tpl.id})` : 'Page Not Found',
    description: tpl ? tpl.description : 'The requested page could not be found.',
    canonicalPath: tpl ? `/${tpl.id}` : `/${templateSlug || ''}`,
    robots: tpl ? 'index,follow' : 'noindex,nofollow',
  });

  const htmlDoc = useMemo(() => {
    if (!tpl || tpl.id === 'hotel-01') return '';
    return renderTemplateHtml(tpl);
  }, [tpl]);

  if (!tpl) {
    return (
      <PublicLayout>
        <NotFoundPage />
      </PublicLayout>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {tpl.id === 'hotel-01' ? (
        <iframe
          src="/templates/hotel-01/index.html"
          title={`${tpl.title} (${tpl.id})`}
          className="h-full w-full border-0"
        />
      ) : (
        <iframe
          srcDoc={htmlDoc}
          title={`${tpl.title} (${tpl.id})`}
          className="h-full w-full border-0"
        />
      )}

      <Link
        to="/templates"
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>All {TOTAL_TEMPLATES_COUNT} Templates</span>
      </Link>
    </div>
  );
}

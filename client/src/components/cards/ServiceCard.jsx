import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ServiceIcon from '../ui/ServiceIcon';

export default function ServiceCard({ service, index }) {
  const numberPrefix =
    service.number || String(service.sortOrder ?? service.sort_order ?? index + 1).padStart(2, '0');
  const isPopular = Boolean(service.isPopular ?? service.is_popular);
  const slug = service.slug || service.id;

  return (
    <article className="card-luxury p-6 flex flex-col justify-between gap-4">
      <div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-heading text-sm font-semibold tracking-wider text-blue-600">
              {numberPrefix}.
            </span>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
              <ServiceIcon name={service.icon} size={28} strokeWidth={1.75} />
            </div>
          </div>

          {isPopular && <span className="badge-popular">Popular</span>}
        </div>

        <h3 className="font-heading text-xl font-semibold text-slate-900 mb-2">{service.title}</h3>
        <p className="text-sm leading-relaxed text-slate-600">{service.description}</p>
      </div>

      {slug && (
        <div className="pt-2">
          <Link
            to={`/services/${slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700"
          >
            <span>Explore service</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}
    </article>
  );
}

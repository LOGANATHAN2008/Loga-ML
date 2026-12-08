import { Check, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { formatINR } from '../../utils/format';
import { getEffectivePackagePrice } from '../../utils/offers';

export default function PackageCard({ pkg }) {
  const offers = useSettings('offers');
  const slug = pkg.slug || pkg.id;
  const pricing = getEffectivePackagePrice(pkg, offers);
  const deliveryDays = pkg.deliveryDays ?? pkg.delivery_days;
  const isFeatured = Boolean(pkg.isFeatured ?? pkg.is_featured);
  const badgeLabel = pkg.badge || (isFeatured ? 'Most Popular' : '');
  const fullTitle = pkg.subtitle ? `${pkg.name} – ${pkg.subtitle}` : pkg.name;

  return (
    <article
      className={`card-luxury p-7 flex flex-col justify-between h-full ${
        isFeatured
          ? 'border-blue-500 ring-1 ring-blue-500/25 bg-gradient-to-b from-blue-50/75 to-white'
          : ''
      }`}
    >
      <div>
        {(badgeLabel || pricing.offerBadge) && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {badgeLabel && <span className="badge-popular">{badgeLabel}</span>}
            {pricing.offerBadge && (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {pricing.offerBadge}
              </span>
            )}
          </div>
        )}

        <h3 className="font-heading text-lg font-bold text-slate-900 mb-3 leading-snug">
          {fullTitle}
        </h3>

        <div className="mb-4 flex flex-wrap items-baseline gap-2">
          <span className="font-heading text-3xl font-bold text-blue-700">
            {formatINR(pricing.effectivePaise)}
          </span>
          {pricing.strikePaise > pricing.effectivePaise && (
            <span className="text-sm text-slate-400 line-through">
              {formatINR(pricing.strikePaise)}
            </span>
          )}
          <span className="text-xs text-slate-500">one-time</span>
        </div>

        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-slate-600">
          <Clock size={14} className="text-blue-600" aria-hidden="true" />
          <span>{deliveryDays} days delivery</span>
        </div>

        <ul className="space-y-2.5 mb-5">
          {(pkg.features || []).map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-600">
              <Check size={16} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        {pkg.footnote && (
          <p className="mb-5 text-[11px] font-medium text-slate-500">{pkg.footnote}</p>
        )}
      </div>

      <div className="flex flex-col gap-2.5 pt-2">
        <Link to={`/checkout/${slug}`} className="btn-gold w-full text-center min-h-[44px]">
          Buy Now
        </Link>
        <Link to={`/packages/${slug}`} className="btn-gold-outline w-full text-center min-h-[42px] text-xs">
          View Features
        </Link>
      </div>
    </article>
  );
}

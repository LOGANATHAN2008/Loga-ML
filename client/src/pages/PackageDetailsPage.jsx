import { ArrowLeft, Calendar, Check, Clock, Download, FileText, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PackageCardSkeleton } from '../components/ui/Skeleton';
import { ADDITIONAL_SERVICES, PROCESS_STEPS } from '../data/siteContent';
import { SITE } from '../config/site';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  downloadSampleInvoicePdf,
  fetchPackageBySlug,
  getInitialPackageBySlug,
  getSampleInvoicePdfUrl,
} from '../services/api';
import { formatINR } from '../utils/format';

export default function PackageDetailsPage() {
  const { slug } = useParams();
  const [pkg, setPkg] = useState(() => getInitialPackageBySlug(slug));
  const [loading, setLoading] = useState(() => !getInitialPackageBySlug(slug));
  const [notFound, setNotFound] = useState(false);

  usePageMeta({
    title: pkg ? `${pkg.name} Website Package` : 'Package Details',
    description:
      pkg?.invoiceDesc ||
      `Explore ${SITE.brand} fixed-price INR website package features and delivery timeline.`,
    canonicalPath: `/packages/${slug}`,
    robots: notFound ? 'noindex,nofollow' : 'index,follow',
  });

  useEffect(() => {
    let active = true;
    const initial = getInitialPackageBySlug(slug);
    setPkg(initial);
    setLoading(!initial);
    setNotFound(false);

    fetchPackageBySlug(slug)
      .then((res) => {
        if (active && res?.data) setPkg(res.data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404 && !initial) {
          setNotFound(true);
        } else if (!initial) {
          toast.error(err.message || 'Unable to load package details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="section-luxury">
        <div className="container-luxury max-w-4xl">
          <PackageCardSkeleton />
        </div>
      </section>
    );
  }

  if (notFound || !pkg) {
    return (
      <section className="section-luxury">
        <div className="container-luxury max-w-2xl">
          <EmptyState
            title="Package Not Found"
            description="The website package you requested is unavailable or has moved."
            action={
              <Link to="/packages" className="btn-gold min-h-[44px]">
                Back to Packages
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const pricePaise = pkg.pricePaise ?? pkg.price_paise;
  const deliveryDays = pkg.deliveryDays ?? pkg.delivery_days;
  const isFeatured = Boolean(pkg.isFeatured ?? pkg.is_featured);
  const badgeLabel = pkg.badge || (isFeatured ? 'Most Popular' : '');
  const fullTitle = pkg.subtitle ? `${pkg.name} – ${pkg.subtitle}` : `${pkg.name} Package`;
  const pkgSlug = pkg.slug || pkg.id;

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-5xl">
        <Link
          to="/packages"
          className="mb-8 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to all packages</span>
        </Link>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-8">
            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h1 className="font-heading text-3xl font-bold text-slate-900 sm:text-4xl">
                  {fullTitle}
                </h1>
                {badgeLabel && <span className="badge-popular">{badgeLabel}</span>}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mb-6">
                <span className="inline-flex items-center gap-2">
                  <Clock size={16} className="text-blue-600" aria-hidden="true" />
                  <span>{deliveryDays} days delivery</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={16} className="text-blue-600" aria-hidden="true" />
                  <span>Razorpay verified + PDF invoice</span>
                </span>
                {pkg.footnote && (
                  <span className="text-xs font-medium text-blue-700">{pkg.footnote}</span>
                )}
              </div>

              <h2 className="font-heading text-lg font-semibold text-slate-900 mb-4">
                What’s Included
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {(pkg.features || []).map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm text-slate-800"
                  >
                    <Check size={16} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <h2 className="font-heading text-lg font-semibold text-slate-900 mb-4">
                Your 5-Stage Delivery Roadmap
              </h2>
              <ol className="space-y-4">
                {PROCESS_STEPS.map((item) => (
                  <li key={item.key} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 font-heading text-xs font-bold text-blue-700">
                      {item.step}
                    </span>
                    <div>
                      <p className="font-heading text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <h2 className="font-heading text-lg font-semibold text-slate-900 mb-4">
                Optional Additional Services
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {ADDITIONAL_SERVICES.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-slate-800">{addon.name}</span>
                    <span className="font-heading font-bold text-blue-700">{addon.priceLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-1">
            <div className="sticky top-24 rounded-card border border-blue-200 bg-white p-7 shadow-gold-glow">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Package Investment
              </p>
              <p className="mt-2 font-heading text-4xl font-bold text-blue-700">
                {formatINR(pricePaise)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Estimated completion: {deliveryDays} days from requirements approval
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <Link to={`/checkout/${pkgSlug}`} className="btn-gold min-h-[48px] w-full text-center">
                  Buy Now
                </Link>
                <Link to="/book" className="btn-gold-outline min-h-[48px] w-full gap-2">
                  <Calendar size={16} aria-hidden="true" />
                  <span>Book Free Consultation</span>
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-blue-100 pt-4 text-xs">
                <a
                  href={getSampleInvoicePdfUrl({ packageSlug: pkgSlug })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:underline"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>Preview Sample PDF</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    downloadSampleInvoicePdf({ packageSlug: pkgSlug }).catch((err) =>
                      toast.error(err.message || 'Unable to download sample PDF.')
                    )
                  }
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                >
                  <Download size={13} aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

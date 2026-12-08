import { ArrowLeft, Calendar, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import ServiceIcon from '../components/ui/ServiceIcon';
import { EmptyState, PackageCardSkeleton } from '../components/ui/Skeleton';
import { SITE } from '../config/site';
import { PROCESS_STEPS } from '../data/siteContent';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchServiceBySlug, getInitialServiceBySlug } from '../services/api';

const DELIVERABLES_BY_DEFAULT = [
  'Responsive layout tested across 360px mobile to 1440px+ desktop screens',
  'Clean React & semantic HTML/CSS structure built for Core Web Vitals',
  'Live 5-stage client portal milestone tracking & file delivery',
  'Direct consultation and transparent INR fixed-package pricing',
];

export default function ServiceDetailsPage() {
  const { slug } = useParams();
  const [service, setService] = useState(() => getInitialServiceBySlug(slug));
  const [loading, setLoading] = useState(() => !getInitialServiceBySlug(slug));
  const [notFound, setNotFound] = useState(false);

  usePageMeta({
    title: service ? service.title : 'Service Details',
    description:
      service?.description ||
      `Explore ${SITE.brand} website engineering and automation services.`,
    canonicalPath: `/services/${slug}`,
    robots: notFound ? 'noindex,nofollow' : 'index,follow',
  });

  useEffect(() => {
    let active = true;
    const initial = getInitialServiceBySlug(slug);
    setService(initial);
    setLoading(!initial);
    setNotFound(false);

    fetchServiceBySlug(slug)
      .then((res) => {
        if (active && res?.data) setService(res.data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404 && !initial) {
          setNotFound(true);
        } else if (!initial) {
          toast.error(err.message || 'Unable to load service details.');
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

  if (notFound || !service) {
    return (
      <section className="section-luxury">
        <div className="container-luxury max-w-2xl">
          <EmptyState
            title="Service Not Found"
            description="The requested service is unavailable or has moved."
            action={
              <Link to="/services" className="btn-gold min-h-[44px]">
                Back to All Services
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-blue-600">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/services" className="hover:text-blue-600">
            Services
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900">{service.title}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50">
                    <ServiceIcon name={service.icon} size={30} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
                      Service {service.number || '01'}
                    </p>
                    <h1 className="font-heading text-2xl font-bold text-slate-900 sm:text-3xl">
                      {service.title}
                    </h1>
                  </div>
                </div>
                {service.isPopular && <span className="badge-popular">Popular</span>}
              </div>

              <p className="text-base leading-relaxed text-slate-600 mb-6">{service.description}</p>

              <h2 className="font-heading text-lg font-semibold text-slate-900 mb-3">
                What You Get With {SITE.brand}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {DELIVERABLES_BY_DEFAULT.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm text-slate-800"
                  >
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <h2 className="font-heading text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Layers size={18} className="text-blue-600" aria-hidden="true" />
                <span>How We Deliver</span>
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {PROCESS_STEPS.slice(0, 4).map((step) => (
                  <div
                    key={step.key}
                    className="rounded-xl border border-blue-100 bg-slate-50/70 p-4"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Step {step.step}
                    </p>
                    <h3 className="mt-1 font-heading text-sm font-bold text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="rounded-card border border-blue-200 bg-white p-7 shadow-gold-glow h-fit space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Get Started
              </p>
              <h2 className="mt-1 font-heading text-xl font-bold text-slate-900">
                Ready for {service.title}?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Book a free 30-minute Google Meet consultation or choose one of our fixed-price
                website packages starting at ₹599.
              </p>
            </div>

            <div className="space-y-2.5">
              <Link to="/book" className="btn-gold min-h-[46px] w-full gap-2">
                <Calendar size={16} aria-hidden="true" />
                <span>Book Free Consultation</span>
              </Link>
              <Link to="/packages" className="btn-gold-outline min-h-[44px] w-full">
                Explore Packages
              </Link>
              <Link
                to="/services"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All 10 Services</span>
              </Link>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-600">
              <ShieldCheck size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
              <span>Razorpay verified checkout · INR invoicing · Live project tracking</span>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

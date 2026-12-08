import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ServiceCard from '../components/cards/ServiceCard';
import AdditionalServicesSection from '../components/ui/AdditionalServicesSection';
import FadeUp from '../components/ui/FadeUp';
import SectionHeading from '../components/ui/SectionHeading';
import { EmptyState } from '../components/ui/Skeleton';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchServices, getInitialServices } from '../services/api';

export default function ServicesPage() {
  usePageMeta({
    title: 'All Services',
    description:
      'Explore all 10 custom website design, UI/UX, booking, e-commerce, SEO, hosting, and API automation services by Loga ML.',
    canonicalPath: '/services',
  });
  const [services, setServices] = useState(() => getInitialServices(50));
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchServices({ limit: 50 })
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setServices(res.data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return services;
    return services.filter(
      (srv) =>
        srv.title.toLowerCase().includes(term) ||
        srv.description.toLowerCase().includes(term)
    );
  }, [services, query]);

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Our Services"
          title="10 End-to-End Web Craft Capabilities"
          description="From responsive business websites and Figma UI/UX systems to booking engines, e-commerce, SEO, and automation."
        />

        {/* Client-side Search Box */}
        <div className="mx-auto mb-10 max-w-xl">
          <label htmlFor="service-search" className="sr-only">
            Search services
          </label>
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="service-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services (e.g., e-commerce, SEO, booking, API)..."
              className="min-h-[48px] w-full rounded-btn border border-blue-200 bg-white pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-blue-600 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-blue-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search size={24} className="text-blue-600" aria-hidden="true" />}
            title="No matching services found"
            description={`No service matched "${query}". Try searching for websites, design, SEO, or automation.`}
            action={
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn-gold-outline min-h-[44px]"
              >
                Reset search
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((service, idx) => (
              <FadeUp key={service.id} delay={idx * 0.03}>
                <ServiceCard service={service} index={idx} />
              </FadeUp>
            ))}
          </div>
        )}

        <AdditionalServicesSection
          description="Transparent add-on pricing for extra pages, domain/hosting setup, logo design, and ongoing maintenance."
          className="mt-16"
        />

        <div className="mt-14 text-center">
          <p className="text-sm text-slate-600 mb-4">
            Not sure which service combination fits your business?
          </p>
          <Link to="/book" className="btn-gold min-h-[48px]">
            Book a Free Consultation
          </Link>
        </div>
      </div>
    </section>
  );
}

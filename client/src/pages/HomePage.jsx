import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArrowRight, Calendar, CheckCircle2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PackageCard from '../components/cards/PackageCard';
import ServiceCard from '../components/cards/ServiceCard';
import FadeUp from '../components/ui/FadeUp';
import FaqAccordion from '../components/ui/FaqAccordion';
import ProjectModal from '../components/ui/ProjectModal';
import SectionHeading from '../components/ui/SectionHeading';
import ServiceIcon from '../components/ui/ServiceIcon';
import TestimonialsCarousel from '../components/ui/TestimonialsCarousel';
import { db } from '../config/firebase';
import { SITE } from '../config/site';
import { useActiveFestival, useSettings } from '../context/SettingsContext';
import { PORTFOLIO_PROJECTS } from '../data/portfolio';
import { PROCESS_STEPS, WHY_CHOOSE_ME } from '../data/siteContent';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  fetchFaqs,
  fetchPackages,
  fetchReviews,
  fetchServices,
  getInitialFaqs,
  getInitialPackages,
  getInitialReviews,
  getInitialServices,
  subscribeCatalogChanges,
} from '../services/api';

export default function HomePage() {
  usePageMeta({
    title: `${SITE.brand} — Premium Websites by ${SITE.owner}`,
    description:
      'Custom responsive websites, free consultations, transparent INR pricing, and live project tracking by Loga ML.',
    canonicalPath: '/',
    rawTitle: true,
  });
  const [services, setServices] = useState(() => getInitialServices(6));
  const [packages, setPackages] = useState(() => getInitialPackages(4));
  const [faqs, setFaqs] = useState(() => getInitialFaqs(4));
  const [reviewsState, setReviewsState] = useState(() => {
    const init = getInitialReviews();
    return { reviews: init.items, loading: !init.hasCached };
  });
  const [selectedProject, setSelectedProject] = useState(null);
  const activeFestival = useActiveFestival();
  const siteSettings = useSettings('site');
  const showcaseVideoUrl = siteSettings?.showcaseVideoUrl || '/videos/loga-ml-showcase.mp4';

  useEffect(() => {
    let active = true;

    fetchServices({ limit: 6 })
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setServices(res.data);
        }
      })
      .catch(() => {});

    fetchPackages({ limit: 4 })
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setPackages(res.data);
        }
      })
      .catch(() => {});

    fetchFaqs({ limit: 4 })
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setFaqs(res.data);
        }
      })
      .catch(() => {});

    fetchReviews({ limit: 6 })
      .then((res) => {
        if (active) {
          setReviewsState({
            reviews: Array.isArray(res?.data) ? res.data : [],
            loading: false,
          });
        }
      })
      .catch(() => {
        if (active) {
          setReviewsState((prev) => ({ ...prev, loading: false }));
        }
      });

    const unsubPkgs = onSnapshot(
      query(collection(db, 'packages'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!active || snap.empty) return;
        const live = snap.docs
          .map((d) => ({ id: d.id, slug: d.id, ...d.data() }))
          .filter((p) => p.isActive !== false)
          .slice(0, 4);
        if (live.length > 0) setPackages(live);
      },
      () => {}
    );

    const unsubBroadcast = subscribeCatalogChanges((key) => {
      if (!active) return;
      if (!key || key === 'all' || key === 'packages') {
        fetchPackages({ limit: 4 })
          .then((res) => {
            if (active && Array.isArray(res?.data) && res.data.length > 0) {
              setPackages(res.data);
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      active = false;
      unsubPkgs();
      unsubBroadcast();
    };
  }, []);

  const featuredProjects = PORTFOLIO_PROJECTS.slice(0, 3);

  return (
    <>
      {/* 1. Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/80 via-white to-white py-14 md:py-20">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[620px] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-luxury relative">
          <div className="mx-auto max-w-3xl text-center">
            {activeFestival && (
              <div
                className="mx-auto mb-5 inline-flex max-w-xl flex-wrap items-center justify-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-md"
                style={{ background: activeFestival.gradients?.accent || 'var(--accent-gradient)' }}
              >
                <span aria-hidden="true">{activeFestival.emoji}</span>
                <span>{activeFestival.greetingTitle}</span>
                {activeFestival.greetingSubtitle && (
                  <span className="font-normal opacity-90 hidden sm:inline">
                    — {activeFestival.greetingSubtitle}
                  </span>
                )}
              </div>
            )}

            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-1.5 text-xs font-semibold text-blue-700 shadow-sm mb-6">
              <Sparkles size={14} className="text-blue-600" aria-hidden="true" />
              <span>{SITE.brand} by {SITE.owner}</span>
            </span>

            <h1 className="font-heading text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl leading-tight">
              Premium Websites Engineered for{' '}
              <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-blue-400 bg-clip-text text-transparent">
                Growing Businesses
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              From high-converting business websites and consultation booking portals to full
              Razorpay e-commerce stores — crafted with transparent pricing, live 5-stage tracking,
              and dedicated support.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link to="/book" className="btn-gold min-h-[48px] w-full sm:w-auto gap-2">
                <Calendar size={18} aria-hidden="true" />
                <span>Book Free Consultation</span>
              </Link>
              <Link to="/packages" className="btn-gold-outline min-h-[48px] w-full sm:w-auto gap-2">
                <span>View Packages</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>

            <dl className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Projects Delivered', value: SITE.stats.projects },
                { label: 'Verified Certifications', value: SITE.stats.certifications },
                { label: 'Packages From', value: '₹599' },
                { label: 'Live Tracking', value: '5 Stages' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-card border border-blue-200 bg-white px-4 py-4 shadow-card"
                >
                  <dt className="text-xs font-medium text-slate-500">{stat.label}</dt>
                  <dd className="mt-1 font-heading text-2xl font-bold text-blue-600">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 2. Services Grid (first 6 + View all) */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Services"
            title="Everything You Need to Launch & Scale"
            description="Tailored design, development, SEO, and automation solutions built to convert visitors into paying customers."
            align="left"
            action={
              <Link to="/services" className="btn-gold-outline min-h-[44px] gap-2">
                <span>View all services</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service, idx) => (
              <FadeUp key={service.id} delay={idx * 0.03}>
                <ServiceCard service={service} index={idx} />
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Why Choose Me (4 cards) */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Why Loga ML"
            title="Built With Precision & Accountability"
            description="Every engagement combines senior engineering standards with clear milestones and honest communication."
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ME.map((item, idx) => (
              <FadeUp key={item.title} delay={idx * 0.05}>
                <article className="card-luxury p-6 h-full">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                    <ServiceIcon name={item.icon} size={28} strokeWidth={1.75} />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-slate-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
                </article>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Packages Preview */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Pricing"
            title="Transparent Website Packages"
            description="Fixed INR pricing with clear delivery timelines. Pick a tier or book a free consultation for custom requirements."
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {packages.map((pkg, idx) => (
              <FadeUp key={pkg.id} delay={idx * 0.03}>
                <PackageCard pkg={pkg} />
              </FadeUp>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              to="/packages#additional-services"
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/70 px-5 py-2.5 text-xs sm:text-sm font-medium text-blue-700 hover:border-blue-500 hover:bg-blue-100 transition-colors"
            >
              <span>
                Need Add-ons? Extra pages (₹199), Domain/Hosting/Logo (₹299) &amp; Maintenance (₹499/mo)
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Process (5-step timeline matching tracking stages) */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Process"
            title="Five Transparent Stages From Idea to Launch"
            description="Our workflow mirrors your live project tracker so you always know what is happening next."
          />

          <ol className="grid grid-cols-1 gap-6 md:grid-cols-5">
            {PROCESS_STEPS.map((item, idx) => (
              <FadeUp key={item.key} delay={idx * 0.05}>
                <li className="card-luxury p-6 h-full flex flex-col justify-between">
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="font-heading text-sm font-bold text-blue-600">
                        Step {item.step}
                      </span>
                      <CheckCircle2 size={18} className="text-blue-600" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-base font-semibold text-slate-900 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>
                  </div>
                </li>
              </FadeUp>
            ))}
          </ol>
        </div>
      </section>

      {/* 6. Portfolio Highlights */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Portfolio"
            title="Selected Web Apps & Live Platforms"
            description="Real production builds delivered across assessment portals, learning platforms, and modern business sites."
            align="left"
            action={
              <div className="flex flex-wrap items-center gap-2.5">
                <Link to="/templates" className="btn-gold min-h-[44px] gap-2">
                  <span>Live Templates</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/portfolio" className="btn-gold-outline min-h-[44px] gap-2">
                  <span>All projects</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            }
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProjects.map((project, idx) => (
              <FadeUp key={project.id} delay={idx * 0.05}>
                <article className="card-luxury p-6 flex flex-col justify-between h-full">
                  <div>
                    <div
                      className={`mb-5 h-32 rounded-xl border border-blue-200 bg-gradient-to-br ${project.accent} p-4 flex flex-col justify-between`}
                    >
                      <span className="self-start rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-blue-700">
                        {project.category}
                      </span>
                      <h3 className="font-heading text-lg font-bold text-slate-900">
                        {project.title}
                      </h3>
                    </div>

                    <p className="text-xs font-semibold text-blue-600 mb-2">{project.tagline}</p>
                    <p className="text-sm leading-relaxed text-slate-600 mb-4">
                      {project.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="btn-gold-outline min-h-[44px] w-full"
                  >
                    Inspect Case Study
                  </button>
                </article>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Testimonials Carousel */}
      <section className="section-luxury bg-white">
        <div className="container-luxury">
          <SectionHeading
            eyebrow="Testimonials"
            title="Trusted by Clients & Founders"
            description="Verified project reviews submitted directly inside our client dashboard after delivery."
          />

          <TestimonialsCarousel reviews={reviewsState.reviews} loading={reviewsState.loading} />
        </div>
      </section>

      {/* 8. FAQ Preview */}
      <section className="section-luxury bg-white">
        <div className="container-luxury max-w-4xl">
          <SectionHeading
            eyebrow="FAQ"
            title="Common Questions Answered"
            description="Quick answers about consultation calls, delivery timelines, and Razorpay billing."
          />

          <FaqAccordion faqs={faqs} />

          <div className="mt-8 text-center">
            <Link to="/faq" className="btn-gold-outline min-h-[44px] gap-2">
              <span>View all FAQs</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Final CTA Band */}
      <section className="bg-white py-12 md:py-16">
        <div className="container-luxury">
          <div className="rounded-card border border-blue-500 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 p-8 sm:p-12 text-center shadow-gold-glow">
            <h2
              style={{ color: 'var(--btn-text, #ffffff)' }}
              className="font-heading text-2xl font-bold sm:text-4xl"
            >
              Ready to Launch Your Website?
            </h2>
            <p
              style={{ color: 'var(--btn-text, #ffffff)', opacity: 0.9 }}
              className="mx-auto mt-3 max-w-2xl text-sm sm:text-base"
            >
              Schedule a free 30-minute Google Meet consultation to discuss your vision, or choose a
              package and start tracking your build today.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/book"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center rounded-btn bg-white px-6 py-3 font-heading text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                Book Free Consultation
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center rounded-btn border border-white/80 bg-transparent px-6 py-3 font-heading text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Send a Message
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Brand Showcase Video (Last Section on Home Page) */}
      <section className="section-luxury bg-white pt-2 pb-14 md:pb-20">
        <div className="container-luxury max-w-4xl">
          <SectionHeading
            eyebrow="Studio Intro"
            title={`${siteSettings?.brand || SITE.brand} in Motion`}
            description={`Crafted web engineering & digital brand identity by ${siteSettings?.owner || SITE.owner}.`}
          />

          <FadeUp>
            <div className="rounded-3xl border border-blue-200 bg-white p-2 sm:p-3 shadow-card overflow-hidden">
              <div className="aspect-video w-full overflow-hidden rounded-2xl bg-white">
                <video
                  src={showcaseVideoUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  disablePictureInPicture
                  controlsList="nodownload nofullscreen noremoteplayback"
                  preload="auto"
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label="Loganathanm.in Web Developer showcase video"
                  className="pointer-events-none h-full w-full select-none object-cover"
                >
                  Your browser does not support embedded video playback.
                </video>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </>
  );
}

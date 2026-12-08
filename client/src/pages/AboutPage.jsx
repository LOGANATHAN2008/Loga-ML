import { Award, Briefcase, Compass, Eye, Github, Globe, GraduationCap, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandLogo';
import FadeUp from '../components/ui/FadeUp';
import SectionHeading from '../components/ui/SectionHeading';
import { SITE } from '../config/site';
import { ABOUT_SKILLS, ABOUT_TIMELINE } from '../data/siteContent';
import { usePageMeta } from '../hooks/usePageMeta';

export default function AboutPage() {
  usePageMeta({
    title: 'About',
    description: `Meet ${SITE.owner}, founder of ${SITE.brand}, web developer and BCA (AI) scholar in ${SITE.location}.`,
    canonicalPath: '/about',
  });
  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="About"
          title={`Meet ${SITE.owner}`}
          description="Full-stack web developer, UI/UX builder, and BCA (AI) scholar helping growing brands launch high-converting digital products."
        />

        {/* Profile & Bio */}
        <div className="grid gap-8 lg:grid-cols-3 items-start mb-16">
          <FadeUp className="lg:col-span-1">
            <div className="card-luxury p-7 text-center">
              <div className="mx-auto mb-5 flex h-28 w-28 items-center justify-center rounded-full border-4 border-blue-100 bg-blue-50/70 shadow-gold-glow">
                <BrandMark className="h-16 w-16" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900">{SITE.owner}</h2>
              <p className="text-sm font-medium text-blue-600 mt-1">Founder, {SITE.brand}</p>

              <div className="mt-5 space-y-2.5 text-left text-xs text-slate-600 border-t border-blue-100 pt-5">
                <p className="flex items-start gap-2.5">
                  <MapPin size={15} className="text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{SITE.location}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <GraduationCap size={15} className="text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{SITE.education}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Award size={15} className="text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {SITE.stats.projects} Live Projects • {SITE.stats.certifications} Certifications
                  </span>
                </p>
              </div>

              <div className="mt-6 flex gap-3">
                <a
                  href={SITE.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline min-h-[44px] flex-1 gap-2 px-3"
                >
                  <Globe size={15} aria-hidden="true" />
                  <span>Website</span>
                </a>
                <a
                  href={SITE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline min-h-[44px] flex-1 gap-2 px-3"
                >
                  <Github size={15} aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              </div>
            </div>
          </FadeUp>

          <FadeUp delay={0.06} className="lg:col-span-2 space-y-6">
            <div className="rounded-card border border-blue-200 bg-white p-8 shadow-card">
              <h2 className="font-heading text-2xl font-bold text-slate-900 mb-4">
                Engineering Websites That Look Crisp and Perform Fast
              </h2>
              <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-600">
                <p>
                  I’m <strong className="text-slate-900">{SITE.owner}</strong>, an AI &amp; Web
                  Developer based in {SITE.location}, currently pursuing {SITE.education}.
                </p>
                <p>
                  Through <strong className="text-blue-700">{SITE.brand}</strong>, I help founders,
                  local businesses, educators, and startups turn ideas into fast, accessible, and
                  visually refined websites — complete with live milestone tracking, automated
                  Google Meet consultations, and secure Razorpay checkout workflows.
                </p>
              </div>

              <div className="mt-7">
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-blue-700 mb-3">
                  Core Technical Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {ABOUT_SKILLS.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-blue-100 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </FadeUp>
        </div>

        {/* Experience Timeline */}
        <div className="mb-16">
          <h2 className="font-heading text-2xl font-bold text-slate-900 text-center mb-8">
            Journey &amp; Experience
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {ABOUT_TIMELINE.map((item, idx) => (
              <FadeUp key={item.title} delay={idx * 0.05}>
                <article className="card-luxury p-6 h-full">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {item.period}
                    </span>
                    <Briefcase size={18} className="text-blue-600" aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs font-medium text-blue-600 mt-1 mb-3">{item.subtitle}</p>
                  <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
                </article>
              </FadeUp>
            ))}
          </div>
        </div>

        {/* Mission & Vision Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          <FadeUp>
            <article className="card-luxury p-8 h-full">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                <Compass size={28} strokeWidth={1.75} className="text-blue-600" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900 mb-3">Our Mission</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                To make enterprise-grade web design, transparent project tracking, and automated
                client workflows accessible to every growing business in India at honest, fixed INR
                pricing.
              </p>
            </article>
          </FadeUp>

          <FadeUp delay={0.06}>
            <article className="card-luxury p-8 h-full">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                <Eye size={28} strokeWidth={1.75} className="text-blue-600" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-slate-900 mb-3">Our Vision</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                To set a clear benchmark for independent web studios where clients never guess
                timelines, deliverables, or costs — experiencing clarity from first consultation to
                live launch.
              </p>
            </article>
          </FadeUp>
        </div>

        <div className="mt-12 text-center">
          <Link to="/book" className="btn-gold min-h-[48px]">
            Work With {SITE.owner}
          </Link>
        </div>
      </div>
    </section>
  );
}

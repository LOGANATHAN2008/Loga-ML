import { ArrowUpRight, ExternalLink, Layers } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FadeUp from '../components/ui/FadeUp';
import ProjectModal from '../components/ui/ProjectModal';
import SectionHeading from '../components/ui/SectionHeading';
import { PORTFOLIO_CATEGORIES, PORTFOLIO_PROJECTS } from '../data/portfolio';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchPortfolio, getInitialPortfolio } from '../services/api';
import { cldImg, cldSrcSet } from '../utils/cloudinary';

export default function PortfolioPage() {
  usePageMeta({
    title: 'Portfolio',
    description:
      'Explore websites, web applications, learning platforms, and e-commerce builds engineered by Loganathan M at Loga ML.',
    canonicalPath: '/portfolio',
  });
  const [activeCategory, setActiveCategory] = useState('All');
  const [projects, setProjects] = useState(() => getInitialPortfolio(30));
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    let active = true;
    fetchPortfolio({ limit: 30 })
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          const bySlug = new Map();
          PORTFOLIO_PROJECTS.forEach((item) => {
            if (item.isActive !== false && item.category === 'Templates') {
              bySlug.set(item.slug || item.id, item);
            }
          });
          res.data.forEach((item) => {
            bySlug.set(item.slug || item.id, item);
          });
          PORTFOLIO_PROJECTS.forEach((item) => {
            const key = item.slug || item.id;
            if (item.isActive !== false && !bySlug.has(key)) {
              bySlug.set(key, item);
            }
          });
          setProjects(
            Array.from(bySlug.values()).map((item) => ({
              ...item,
              tagline: item.tagline || item.category,
              highlights: item.highlights || item.stack || [],
              accent: item.accent || 'from-blue-100 via-blue-50 to-white',
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((project) => project.category === activeCategory);
  }, [activeCategory, projects]);

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Portfolio"
          title="Crafted Web Apps, Portals & Storefronts"
          description="Explore production web platforms and architectures engineered by Loganathan M."
        />

        {/* Interactive Templates Spotlight */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-card border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-amber-50/70 px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Live Template Studio
            </p>
            <p className="text-sm text-slate-700">
              Want to preview full responsive demo sites in Desktop, Tablet &amp; Mobile views?
            </p>
          </div>
          <Link to="/templates" className="btn-gold min-h-[42px] gap-2 text-xs">
            <span>Open Template Gallery</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {/* Category Filter Buttons */}
        <div
          className="mb-10 flex flex-wrap items-center justify-center gap-2.5"
          role="group"
          aria-label="Filter projects by category"
        >
          {PORTFOLIO_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCategory(category)}
                className={`min-h-[44px] rounded-btn px-5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-card'
                    : 'border border-blue-200 bg-white text-slate-600 hover:border-blue-500 hover:text-blue-600'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project, idx) => {
            const cldSrc = project.imagePublicId
              ? cldImg(project.imagePublicId, { w: 800, h: 450 })
              : project.imageUrl;

            return (
              <FadeUp key={project.id} delay={idx * 0.04}>
                <article className="card-luxury p-6 flex flex-col justify-between h-full">
                  <div>
                    {cldSrc ? (
                      <div className="mb-5 overflow-hidden rounded-xl border border-blue-200">
                        <img
                          src={cldSrc}
                          srcSet={
                            project.imagePublicId
                              ? cldSrcSet(project.imagePublicId, [400, 800, 1200], { h: 450 })
                              : undefined
                          }
                          sizes="(max-width: 768px) 100vw, 400px"
                          alt={project.title}
                          width={800}
                          height={450}
                          loading="lazy"
                          className="h-36 w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className={`mb-5 h-36 rounded-xl border border-blue-200 bg-gradient-to-br ${
                          project.accent || 'from-blue-100 via-blue-50 to-white'
                        } p-5 flex flex-col justify-between`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full border border-blue-200 bg-white/90 px-3 py-1 text-[11px] font-semibold text-blue-700">
                            {project.category}
                          </span>
                          <Layers size={18} className="text-blue-600" aria-hidden="true" />
                        </div>
                        <h2 className="font-heading text-xl font-bold text-slate-900">
                          {project.title}
                        </h2>
                      </div>
                    )}

                    {cldSrc && (
                      <h2 className="font-heading text-xl font-bold text-slate-900 mb-1">
                        {project.title}
                      </h2>
                    )}
                    <p className="text-xs font-semibold text-blue-600 mb-2">
                      {project.tagline || project.category}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600 mb-5">
                      {project.description}
                    </p>

                    <div className="mb-6 flex flex-wrap gap-1.5">
                      {(project.stack || []).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="btn-gold min-h-[44px] flex-1"
                    >
                      Quick View
                    </button>
                    <Link
                      to={`/portfolio/${project.slug || project.id}`}
                      aria-label={`View full case study for ${project.title}`}
                      className="inline-flex h-11 items-center justify-center gap-1 rounded-btn border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50"
                    >
                      <span>Details</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${project.title} live website`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
                      >
                        <ExternalLink size={18} />
                      </a>
                    )}
                  </div>
                </article>
              </FadeUp>
            );
          })}
        </div>
      </div>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </section>
  );
}

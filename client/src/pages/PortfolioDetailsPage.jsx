import { ArrowLeft, Calendar, CheckCircle2, ExternalLink, Github, Layers } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PackageCardSkeleton } from '../components/ui/Skeleton';
import { SITE } from '../config/site';
import { PORTFOLIO_PROJECTS } from '../data/portfolio';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchPortfolioBySlug, getInitialPortfolioBySlug } from '../services/api';
import { cldImg, cldSrcSet } from '../utils/cloudinary';

export default function PortfolioDetailsPage() {
  const { slug } = useParams();
  const [project, setProject] = useState(() => getInitialPortfolioBySlug(slug));
  const [loading, setLoading] = useState(() => !getInitialPortfolioBySlug(slug));
  const [notFound, setNotFound] = useState(false);

  usePageMeta({
    title: project ? project.title : 'Case Study',
    description:
      project?.description ||
      `Explore real client and product case studies engineered by ${SITE.owner} at ${SITE.brand}.`,
    canonicalPath: `/portfolio/${slug}`,
    robots: notFound ? 'noindex,nofollow' : 'index,follow',
  });

  useEffect(() => {
    let active = true;
    const initial = getInitialPortfolioBySlug(slug);
    setProject(initial);
    setLoading(!initial);
    setNotFound(false);

    fetchPortfolioBySlug(slug)
      .then((res) => {
        if (active && res.data) {
          setProject(res.data);
        }
      })
      .catch(() => {
        if (!active) return;
        const fallback =
          initial ||
          PORTFOLIO_PROJECTS.find(
            (item) => (item.slug || item.id) === slug && item.isActive !== false
          );
        if (fallback) {
          setProject(fallback);
        } else {
          setNotFound(true);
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

  if (notFound || !project) {
    return (
      <section className="section-luxury">
        <div className="container-luxury max-w-2xl">
          <EmptyState
            title="Project Not Found"
            description="The case study you requested is unavailable or has been archived."
            action={
              <Link to="/portfolio" className="btn-gold min-h-[44px]">
                Back to Portfolio
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const cldSrc = project.imagePublicId
    ? cldImg(project.imagePublicId, { w: 1200, h: 630 })
    : project.imageUrl;
  const highlights = project.highlights || [];
  const stack = project.stack || [];

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-blue-600">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/portfolio" className="hover:text-blue-600">
            Portfolio
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900">{project.title}</span>
        </nav>

        <div className="rounded-card border border-blue-200 bg-white overflow-hidden shadow-card">
          {cldSrc ? (
            <img
              src={cldSrc}
              srcSet={
                project.imagePublicId
                  ? cldSrcSet(project.imagePublicId, [600, 1200], { h: 630 })
                  : undefined
              }
              sizes="(max-width: 1024px) 100vw, 960px"
              alt={project.title}
              className="h-64 w-full object-cover sm:h-80"
            />
          ) : (
            <div
              className={`bg-gradient-to-br ${
                project.accent || 'from-blue-100 via-blue-50 to-white'
              } px-8 py-12 border-b border-blue-100`}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
                <Layers size={13} aria-hidden="true" />
                <span>{project.category}</span>
              </span>
              <h1 className="mt-4 font-heading text-3xl font-bold text-slate-900 sm:text-4xl">
                {project.title}
              </h1>
              {project.tagline && (
                <p className="mt-1.5 text-sm font-medium text-blue-700">{project.tagline}</p>
              )}
            </div>
          )}

          <div className="p-8 space-y-6">
            {cldSrc && (
              <div>
                <span className="badge-popular mb-2">{project.category}</span>
                <h1 className="font-heading text-3xl font-bold text-slate-900 sm:text-4xl">
                  {project.title}
                </h1>
              </div>
            )}

            <p className="text-base leading-relaxed text-slate-600">{project.description}</p>

            {highlights.length > 0 && (
              <div>
                <h2 className="font-heading text-lg font-semibold text-slate-900 mb-3">
                  Key Capabilities
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm text-slate-800"
                    >
                      <CheckCircle2
                        size={16}
                        className="mt-0.5 shrink-0 text-blue-600"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {stack.length > 0 && (
              <div>
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Tech Stack
                </h2>
                <div className="flex flex-wrap gap-2">
                  {stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-blue-100">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold min-h-[44px] gap-2"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  <span>{project.templateId ? 'Open Live Template Demo' : 'Open Live Site'}</span>
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline min-h-[44px] gap-2"
                >
                  <Github size={16} aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}
              <Link to="/book" className="btn-gold-outline min-h-[44px] gap-2">
                <Calendar size={16} aria-hidden="true" />
                <span>Build Something Similar</span>
              </Link>
              <Link
                to="/portfolio"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium text-slate-600 hover:text-blue-600"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All Portfolio</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

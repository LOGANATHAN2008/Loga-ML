import { Calendar, CheckCircle2, ExternalLink, Github, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-card border border-blue-200 bg-white p-6 sm:p-8 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
        >
          <X size={20} />
        </button>

        <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 mb-3">
          {project.category}
        </span>

        <h2 id="project-modal-title" className="font-heading text-2xl font-bold text-slate-900 pr-12">
          {project.title}
        </h2>
        <p className="text-sm font-medium text-blue-600 mt-1 mb-4">{project.tagline}</p>

        <p className="text-sm leading-relaxed text-slate-600 mb-6">{project.description}</p>

        <div className="mb-6">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-900 mb-3">
            Key Highlights
          </h3>
          <ul className="space-y-2">
            {project.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-blue-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-7">
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-900 mb-3">
            Tech Stack
          </h3>
          <div className="flex flex-wrap gap-2">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-blue-100 pt-5">
          {project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold min-h-[44px] gap-2"
            >
              <ExternalLink size={16} aria-hidden="true" />
              <span>{project.templateId ? 'Open Live Template Demo' : 'View Live Project'}</span>
            </a>
          ) : (
            <span className="inline-flex min-h-[44px] items-center rounded-btn border border-blue-200 bg-blue-50 px-4 text-xs font-medium text-slate-600">
              Private Client Architecture
            </span>
          )}

          {project.templateId && (
            <Link
              to={`/book?websiteType=Website%20Development&template=${encodeURIComponent(
                project.templateId
              )}`}
              onClick={onClose}
              className="btn-gold-outline min-h-[44px] gap-2"
            >
              <Calendar size={16} aria-hidden="true" />
              <span>Order This Template</span>
            </Link>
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
        </div>
      </div>
    </div>
  );
}

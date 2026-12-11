import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Package,
  Sparkles,
} from 'lucide-react';
import { collection, limit, query, where } from 'firebase/firestore';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import { formatIST } from '../../utils/format';

const STAGE_STEPS = [
  { key: 'booking_confirmed', label: 'Booked' },
  { key: 'requirements_approved', label: 'Brief' },
  { key: 'development_started', label: 'Build' },
  { key: 'testing', label: 'QA' },
  { key: 'completed', label: 'Live' },
];

export default function CustomerProjectsPage() {
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;
  const [filter, setFilter] = useState('all');

  const { items: rawProjects, loading } = useCollection(
    () => (uid ? query(collection(db, 'projects'), where('customerId', '==', uid), limit(30)) : null),
    [uid]
  );

  const projects = [...rawProjects].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  );

  const filtered = projects.filter((project) => {
    if (filter === 'active') return project.stage !== 'completed';
    if (filter === 'completed') return project.stage === 'completed';
    return true;
  });

  const activeCount = projects.filter((p) => p.stage !== 'completed').length;
  const completedCount = projects.filter((p) => p.stage === 'completed').length;

  return (
    <DashboardLayout title="My Website Projects">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${projects.length})` },
            { id: 'active', label: `In Progress (${activeCount})` },
            { id: 'completed', label: `Completed (${completedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] rounded-btn px-3.5 text-xs font-semibold transition-all ${
                filter === tab.id
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-sm'
                  : 'border border-blue-200 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/templates" className="btn-gold-outline min-h-[40px] px-3.5 text-xs gap-1.5">
            <Sparkles size={14} />
            <span>Explore Templates</span>
          </Link>
          <Link to="/packages" className="btn-gold min-h-[40px] px-4 text-xs gap-1.5">
            <Package size={14} />
            <span>Order New Website</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1].map((n) => (
            <div key={n} className="h-52 rounded-card border border-blue-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
            <FolderKanban size={24} />
          </div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            {projects.length === 0 ? 'No website projects yet' : `No ${filter} projects`}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            Choose a package or book a free 30-minute consultation to launch your custom website
            with live 5-stage progress tracking.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/packages" className="btn-gold min-h-[44px] px-5 text-xs">
              Browse Website Packages
            </Link>
            <Link to="/book" className="btn-gold-outline min-h-[44px] px-5 text-xs gap-1.5">
              <Calendar size={14} />
              <span>Book Free Call</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid w-full min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((project) => {
            const currentIdx = Math.max(
              0,
              STAGE_STEPS.findIndex((s) => s.key === project.stage)
            );
            const isCompleted = project.stage === 'completed';
            return (
              <article
                key={project.id}
                className="card-luxury w-full min-w-0 p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                      {isCompleted && <CheckCircle2 size={11} className="text-emerald-600" />}
                      <span>{project.stage?.replace(/_/g, ' ') || 'Confirmed'}</span>
                    </span>
                    <span className="font-heading text-sm font-bold text-blue-700">
                      {Number(project.progress || 0)}%
                    </span>
                  </div>

                  <h2 className="font-heading text-lg font-bold text-slate-900 break-words">
                    {project.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Order {project.orderCode || project.id} •{' '}
                    {project.packageName || 'Website Package'}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Developer: <strong className="text-slate-800">{project.developerName || 'Assigning soon'}</strong>{' '}
                    • Due:{' '}
                    <strong className="text-slate-800">
                      {project.dueDate ? formatIST(project.dueDate, { timeStyle: undefined }) : 'TBD'}
                    </strong>
                  </p>
                </div>

                {/* Mini 5-stage visual stepper */}
                <div>
                  <div className="grid grid-cols-5 gap-1.5 mb-2">
                    {STAGE_STEPS.map((st, idx) => {
                      const reached = idx <= currentIdx;
                      return (
                        <div key={st.key} className="min-w-0 text-center">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? 'bg-blue-600' : 'bg-blue-100'
                            }`}
                          />
                          <span
                            className={`mt-1 block truncate text-[10px] font-semibold ${
                              reached ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100">
                    <Link
                      to={`/dashboard/projects/${project.id}`}
                      className="btn-gold min-h-[38px] px-3.5 text-xs gap-1.5"
                    >
                      <span>Open Live Tracker</span>
                      <ArrowRight size={13} />
                    </Link>

                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-gold-outline min-h-[38px] px-3 text-xs gap-1.5"
                      >
                        <span>Live Site</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}

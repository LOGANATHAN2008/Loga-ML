import { ArrowRight, Calendar, CreditCard, FolderKanban, Sparkles, Video } from 'lucide-react';
import { collection, limit, query, where } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import { formatINR, formatIST } from '../../utils/format';

export default function CustomerOverviewPage() {
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid;

  const { items: projects, loading: loadingProjects } = useCollection(
    () => (uid ? query(collection(db, 'projects'), where('customerId', '==', uid), limit(20)) : null),
    [uid]
  );

  const { items: rawBookings } = useCollection(
    () => (uid ? query(collection(db, 'bookings'), where('userId', '==', uid), limit(30)) : null),
    [uid]
  );

  const { items: rawOrders } = useCollection(
    () => (uid ? query(collection(db, 'orders'), where('userId', '==', uid), limit(30)) : null),
    [uid]
  );

  const bookings = [...rawBookings].sort(
    (a, b) => new Date(b.slotStart || 0) - new Date(a.slotStart || 0)
  );
  const orders = [...rawOrders].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  const activeProjects = projects.filter((p) => p.stage !== 'completed');
  const upcomingBooking = bookings.find(
    (b) => b.status === 'confirmed' && new Date(b.slotStart).getTime() >= Date.now()
  );
  const totalSpentPaise = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.totalPaise || 0), 0);

  return (
    <DashboardLayout title="Client Overview">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="card-luxury p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Active Projects</span>
            <FolderKanban size={18} className="text-blue-600" />
          </div>
          <p className="mt-2 font-heading text-3xl font-bold text-slate-900">{activeProjects.length}</p>
        </div>

        <div className="card-luxury p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Upcoming Consultation</span>
            <Calendar size={18} className="text-blue-600" />
          </div>
          {upcomingBooking ? (
            <div className="mt-2">
              <p className="font-heading text-sm font-semibold text-slate-900">
                {formatIST(upcomingBooking.slotStart)}
              </p>
              {upcomingBooking.meetLink && (
                <a
                  href={upcomingBooking.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Video size={13} />
                  <span>Join Meet</span>
                </a>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">None scheduled</p>
          )}
        </div>

        <div className="card-luxury p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Invested</span>
            <CreditCard size={18} className="text-blue-600" />
          </div>
          <p className="mt-2 font-heading text-3xl font-bold text-blue-700">
            {formatINR(totalSpentPaise)}
          </p>
        </div>

        <div className="card-luxury p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Quick Start</span>
            <Sparkles size={18} className="text-blue-600" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/dashboard/inbox" className="btn-gold px-3 py-2 text-xs">
              Inbox &amp; Chat
            </Link>
            <Link to="/book" className="btn-gold-outline px-3 py-2 text-xs">
              Book Call
            </Link>
          </div>
        </div>
      </div>

      {/* Live Projects List */}
      <div className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-xl font-bold text-slate-900">Your Projects</h2>
          <Link to="/packages" className="text-xs font-semibold text-blue-600 hover:underline">
            Start New Project
          </Link>
        </div>

        {loadingProjects ? (
          <div className="h-32 rounded-card border border-blue-200 bg-white animate-pulse" />
        ) : projects.length === 0 ? (
          <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
            <p className="font-heading text-base font-semibold text-slate-900">No projects yet</p>
            <p className="mt-1 text-xs text-slate-600">
              Choose a website package or book a free consultation to kick off your build.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link to="/packages" className="btn-gold min-h-[44px]">
                View Packages
              </Link>
              <Link to="/book" className="btn-gold-outline min-h-[44px]">
                Book Free Call
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/dashboard/projects/${project.id}`}
                className="card-luxury p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-[11px] font-semibold text-blue-700 uppercase">
                      {project.stage?.replace(/_/g, ' ')}
                    </span>
                    <span className="font-heading text-sm font-bold text-blue-700">
                      {project.progress}%
                    </span>
                  </div>
                  <h3 className="font-heading text-lg font-bold text-slate-900">{project.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Developer: {project.developerName || 'Assigning soon'} • Due:{' '}
                    {project.dueDate ? formatIST(project.dueDate, { timeStyle: undefined }) : 'TBD'}
                  </p>
                </div>

                <div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${project.progress || 0}%` }}
                    />
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                    <span>Open Live Tracker</span>
                    <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

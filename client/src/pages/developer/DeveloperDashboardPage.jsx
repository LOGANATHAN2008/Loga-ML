import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import { AlertTriangle, CheckCircle2, Download, FileText, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import FileUploader from '../../components/ui/FileUploader';
import ProjectChat from '../../components/ui/ProjectChat';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import {
  deleteProjectFile,
  getPrivateFileDownloadUrl,
  updateProjectStage,
} from '../../services/api';
import { formatIST } from '../../utils/format';

const STAGES = [
  'booking_confirmed',
  'requirements_approved',
  'development_started',
  'testing',
  'completed',
];

export default function DeveloperDashboardPage() {
  const { firebaseUser, getToken } = useAuth();
  const uid = firebaseUser?.uid;

  const { items: rawProjects, loading } = useCollection(
    () =>
      uid ? query(collection(db, 'projects'), where('developerId', '==', uid), limit(30)) : null,
    [uid]
  );

  const projects = [...rawProjects].sort(
    (a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0)
  );

  const [selectedId, setSelectedId] = useState(null);
  const selected = projects.find((p) => p.id === selectedId) || projects[0] || null;

  const { items: files } = useCollection(
    () =>
      selected?.id
        ? query(
            collection(db, 'projects', selected.id, 'files'),
            orderBy('createdAt', 'desc'),
            limit(30)
          )
        : null,
    [selected?.id]
  );

  const [stage, setStage] = useState('booking_confirmed');
  const [progress, setProgress] = useState(0);
  const [liveUrl, setLiveUrl] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selected) {
      setStage(selected.stage);
      setProgress(Number(selected.progress || 0));
      setLiveUrl(selected.liveUrl || '');
    }
  }, [selected?.id, selected?.stage, selected?.progress, selected?.liveUrl]);

  const currentIdx = selected ? STAGES.indexOf(selected.stage) : 0;
  const allowedStages = STAGES.filter((_, idx) => idx === currentIdx || idx === currentIdx + 1);

  const handleStageUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const token = await getToken();
      await updateProjectStage(
        selected.id,
        { stage, progress: Number(progress), liveUrl, message },
        token
      );
      toast.success('Project updated! Customer sees this live.');
      setMessage('');
    } catch (err) {
      toast.error(err.message || 'Unable to update stage.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (fileId) => {
    try {
      const token = await getToken();
      const res = await getPrivateFileDownloadUrl(selected.id, fileId, token);
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message || 'Download failed.');
    }
  };

  const handleDeleteFile = async (fileId) => {
    try {
      const token = await getToken();
      await deleteProjectFile(selected.id, fileId, token);
      toast.success('File deleted.');
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  return (
    <DashboardLayout title="Developer Workspace">
      {loading ? (
        <div className="h-52 rounded-card border border-blue-200 bg-white animate-pulse" />
      ) : projects.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
          <CheckCircle2 size={28} className="mx-auto mb-3 text-blue-600" />
          <h2 className="font-heading text-lg font-bold text-slate-900">No Assigned Projects</h2>
          <p className="mt-1 text-sm text-slate-600">
            Projects assigned to you by Admin will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          <div className="min-w-0 space-y-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-blue-700">
              Assigned Projects ({projects.length})
            </h2>
            {projects.map((p) => {
              const isOverdue =
                p.stage !== 'completed' && p.dueDate && new Date(p.dueDate).getTime() < Date.now();
              const isSelected = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full rounded-card border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 shadow-gold-glow'
                      : 'border-blue-200 bg-white hover:border-blue-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase text-blue-700">
                      {p.stage?.replace(/_/g, ' ')}
                    </span>
                    <span className="font-heading text-xs font-bold text-slate-900">{p.progress}%</span>
                  </div>
                  <p className="font-heading text-sm font-bold text-slate-900">{p.title}</p>
                  <p className="text-xs text-slate-600 mt-1">Client: {p.customerName}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">
                      Due: {p.dueDate ? formatIST(p.dueDate, { timeStyle: undefined }) : '-'}
                    </span>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-600 font-semibold">
                        <AlertTriangle size={11} />
                        <span>Overdue</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="min-w-0 lg:col-span-2 space-y-6">
              <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card">
                <h2 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <FileText size={18} className="text-blue-600" />
                  <span>Client Requirements — {selected.title}</span>
                </h2>
                <dl className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Business Name</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selected.requirements?.businessName || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Pages Needed</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selected.requirements?.pagesNeeded || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Content Ready</dt>
                    <dd className="text-slate-900 font-medium mt-0.5">
                      {selected.requirements?.contentReady ? 'Yes' : 'Needs assistance'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-500">Colors / Reference</dt>
                    <dd className="text-slate-900 font-medium mt-0.5 break-words">
                      {selected.requirements?.colorPreferences || '-'}{' '}
                      {selected.requirements?.referenceUrls ? `(${selected.requirements.referenceUrls})` : ''}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Notes</dt>
                    <dd className="text-slate-800 mt-0.5">{selected.requirements?.notes || 'None'}</dd>
                  </div>
                </dl>
              </div>

              <form
                onSubmit={handleStageUpdate}
                className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4"
              >
                <h2 className="font-heading text-lg font-bold text-slate-900">Update Stage &amp; Progress</h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="dev-stage" className="block text-xs font-medium text-slate-600 mb-1">
                      Stage (Forward One Step)
                    </label>
                    <select
                      id="dev-stage"
                      value={stage}
                      onChange={(e) => setStage(e.target.value)}
                      className="min-h-[44px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-sm text-slate-900"
                    >
                      {allowedStages.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="dev-progress" className="block text-xs font-medium text-slate-600 mb-1">
                      Progress: <strong className="text-blue-700">{progress}%</strong>
                    </label>
                    <input
                      id="dev-progress"
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={progress}
                      onChange={(e) => setProgress(Number(e.target.value))}
                      className="w-full accent-[#2563EB] mt-2"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dev-live" className="block text-xs font-medium text-slate-600 mb-1">
                    Live / Staging URL
                  </label>
                  <input
                    id="dev-live"
                    type="url"
                    placeholder="https://staging.example.com"
                    value={liveUrl}
                    onChange={(e) => setLiveUrl(e.target.value)}
                    className="min-h-[44px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="dev-msg" className="block text-xs font-medium text-slate-600 mb-1">
                    Progress Note (Visible to Client)
                  </label>
                  <textarea
                    id="dev-msg"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share what was completed in this milestone..."
                    className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-sm text-slate-900"
                  />
                </div>

                <button type="submit" disabled={saving} className="btn-gold min-h-[44px]">
                  {saving ? 'Updating...' : 'Publish Update'}
                </button>
              </form>

              <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4">
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Upload Deliverables &amp; Assets (Private Cloudinary)
                </h2>
                <FileUploader
                  purpose="project_deliverable"
                  targetId={selected.id}
                  label="Upload Deliverable File (max 50 MB)"
                  helperText="Stored privately; accessible only to project members via 10-min signed URLs."
                />

                {files.length > 0 && (
                  <ul className="space-y-2">
                    {files.map((f) => (
                      <li
                        key={f.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs"
                      >
                        <span className="truncate font-medium text-slate-900">
                          {f.name} <span className="text-slate-500">({f.kind})</span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDownload(f.id)}
                            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                          >
                            <Download size={14} />
                            <span>Signed URL</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(f.id)}
                            aria-label="Delete file"
                            className="text-red-600 hover:opacity-80"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <ProjectChat projectId={selected.id} />
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

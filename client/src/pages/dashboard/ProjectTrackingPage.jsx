import { addDoc, collection, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { Check, Download, ExternalLink, FileArchive, RotateCcw, Star } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import ProjectChat from '../../components/ui/ProjectChat';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useCollection, useDoc } from '../../hooks/useFirestore';
import { getPrivateFileDownloadUrl, requestProjectRevisionApi } from '../../services/api';
import { formatIST } from '../../utils/format';

const STAGES = [
  { key: 'booking_confirmed', label: 'Booking Confirmed' },
  { key: 'requirements_approved', label: 'Requirements Approved' },
  { key: 'development_started', label: 'Development Started' },
  { key: 'testing', label: 'Testing' },
  { key: 'completed', label: 'Completed' },
];

function resolveRevisionLimit(revisionsSetting, project) {
  if (typeof revisionsSetting === 'number' && Number.isFinite(revisionsSetting)) {
    return revisionsSetting;
  }
  if (revisionsSetting && typeof revisionsSetting === 'object') {
    const slugHint = String(project?.packageSlug || project?.packageName || '').toLowerCase();
    const matchedKey = ['e-commerce', 'premium', 'standard', 'basic'].find((k) =>
      slugHint.includes(k)
    );
    const val = matchedKey
      ? revisionsSetting[matchedKey]
      : revisionsSetting.standard ??
        Object.values(revisionsSetting).find((v) => typeof v === 'number');
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 3;
}

export default function ProjectTrackingPage() {
  const { id } = useParams();
  const { firebaseUser, profile, getToken } = useAuth();
  const legalSettings = useSettings('legal');
  const { data: project, loading } = useDoc(`projects/${id}`);
  const { items: updates } = useCollection(
    () =>
      id
        ? query(collection(db, 'projects', id, 'updates'), orderBy('createdAt', 'desc'), limit(20))
        : null,
    [id]
  );
  const { items: files } = useCollection(
    () =>
      id
        ? query(collection(db, 'projects', id, 'files'), orderBy('createdAt', 'desc'), limit(30))
        : null,
    [id]
  );

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');
  const [requestingRevision, setRequestingRevision] = useState(false);

  const handleRequestRevision = async (e) => {
    e.preventDefault();
    if (!revisionNote.trim()) {
      toast.error('Describe the change or revision you want.');
      return;
    }
    setRequestingRevision(true);
    try {
      const token = await getToken();
      await requestProjectRevisionApi(id, revisionNote.trim(), token);
      setRevisionNote('');
      toast.success('Revision request sent to Loganathan M!');
    } catch (err) {
      toast.error(err.message || 'Unable to submit revision request.');
    } finally {
      setRequestingRevision(false);
    }
  };

  const handleDownloadFile = async (file) => {
    if (file?.storageMode === 'external' && file?.url) {
      window.open(file.url, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const token = await getToken();
      const res = await getPrivateFileDownloadUrl(id, file.id, token);
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message || 'Unable to generate download link.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write a short comment.');
      return;
    }

    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        userId: firebaseUser.uid,
        userName: profile?.name || firebaseUser.displayName || 'Client',
        projectId: id,
        projectTitle: project.title,
        rating,
        comment: comment.trim(),
        isApproved: false,
        createdAt: serverTimestamp(),
      });
      toast.success('Thank you! Your review has been submitted for approval.');
      setReviewSubmitted(true);
      setComment('');
    } catch (err) {
      toast.error(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Project Tracking">
        <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout title="Project Not Found">
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-slate-600">
          This project could not be loaded or you do not have access.
        </div>
      </DashboardLayout>
    );
  }

  const currentStageIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === project.stage)
  );
  const pct = Number(project.progress || 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const maxRevisions = resolveRevisionLimit(legalSettings?.revisionsPerPackage, project);

  return (
    <DashboardLayout title={project.title}>
      {/* Top Progress + Meta */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-4 mb-8">
        <div className="min-w-0 lg:col-span-3 rounded-card border border-blue-200 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Order {project.orderCode} • {project.packageName}
              </span>
              <h2 className="font-heading text-xl font-bold text-slate-900 mt-1">{project.title}</h2>
              {project.description && (
                <p className="mt-1 text-xs text-slate-600">{project.description}</p>
              )}
            </div>
            <span className="badge-popular uppercase">{project.paymentStatus || 'paid'}</span>
          </div>

          <ol className="grid grid-cols-1 gap-4 md:grid-cols-5">
            {STAGES.map((stage, idx) => {
              const reached = idx <= currentStageIdx;
              const dateVal = project.stageDates?.[stage.key];
              return (
                <li
                  key={stage.key}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    reached
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        reached
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-slate-500 border border-slate-300'
                      }`}
                    >
                      {reached ? <Check size={13} /> : idx + 1}
                    </span>
                    <span className="font-heading text-xs font-semibold text-slate-900">
                      {stage.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {dateVal ? formatIST(dateVal, { timeStyle: undefined }) : 'Pending'}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 flex flex-wrap gap-6 border-t border-blue-100 pt-4 text-xs text-slate-600">
            <div>
              Start:{' '}
              <strong className="text-slate-900">
                {project.startDate ? formatIST(project.startDate, { timeStyle: undefined }) : '-'}
              </strong>
            </div>
            <div>
              Expected Delivery:{' '}
              <strong className="text-slate-900">
                {project.dueDate ? formatIST(project.dueDate, { timeStyle: undefined }) : '-'}
              </strong>
            </div>
            <div>
              Delivered:{' '}
              <strong className="text-slate-900">
                {project.deliveredAt
                  ? formatIST(project.deliveredAt, { timeStyle: undefined })
                  : 'In progress'}
              </strong>
            </div>
            <div>
              Developer: <strong className="text-slate-900">{project.developerName || 'Unassigned'}</strong>
            </div>
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
              >
                <ExternalLink size={13} />
                <span>Live Preview</span>
              </a>
            )}
          </div>
        </div>

        {/* Circular Progress Ring */}
        <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card flex flex-col items-center justify-center text-center">
          <svg width="110" height="110" className="-rotate-90" aria-label={`Progress ${pct}%`}>
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke="rgba(37,99,235,0.16)"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke="#2563EB"
              strokeWidth="8"
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <p className="mt-2 font-heading text-2xl font-bold text-blue-700">{pct}%</p>
          <p className="text-xs text-slate-500">Overall Progress</p>
        </div>
      </div>

      {/* Updates + Files + Chat */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 mb-8">
        <div className="min-w-0 space-y-6">
          <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card">
            <h2 className="font-heading text-lg font-bold text-slate-900 mb-4">Milestone Updates</h2>
            {updates.length === 0 ? (
              <p className="text-xs text-slate-500">No updates posted yet.</p>
            ) : (
              <ul className="space-y-4">
                {updates.map((upd) => (
                  <li key={upd.id} className="border-l-2 border-blue-600 pl-4">
                    <div className="flex items-center justify-between text-xs text-blue-700">
                      <span className="font-semibold">{upd.authorName}</span>
                      <span className="text-slate-500">
                        {upd.createdAt ? formatIST(upd.createdAt) : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-800">{upd.message}</p>
                    <p className="mt-1 text-[11px] text-slate-500 uppercase">
                      {upd.stage?.replace(/_/g, ' ')} • {upd.progress}%
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card">
            <h2 className="font-heading text-lg font-bold text-slate-900 mb-4">
              Project Files &amp; Deliverables
            </h2>
            {files.length === 0 ? (
              <p className="text-xs text-slate-500">No files uploaded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileArchive size={18} className="text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
                        <p className="text-[11px] text-slate-500 uppercase">{file.kind}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(file)}
                      className="btn-gold-outline min-h-[38px] px-3 text-xs gap-1 shrink-0"
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <ProjectChat projectId={id} />
      </div>

      {/* Request Project Revision */}
      <form
        onSubmit={handleRequestRevision}
        className="rounded-card border border-blue-200 bg-white p-6 shadow-card max-w-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-slate-900">
            <RotateCcw size={18} className="text-blue-600" />
            <h2 className="font-heading text-lg font-bold">Request Project Revision</h2>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Used: {project.revisionsUsed || 0} / {maxRevisions}
          </span>
        </div>
        <p className="text-xs text-slate-600 mb-3">
          Need design tweaks, color updates, or text edits? Send your revision notes directly to your developer timeline.
        </p>
        <textarea
          rows={3}
          value={revisionNote}
          onChange={(e) => setRevisionNote(e.target.value)}
          placeholder="List the exact sections or edits you want updated..."
          className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none mb-3"
        />
        <button
          type="submit"
          disabled={requestingRevision || !revisionNote.trim()}
          className="btn-gold-outline min-h-[42px] text-xs disabled:opacity-50"
        >
          {requestingRevision ? 'Sending Request...' : 'Submit Revision Request'}
        </button>
      </form>

      {/* Review Form */}
      {project.stage === 'completed' && !reviewSubmitted && (
        <form
          onSubmit={handleReviewSubmit}
          className="rounded-card border border-blue-200 bg-white p-6 shadow-gold-glow max-w-2xl"
        >
          <h2 className="font-heading text-lg font-bold text-slate-900 mb-2">
            Leave a Verified Project Review
          </h2>
          <p className="text-xs text-slate-600 mb-4">
            Your project is completed! Share how your experience was with Loga ML.
          </p>

          <div className="flex items-center gap-2 mb-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1"
              >
                <Star
                  size={24}
                  className={star <= rating ? 'fill-blue-600 text-blue-600' : 'text-slate-300'}
                />
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your feedback..."
            className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none mb-4"
          />

          <button type="submit" disabled={submittingReview} className="btn-gold min-h-[44px]">
            {submittingReview ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
}

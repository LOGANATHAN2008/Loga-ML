import { Calendar, FolderPlus, Layers, Loader2, Sparkles, User, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { createDeveloperProject } from '../../services/api';

const STAGE_OPTIONS = [
  { value: 'booking_confirmed', label: 'Booked (0%)', progress: 0 },
  { value: 'requirements_approved', label: 'Spec Ready (25%)', progress: 25 },
  { value: 'development_started', label: 'In Progress (50%)', progress: 50 },
  { value: 'testing', label: 'QA & Testing (80%)', progress: 80 },
  { value: 'completed', label: 'Completed (100%)', progress: 100 },
];

const STARTER_TASKS = [
  'Review requirements & approve wireframe',
  'Build core responsive UI & pages',
  'Connect backend APIs & forms',
  'Run QA checklist & deploy live URL',
];

function defaultDeadlineDate(daysAhead = 7) {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export default function CreateProjectModal({ open, onClose, onCreated, getToken }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stage, setStage] = useState('development_started');
  const [progress, setProgress] = useState(25);
  const [dueDate, setDueDate] = useState(() => defaultDeadlineDate(7));
  const [packageName, setPackageName] = useState('Custom Website');
  const [liveUrl, setLiveUrl] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCompany, setCustomerCompany] = useState('');

  const [tasksText, setTasksText] = useState(STARTER_TASKS.join('\n'));
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleStageChange = (nextStage) => {
    setStage(nextStage);
    const meta = STAGE_OPTIONS.find((opt) => opt.value === nextStage);
    if (meta) setProgress(meta.progress);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStage('development_started');
    setProgress(25);
    setDueDate(defaultDeadlineDate(7));
    setPackageName('Custom Website');
    setLiveUrl('');
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setCustomerCompany('');
    setTasksText(STARTER_TASKS.join('\n'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !customerName.trim()) {
      toast.error('Please enter Project Name and Client Name.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const parsedTasks = tasksText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((taskTitle, idx) => ({
          id: `t-${Date.now()}-${idx}`,
          title: taskTitle,
          done: false,
          createdAt: new Date().toISOString(),
        }));

      const res = await createDeveloperProject(
        {
          title: title.trim(),
          description: description.trim(),
          stage,
          progress: Number(progress),
          dueDate: dueDate ? `${dueDate}T18:00:00.000Z` : null,
          packageName: packageName.trim() || 'Custom Website',
          liveUrl: liveUrl.trim(),
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          customerCompany: customerCompany.trim(),
          tasks: parsedTasks,
        },
        token
      );

      if (res?.data) {
        onCreated?.(res.data);
      }
      toast.success('Project created!');
      resetForm();
      onClose?.();
    } catch (err) {
      toast.error(err.message || 'Unable to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-400">
              <FolderPlus size={18} />
            </span>
            <div>
              <h2 id="create-project-title" className="font-heading text-base font-bold text-white">
                Create New Project
              </h2>
              <p className="text-[11px] text-slate-400">
                Set project scope, status, deadline, client details, and starter tasks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create project dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Project Details */}
          <div className="space-y-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Layers size={13} />
              <span>Project Info &amp; Status</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Acme E-commerce Platform"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Project Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary of deliverables, pages, integrations, and goals..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Project Status
                </label>
                <select
                  value={stage}
                  onChange={(e) => handleStageChange(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {STAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Package / Category
                </label>
                <input
                  type="text"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="Custom Website / Web App"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-medium text-slate-300 mb-1">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} className="text-cyan-400" />
                    Deadline
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">Target ship date</span>
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-medium text-slate-300 mb-1">
                  <span>Initial Progress</span>
                  <span className="font-mono text-xs font-bold text-cyan-400">{progress}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="mt-2.5 w-full accent-cyan-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Staging / Repo / Live URL (optional)
                </label>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://staging.example.com"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 font-mono text-xs text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Client Details */}
          <div className="space-y-3 border-t border-slate-800 pt-4">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <User size={13} />
              <span>Client Details</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Client full name"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Company / Brand
                </label>
                <input
                  type="text"
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="Optional company name"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Client Email
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Client Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Starter Tasks */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="new-proj-tasks"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>Initial Tasks (1 per line)</span>
              </label>
              <button
                type="button"
                onClick={() => setTasksText('')}
                className="text-[11px] text-slate-400 hover:text-white"
              >
                Clear tasks
              </button>
            </div>
            <textarea
              id="new-proj-tasks"
              rows={3}
              value={tasksText}
              onChange={(e) => setTasksText(e.target.value)}
              placeholder="List initial project tasks, one per line..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="dev-btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 text-xs disabled:opacity-60"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <FolderPlus size={14} />}
              <span>{submitting ? 'Creating...' : 'Create Project'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

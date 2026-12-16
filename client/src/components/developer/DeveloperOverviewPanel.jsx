import {
  Activity,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  FileCode2,
  FolderKanban,
  FolderPlus,
  Layers,
  MessageSquare,
  Plus,
  Rocket,
  User,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { formatIST } from '../../utils/format';

export default function DeveloperOverviewPanel({
  projects = [],
  pendingTasks = [],
  activities = [],
  activitiesLoading = false,
  getDueBadgeInfo,
  onOpenCreateProject,
  onOpenProject,
  onToggleTask,
  onAddQuickTask,
}) {
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskProjectId, setQuickTaskProjectId] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const primaryProject = projects[0] || null;
  const targetTaskProjectId = quickTaskProjectId || primaryProject?.id || '';

  const handleQuickTaskSubmit = async (e) => {
    e.preventDefault();
    if (!quickTaskTitle.trim() || !targetTaskProjectId) return;
    setAddingTask(true);
    try {
      await onAddQuickTask?.(targetTaskProjectId, quickTaskTitle.trim());
      setQuickTaskTitle('');
    } finally {
      setAddingTask(false);
    }
  };

  const quickActions = [
    {
      label: 'Create New Project',
      sub: 'Name, client & deadline',
      icon: FolderPlus,
      accent: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20',
      onClick: onOpenCreateProject,
    },
    {
      label: 'Manage Projects',
      sub: `${projects.length} tracked builds`,
      icon: FolderKanban,
      accent: 'text-blue-300 border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20',
      onClick: () => onOpenProject(primaryProject?.id || null, 'build'),
    },
    {
      label: 'Track Progress',
      sub: 'Update % & milestone',
      icon: Layers,
      accent: 'text-violet-300 border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20',
      onClick: () => onOpenProject(primaryProject?.id || null, 'build'),
    },
    {
      label: 'Upload Documents',
      sub: 'PDF, ZIP, DOCX, links',
      icon: FileCode2,
      accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20',
      onClick: () => onOpenProject(primaryProject?.id || null, 'files'),
    },
    {
      label: 'Tasks & QA Specs',
      sub: `${pendingTasks.length} pending tasks`,
      icon: ClipboardList,
      accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20',
      onClick: () => onOpenProject(primaryProject?.id || null, 'spec'),
    },
    {
      label: 'Client Chat',
      sub: 'Live message thread',
      icon: MessageSquare,
      accent: 'text-pink-300 border-pink-500/30 bg-pink-500/10 hover:bg-pink-500/20',
      onClick: () => onOpenProject(primaryProject?.id || null, 'chat'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="dev-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-sm font-bold text-white flex items-center gap-2">
            <Zap size={16} className="text-cyan-400" />
            <span>Quick Actions</span>
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
            1-click shortcuts
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={act.onClick}
                className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition-all ${act.accent}`}
              >
                <Icon size={17} className="mb-2 shrink-0" />
                <div>
                  <p className="text-xs font-bold leading-snug text-white">{act.label}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{act.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pending Tasks + Recent Activities */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Pending Tasks */}
        <div className="dev-card rounded-2xl p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-white flex items-center gap-2">
              <ClipboardList size={17} className="text-amber-400" />
              <span>Pending Tasks</span>
            </h2>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
              {pendingTasks.length} open
            </span>
          </div>

          {projects.length > 0 && (
            <form onSubmit={handleQuickTaskSubmit} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Add a quick pending task..."
                className="min-h-[38px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              {projects.length > 1 && (
                <select
                  aria-label="Target project for quick task"
                  value={targetTaskProjectId}
                  onChange={(e) => setQuickTaskProjectId(e.target.value)}
                  className="min-h-[38px] max-w-[160px] rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="submit"
                disabled={addingTask || !quickTaskTitle.trim()}
                className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-50"
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </form>
          )}

          {pendingTasks.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center space-y-1">
              <CheckCircle2 size={22} className="mx-auto text-emerald-400" />
              <p className="text-xs font-semibold text-slate-200">All caught up!</p>
              <p className="text-[11px] text-slate-400">
                No pending tasks across your projects. Add a task above whenever needed.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-[320px] overflow-y-auto pr-0.5">
              {pendingTasks.map((item) => (
                <li
                  key={`${item.projectId}-${item.id}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs hover:border-slate-700 transition"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask?.(item.projectId, item.id)}
                    className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-amber-400/60 bg-slate-900 hover:bg-emerald-500/20">
                      <Check size={10} className="opacity-0 hover:opacity-100 text-emerald-300" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-100 leading-snug">{item.title}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-cyan-400 truncate">
                        {item.projectTitle}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProject(item.projectId, 'spec')}
                    className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Activities */}
        <div className="dev-card rounded-2xl p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-white flex items-center gap-2">
              <Activity size={17} className="text-emerald-400" />
              <span>Recent Activities</span>
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              Live updates across projects
            </span>
          </div>

          {activitiesLoading && activities.length === 0 ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-900/80 animate-pulse" />
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs text-slate-400">
              No recent activity yet. Updates appear here when projects are created, tasks are updated, or files are uploaded.
            </div>
          ) : (
            <ul className="space-y-2 max-h-[360px] overflow-y-auto pr-0.5">
              {activities.map((act) => (
                <li
                  key={`${act.projectId}-${act.id}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProject(act.projectId, 'build')}
                      className="font-mono text-[10px] font-bold text-cyan-400 hover:underline truncate max-w-[65%]"
                    >
                      {act.projectTitle || act.orderCode}
                    </button>
                    <span className="font-mono text-[10px] text-slate-500">
                      {act.createdAt ? formatIST(act.createdAt) : 'Just now'}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{act.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span>by {act.authorName || 'Team'}</span>
                    {act.stage && (
                      <span className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono uppercase text-slate-300">
                        {act.stage.replace(/_/g, ' ')} • {act.progress ?? 0}%
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Projects Portfolio Snapshot */}
      <div className="dev-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-white flex items-center gap-2">
              <Rocket size={17} className="text-cyan-400" />
              <span>Projects Snapshot ({projects.length})</span>
            </h2>
            <p className="text-xs text-slate-400">
              Click any project card to manage status, deadlines, client info, tasks, and documents.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateProject}
            className="dev-btn-primary inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 text-xs"
          >
            <FolderPlus size={14} />
            <span>Create Project</span>
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-white">No projects created yet</p>
            <p className="text-xs text-slate-400">
              Click &ldquo;Create New Project&rdquo; above to launch your first tracked project.
            </p>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const dueInfo = getDueBadgeInfo(p.dueDate, p.stage);
              const openTaskCount = Array.isArray(p.tasks)
                ? p.tasks.filter((t) => !t.done).length
                : 0;
              return (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/85 p-4 space-y-3 hover:border-cyan-500/40 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-cyan-400 truncate">
                        {p.orderCode || p.id}
                      </span>
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${dueInfo.tone}`}>
                        {dueInfo.text}
                      </span>
                    </div>
                    <h3 className="font-heading text-sm font-bold text-white line-clamp-1">
                      {p.title}
                    </h3>
                    {p.description && (
                      <p className="text-xs text-slate-400 line-clamp-2">{p.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <User size={11} className="text-slate-500" />
                        {p.customerName}
                      </span>
                      {p.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={11} className="text-slate-500" />
                          {formatIST(p.dueDate, { timeStyle: undefined })}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-mono uppercase text-slate-400">
                          {p.stage?.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono font-bold text-cyan-300">
                          {Number(p.progress || 0)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, Number(p.progress || 0)))}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        {openTaskCount} pending tasks
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenProject(p.id, 'build')}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
                      >
                        <span>Manage</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

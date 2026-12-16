import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import {
  Activity,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Code2,
  Download,
  ExternalLink,
  FileCode2,
  FolderGit2,
  FolderKanban,
  FolderPlus,
  Globe,
  Layers,
  Link2,
  MessageSquare,
  Plus,
  Rocket,
  Save,
  Search,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  User,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import CreateProjectModal from '../../components/developer/CreateProjectModal';
import DeveloperOverviewPanel from '../../components/developer/DeveloperOverviewPanel';
import DeveloperShell from '../../components/developer/DeveloperShell';
import FileUploader from '../../components/ui/FileUploader';
import ProjectChat from '../../components/ui/ProjectChat';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import {
  assignProjectDeveloper,
  attachProjectDocumentLink,
  deleteProjectFile,
  fetchDeveloperActivities,
  fetchDeveloperProjects,
  getPrivateFileDownloadUrl,
  updateProjectDetails,
  updateProjectStage,
} from '../../services/api';
import { formatIST } from '../../utils/format';

const STAGES = [
  { key: 'booking_confirmed', label: 'Booked', fullLabel: 'Booking Confirmed', defaultProgress: 0 },
  {
    key: 'requirements_approved',
    label: 'Spec Ready',
    fullLabel: 'Requirements Approved',
    defaultProgress: 25,
  },
  {
    key: 'development_started',
    label: 'In Dev',
    fullLabel: 'Development Started',
    defaultProgress: 50,
  },
  { key: 'testing', label: 'QA / Test', fullLabel: 'Testing', defaultProgress: 80 },
  { key: 'completed', label: 'Shipped', fullLabel: 'Completed', defaultProgress: 100 },
];

const COMMIT_NOTE_PRESETS = [
  'UI structure & responsive layout implemented.',
  'Core pages, forms & API integration wired.',
  'Deployed staging build for client review.',
  'QA passed — final production build live.',
];

const QA_CHECKLIST_ITEMS = [
  { id: 'responsive', label: 'Mobile (375px), Tablet & Desktop layout verified' },
  { id: 'forms', label: 'Contact / booking forms & CTAs tested' },
  { id: 'seo', label: 'Page titles, meta tags, OG image & favicon checked' },
  { id: 'perf', label: 'Console errors & broken links cleared' },
  { id: 'staging', label: 'Staging / live preview URL verified' },
];

const DEFAULT_STARTER_TASKS = [
  'Finalize technical requirements & client assets',
  'Build core responsive UI & navigation',
  'Complete testing, QA & client review',
];

function getDueBadgeInfo(dueDate, stage) {
  if (!dueDate) return { text: 'No due date', tone: 'text-slate-400 bg-slate-800 border-slate-700' };
  if (stage === 'completed') {
    return { text: 'Shipped', tone: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' };
  }
  const ts = typeof dueDate === 'object' && dueDate?._seconds ? dueDate._seconds * 1000 : new Date(dueDate).getTime();
  if (Number.isNaN(ts)) return { text: 'No due date', tone: 'text-slate-400 bg-slate-800 border-slate-700' };
  const diffDays = Math.ceil((ts - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) {
    return {
      text: `${Math.abs(diffDays)}d overdue`,
      tone: 'text-red-300 bg-red-500/15 border-red-500/30',
      overdue: true,
    };
  }
  if (diffDays === 0) {
    return { text: 'Due today', tone: 'text-amber-300 bg-amber-500/15 border-amber-500/30' };
  }
  return { text: `${diffDays}d left`, tone: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30' };
}

function toDateInputValue(dueDate) {
  if (!dueDate) return '';
  let dt;
  if (typeof dueDate === 'object' && dueDate?._seconds) {
    dt = new Date(dueDate._seconds * 1000);
  } else if (typeof dueDate?.toDate === 'function') {
    dt = dueDate.toDate();
  } else {
    dt = new Date(dueDate);
  }
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toISOString().slice(0, 10);
}

function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (!num) return 'Link';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function readQaState(projectId) {
  if (!projectId) return {};
  try {
    const raw = localStorage.getItem(`lml_dev_qa_${projectId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function DeveloperDashboardPage() {
  const { firebaseUser, role, getToken } = useAuth();
  const uid = firebaseUser?.uid;
  const isAdmin = role === 'admin';

  const [activeView, setActiveView] = useState('dashboard'); // 'dashboard' | 'projects'
  const [adminScope, setAdminScope] = useState('all'); // 'all' | 'assigned'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'active' | 'testing' | 'overdue' | 'completed'
  const [searchQuery, setSearchQuery] = useState('');
  const [workspaceTab, setWorkspaceTab] = useState('build'); // 'build' | 'spec' | 'files' | 'chat'
  const [createOpen, setCreateOpen] = useState(false);

  const {
    items: liveProjects,
    loading: liveLoading,
    error: projectsError,
  } = useCollection(
    () => {
      if (!uid) return null;
      if (isAdmin && adminScope === 'all') {
        return query(collection(db, 'projects'), limit(50));
      }
      return query(collection(db, 'projects'), where('members', 'array-contains', uid), limit(30));
    },
    [uid, isAdmin, adminScope]
  );

  const [apiProjects, setApiProjects] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const loadActivities = useCallback(async () => {
    if (!uid) {
      setActivities([]);
      setActivitiesLoading(false);
      return;
    }
    setActivitiesLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetchDeveloperActivities(isAdmin ? adminScope : 'assigned', 20, token);
      if (Array.isArray(res?.data)) {
        setActivities(res.data);
      }
    } catch {
      // keep existing activities
    } finally {
      setActivitiesLoading(false);
    }
  }, [uid, isAdmin, adminScope, getToken]);

  useEffect(() => {
    let active = true;
    if (!uid) {
      setApiProjects([]);
      setApiLoading(false);
      return undefined;
    }
    setApiLoading(true);
    getToken()
      .then((token) => (token ? fetchDeveloperProjects(isAdmin ? adminScope : 'assigned', token) : null))
      .then((res) => {
        if (active && Array.isArray(res?.data)) {
          setApiProjects(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setApiLoading(false);
      });
    loadActivities();
    return () => {
      active = false;
    };
  }, [uid, isAdmin, adminScope, getToken, loadActivities]);

  const upsertProjectState = useCallback((proj) => {
    if (!proj?.id) return;
    setApiProjects((prev) => [proj, ...prev.filter((item) => item.id !== proj.id)]);
  }, []);

  const rawProjects = useMemo(() => {
    let merged;
    if (!projectsError && liveProjects.length > 0) {
      const liveIds = new Set(liveProjects.map((p) => p.id));
      const pendingApiExtras = apiProjects.filter((p) => !liveIds.has(p.id));
      merged = [...pendingApiExtras, ...liveProjects];
    } else {
      merged = apiProjects;
    }
    if (isAdmin && adminScope === 'all') return merged;
    return merged.filter((p) => p.developerId === uid);
  }, [projectsError, liveProjects, apiProjects, isAdmin, adminScope, uid]);

  const loading = liveLoading && apiLoading && rawProjects.length === 0;

  const projects = useMemo(
    () =>
      [...rawProjects].sort((a, b) => {
        if (a.stage === 'completed' && b.stage !== 'completed') return 1;
        if (a.stage !== 'completed' && b.stage === 'completed') return -1;
        return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
      }),
    [rawProjects]
  );

  const pendingTasks = useMemo(() => {
    const items = [];
    for (const p of projects) {
      if (Array.isArray(p.tasks)) {
        for (const t of p.tasks) {
          if (!t?.done && t?.title) {
            items.push({
              ...t,
              projectId: p.id,
              projectTitle: p.title,
            });
          }
        }
      }
    }
    return items;
  }, [projects]);

  const counts = useMemo(() => {
    const now = Date.now();
    let active = 0;
    let testing = 0;
    let overdue = 0;
    let completed = 0;

    for (const p of projects) {
      if (p.stage === 'completed') {
        completed += 1;
      } else {
        active += 1;
        if (p.stage === 'testing') testing += 1;
        if (p.dueDate && new Date(p.dueDate).getTime() < now) overdue += 1;
      }
    }
    return {
      all: projects.length,
      active,
      testing,
      overdue,
      completed,
      pendingTasks: pendingTasks.length,
    };
  }, [projects, pendingTasks.length]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    return projects.filter((p) => {
      if (filterMode === 'active' && p.stage === 'completed') return false;
      if (filterMode === 'testing' && p.stage !== 'testing') return false;
      if (filterMode === 'completed' && p.stage !== 'completed') return false;
      if (
        filterMode === 'overdue' &&
        (p.stage === 'completed' || !p.dueDate || new Date(p.dueDate).getTime() >= now)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.orderCode || '').toLowerCase().includes(q) ||
        (p.packageName || '').toLowerCase().includes(q)
      );
    });
  }, [projects, filterMode, searchQuery]);

  const [selectedId, setSelectedId] = useState(null);
  const selected =
    filteredProjects.find((p) => p.id === selectedId) ||
    filteredProjects[0] ||
    projects.find((p) => p.id === selectedId) ||
    null;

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

  const { items: updates } = useCollection(
    () =>
      selected?.id
        ? query(
            collection(db, 'projects', selected.id, 'updates'),
            orderBy('createdAt', 'desc'),
            limit(20)
          )
        : null,
    [selected?.id]
  );

  // Stage & milestone form state
  const [stage, setStage] = useState('booking_confirmed');
  const [progress, setProgress] = useState(0);
  const [liveUrl, setLiveUrl] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [claiming, setClaiming] = useState(false);

  // Editable project details, client & deadline form state
  const [detailsForm, setDetailsForm] = useState({
    title: '',
    description: '',
    packageName: '',
    dueDate: '',
    customerName: '',
    customerCompany: '',
    customerEmail: '',
    customerPhone: '',
    liveUrl: '',
  });
  const [savingDetails, setSavingDetails] = useState(false);

  // Tasks & QA state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [savingTasks, setSavingTasks] = useState(false);
  const [qaChecks, setQaChecks] = useState({});

  // Document link form state
  const [docLinkTitle, setDocLinkTitle] = useState('');
  const [docLinkUrl, setDocLinkUrl] = useState('');
  const [addingDocLink, setAddingDocLink] = useState(false);

  useEffect(() => {
    if (selected) {
      setStage(selected.stage || 'booking_confirmed');
      setProgress(Number(selected.progress || 0));
      setLiveUrl(selected.liveUrl || '');
      setDetailsForm({
        title: selected.title || '',
        description: selected.description || '',
        packageName: selected.packageName || 'Custom Website',
        dueDate: toDateInputValue(selected.dueDate),
        customerName: selected.customerName || '',
        customerCompany: selected.customerCompany || '',
        customerEmail: selected.customerEmail || '',
        customerPhone: selected.customerPhone || '',
        liveUrl: selected.liveUrl || '',
      });
      setQaChecks(readQaState(selected.id));
    }
  }, [
    selected?.id,
    selected?.stage,
    selected?.progress,
    selected?.liveUrl,
    selected?.title,
    selected?.description,
    selected?.packageName,
    selected?.dueDate,
    selected?.customerName,
    selected?.customerCompany,
    selected?.customerEmail,
    selected?.customerPhone,
  ]);

  const currentIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === selected?.stage)
  );
  const allowedStages = isAdmin
    ? STAGES
    : STAGES.filter((_, idx) => idx === currentIdx || idx === currentIdx + 1);

  const handleStageSelect = (nextStageKey) => {
    setStage(nextStageKey);
    const meta = STAGES.find((s) => s.key === nextStageKey);
    if (meta) setProgress(meta.defaultProgress);
  };

  const handleToggleQa = (itemId) => {
    if (!selected?.id) return;
    setQaChecks((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      try {
        localStorage.setItem(`lml_dev_qa_${selected.id}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleAssignSelf = async () => {
    if (!selected?.id || !uid || !isAdmin) return;
    setClaiming(true);
    try {
      const token = await getToken();
      const res = await assignProjectDeveloper(selected.id, uid, token);
      if (res?.data) upsertProjectState(res.data);
      loadActivities();
      toast.success('Project assigned to your developer queue!');
    } catch (err) {
      toast.error(err.message || 'Unable to assign project.');
    } finally {
      setClaiming(false);
    }
  };

  const handleStageUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const token = await getToken();
      const res = await updateProjectStage(
        selected.id,
        { stage, progress: Number(progress), liveUrl: liveUrl.trim(), message: message.trim() },
        token
      );
      if (res?.data) upsertProjectState(res.data);
      loadActivities();
      toast.success('Progress & milestone updated!');
      setMessage('');
    } catch (err) {
      toast.error(err.message || 'Unable to update stage.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!selected) return;
    if (!detailsForm.title.trim() || !detailsForm.customerName.trim()) {
      toast.error('Project name and client name are required.');
      return;
    }
    setSavingDetails(true);
    try {
      const token = await getToken();
      const res = await updateProjectDetails(
        selected.id,
        {
          title: detailsForm.title.trim(),
          description: detailsForm.description.trim(),
          packageName: detailsForm.packageName.trim() || 'Custom Website',
          dueDate: detailsForm.dueDate ? `${detailsForm.dueDate}T18:00:00.000Z` : null,
          customerName: detailsForm.customerName.trim(),
          customerCompany: detailsForm.customerCompany.trim(),
          customerEmail: detailsForm.customerEmail.trim(),
          customerPhone: detailsForm.customerPhone.trim(),
          liveUrl: detailsForm.liveUrl.trim(),
        },
        token
      );
      if (res?.data) upsertProjectState(res.data);
      loadActivities();
      toast.success('Project details, deadline & client info saved!');
    } catch (err) {
      toast.error(err.message || 'Unable to save project details.');
    } finally {
      setSavingDetails(false);
    }
  };

  const saveTasksList = async (projectId, nextTasks, activityNote) => {
    setSavingTasks(true);
    try {
      const token = await getToken();
      const res = await updateProjectDetails(
        projectId,
        { tasks: nextTasks, activityNote },
        token
      );
      if (res?.data) upsertProjectState(res.data);
      loadActivities();
    } catch (err) {
      toast.error(err.message || 'Unable to update tasks.');
    } finally {
      setSavingTasks(false);
    }
  };

  const handleAddProjectTask = async (projectId, titleText) => {
    const clean = String(titleText || '').trim();
    if (!clean) return;
    const targetProject = projects.find((p) => p.id === projectId);
    const existing = Array.isArray(targetProject?.tasks) ? targetProject.tasks : [];
    const nextTasks = [
      ...existing,
      { id: `task-${Date.now()}`, title: clean, done: false, createdAt: new Date().toISOString() },
    ];
    await saveTasksList(projectId, nextTasks, `Added task: "${clean}"`);
    toast.success('Task added.');
  };

  const handleToggleProjectTask = async (projectId, taskId) => {
    const targetProject = projects.find((p) => p.id === projectId);
    const existing = Array.isArray(targetProject?.tasks) ? targetProject.tasks : [];
    let toggledTitle = '';
    let nextDone = false;
    const nextTasks = existing.map((t) => {
      if (t.id !== taskId) return t;
      nextDone = !t.done;
      toggledTitle = t.title;
      return { ...t, done: nextDone };
    });
    await saveTasksList(
      projectId,
      nextTasks,
      toggledTitle ? `${nextDone ? 'Completed' : 'Reopened'} task: "${toggledTitle}"` : undefined
    );
  };

  const handleDeleteProjectTask = async (projectId, taskId) => {
    const targetProject = projects.find((p) => p.id === projectId);
    const existing = Array.isArray(targetProject?.tasks) ? targetProject.tasks : [];
    const nextTasks = existing.filter((t) => t.id !== taskId);
    await saveTasksList(projectId, nextTasks, 'Removed a project task.');
  };

  const handleAddStarterTasks = async (projectId) => {
    const nextTasks = DEFAULT_STARTER_TASKS.map((t, idx) => ({
      id: `task-${Date.now()}-${idx}`,
      title: t,
      done: false,
      createdAt: new Date().toISOString(),
    }));
    await saveTasksList(projectId, nextTasks, 'Added starter build checklist tasks.');
    toast.success('Starter tasks added!');
  };

  const handleAddDocumentLink = async (e) => {
    e.preventDefault();
    if (!selected?.id || !docLinkTitle.trim() || !docLinkUrl.trim()) {
      toast.error('Please enter both a Document Title and URL.');
      return;
    }
    setAddingDocLink(true);
    try {
      const token = await getToken();
      await attachProjectDocumentLink(
        {
          projectId: selected.id,
          title: docLinkTitle.trim(),
          url: docLinkUrl.trim(),
          kind: 'document_link',
        },
        token
      );
      setDocLinkTitle('');
      setDocLinkUrl('');
      loadActivities();
      toast.success('Document link attached!');
    } catch (err) {
      toast.error(err.message || 'Unable to attach document link.');
    } finally {
      setAddingDocLink(false);
    }
  };

  const handleDownload = async (file) => {
    if (file?.storageMode === 'external' && file?.url) {
      window.open(file.url, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const token = await getToken();
      const res = await getPrivateFileDownloadUrl(selected.id, file.id, token);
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

  const handleOpenProjectInManager = (projectId = null, tab = 'build') => {
    if (projectId) setSelectedId(projectId);
    setWorkspaceTab(tab);
    setActiveView('projects');
  };

  const handleProjectCreated = (createdProj) => {
    upsertProjectState(createdProj);
    setSelectedId(createdProj.id);
    setActiveView('projects');
    setWorkspaceTab('build');
    loadActivities();
  };

  const selectedTasks = Array.isArray(selected?.tasks) ? selected.tasks : [];
  const selectedOpenTasksCount = selectedTasks.filter((t) => !t.done).length;
  const qaCompletedCount = QA_CHECKLIST_ITEMS.filter((item) => qaChecks[item.id]).length;
  const selectedDue = selected ? getDueBadgeInfo(selected.dueDate, selected.stage) : null;

  return (
    <DeveloperShell
      title={activeView === 'dashboard' ? 'Developer Dashboard' : 'Project Management'}
      activeView={activeView}
      onSelectView={setActiveView}
      activeFilter={filterMode}
      onSelectFilter={setFilterMode}
      counts={counts}
      activeTab={workspaceTab}
      onSelectTab={setWorkspaceTab}
      onOpenCreateProject={() => setCreateOpen(true)}
    >
      {/* Top 4 Dashboard Metric Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total projects',
            value: counts.all,
            sub: `${counts.testing} in QA testing`,
            icon: FolderGit2,
            accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
            onClick: () => {
              setFilterMode('all');
              setActiveView('projects');
            },
          },
          {
            label: 'Active projects',
            value: counts.active,
            sub: counts.overdue > 0 ? `${counts.overdue} overdue alert` : 'In active delivery',
            icon: Code2,
            accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
            onClick: () => {
              setFilterMode('active');
              setActiveView('projects');
            },
          },
          {
            label: 'Completed projects',
            value: counts.completed,
            sub: 'Shipped to clients',
            icon: Rocket,
            accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
            valueTone: 'text-emerald-400',
            onClick: () => {
              setFilterMode('completed');
              setActiveView('projects');
            },
          },
          {
            label: 'Pending tasks',
            value: counts.pendingTasks,
            sub: counts.pendingTasks > 0 ? 'Tasks awaiting completion' : 'All tasks completed',
            icon: ClipboardList,
            accent:
              counts.pendingTasks > 0
                ? 'text-amber-400 bg-amber-500/15 border-amber-500/30'
                : 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
            valueTone: counts.pendingTasks > 0 ? 'text-amber-300' : 'text-emerald-400',
            onClick: () => {
              if (activeView === 'projects') {
                setWorkspaceTab('spec');
              } else {
                setActiveView('dashboard');
              }
            },
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="dev-card rounded-2xl p-4 sm:p-5 text-left transition hover:border-cyan-500/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${card.accent}`}
                >
                  <Icon size={15} />
                </span>
              </div>
              <p
                className={`mt-2 font-heading text-2xl font-bold ${
                  card.valueTone || 'text-white'
                }`}
              >
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl border border-slate-800 bg-slate-900/60 animate-pulse" />
      ) : activeView === 'dashboard' ? (
        <DeveloperOverviewPanel
          projects={projects}
          pendingTasks={pendingTasks}
          activities={activities}
          activitiesLoading={activitiesLoading}
          getDueBadgeInfo={getDueBadgeInfo}
          onOpenCreateProject={() => setCreateOpen(true)}
          onOpenProject={handleOpenProjectInManager}
          onToggleTask={handleToggleProjectTask}
          onAddQuickTask={handleAddProjectTask}
        />
      ) : projects.length === 0 ? (
        <div className="dev-card rounded-2xl p-10 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Terminal size={26} />
          </div>
          <h2 className="font-heading text-lg font-bold text-white">No Projects Yet</h2>
          <p className="mx-auto max-w-md text-xs text-slate-400 leading-relaxed">
            Create your first tracked project directly below with project description, status,
            client details, deadline, and document uploads.
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="dev-btn-primary inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 text-xs"
            >
              <FolderPlus size={15} />
              <span>Create New Project</span>
            </button>
            {isAdmin && adminScope === 'assigned' && (
              <button
                type="button"
                onClick={() => setAdminScope('all')}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 hover:border-cyan-500/40"
              >
                Show All Projects
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Pane: Project Queue */}
          <div className="min-w-0 lg:col-span-4 space-y-3">
            <div className="dev-card rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Projects ({filteredProjects.length})
                </h2>
                <div className="flex items-center gap-2">
                  {isAdmin && (
                    <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setAdminScope('all')}
                        className={`rounded-md px-2 py-1 font-medium transition ${
                          adminScope === 'all' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400'
                        }`}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdminScope('assigned')}
                        className={`rounded-md px-2 py-1 font-medium transition ${
                          adminScope === 'assigned' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400'
                        }`}
                      >
                        Mine
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                  >
                    <Plus size={12} />
                    <span>New</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search project, description, client..."
                  className="min-h-[38px] w-full rounded-xl border border-slate-800 bg-slate-950/90 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'testing', label: 'QA' },
                  { id: 'overdue', label: 'Overdue' },
                  { id: 'completed', label: 'Completed' },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilterMode(pill.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      filterMode === pill.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-0.5">
              {filteredProjects.length === 0 ? (
                <div className="dev-card rounded-2xl p-6 text-center text-xs text-slate-400">
                  No projects match this filter.
                </div>
              ) : (
                filteredProjects.map((p) => {
                  const isSelected = selected?.id === p.id;
                  const dueInfo = getDueBadgeInfo(p.dueDate, p.stage);
                  const openCount = Array.isArray(p.tasks)
                    ? p.tasks.filter((t) => !t.done).length
                    : 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className={`dev-card w-full rounded-2xl p-4 text-left transition-all ${
                        isSelected ? 'dev-card-active' : 'hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] font-semibold text-cyan-400 truncate">
                          {p.orderCode || p.id}
                        </span>
                        <span className="font-mono text-xs font-bold text-white">
                          {Number(p.progress || 0)}%
                        </span>
                      </div>
                      <p className="font-heading text-sm font-bold text-white line-clamp-1">
                        {p.title}
                      </p>
                      {p.description && (
                        <p className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                          {p.description}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-400 truncate">
                        {p.customerName} • {openCount} pending tasks
                      </p>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, Number(p.progress || 0)))}%` }}
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px]">
                        <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono uppercase text-slate-300">
                          {p.stage?.replace(/_/g, ' ')}
                        </span>
                        <span className={`rounded-md border px-2 py-0.5 font-semibold ${dueInfo.tone}`}>
                          {dueInfo.text}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pane: Selected Project Engineering & Management Deck */}
          {selected && (
            <div className="min-w-0 lg:col-span-8 space-y-5">
              {/* Project Hero + 5-Stage Pipeline */}
              <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                        {selected.id}
                      </span>
                      <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {selected.packageName || 'Custom'}
                      </span>
                      {selectedDue && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${selectedDue.tone}`}
                        >
                          <Clock size={11} />
                          <span>{selectedDue.text}</span>
                        </span>
                      )}
                    </div>
                    <h2 className="font-heading text-lg sm:text-xl font-bold text-white">
                      {selected.title}
                    </h2>
                    {selected.description && (
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {selected.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <User size={12} className="text-cyan-400" />
                        Client: <strong className="text-slate-200">{selected.customerName}</strong>
                        {selected.customerCompany ? ` (${selected.customerCompany})` : ''}
                      </span>
                      {selected.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-cyan-400" />
                          Deadline: {formatIST(selected.dueDate, { timeStyle: undefined })}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && !selected.developerId && (
                      <button
                        type="button"
                        disabled={claiming}
                        onClick={handleAssignSelf}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 text-xs font-semibold text-amber-300 hover:bg-amber-400/20"
                      >
                        <UserCheck size={14} />
                        <span>{claiming ? 'Assigning...' : 'Assign to Me'}</span>
                      </button>
                    )}
                    {selected.liveUrl && (
                      <a
                        href={selected.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Globe size={14} />
                        <span>Live Preview</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                    <Link
                      to={`/dashboard/projects/${selected.id}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 hover:border-cyan-500/40"
                    >
                      <span>Client View</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>
                </div>

                {/* 5-Stage Visual Build Pipeline */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-3">
                    <span>PROGRESS TRACKING</span>
                    <span className="text-cyan-400 font-bold">{Number(selected.progress || 0)}%</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {STAGES.map((st, idx) => {
                      const done = idx < currentIdx || selected.stage === 'completed';
                      const current = idx === currentIdx && selected.stage !== 'completed';
                      return (
                        <div key={st.key} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              done
                                ? 'bg-emerald-400'
                                : current
                                  ? 'bg-cyan-400 animate-pulse'
                                  : 'bg-slate-800'
                            }`}
                          />
                          <p
                            className={`text-[10px] sm:text-[11px] font-medium truncate ${
                              done
                                ? 'text-emerald-300'
                                : current
                                  ? 'text-cyan-300 font-bold'
                                  : 'text-slate-500'
                            }`}
                          >
                            {done ? '✓ ' : ''}
                            {st.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Workspace Section Tabs */}
                <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
                  {[
                    { id: 'build', label: 'Progress & Details', icon: Terminal },
                    {
                      id: 'spec',
                      label: `Tasks & Client Spec (${selectedOpenTasksCount} open)`,
                      icon: ClipboardList,
                    },
                    { id: 'files', label: `Files & Docs (${files.length})`, icon: FileCode2 },
                    { id: 'chat', label: 'Client Chat', icon: MessageSquare },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = workspaceTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setWorkspaceTab(tab.id)}
                        className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition ${
                          active
                            ? 'dev-btn-primary'
                            : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB 1: Progress Tracking + Project Details/Client/Deadline Editor + Activity */}
              {workspaceTab === 'build' && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleStageUpdate}
                    className="dev-card rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                        <Layers size={17} className="text-cyan-400" />
                        <span>Project Status &amp; Progress Tracking</span>
                      </h3>
                      <span className="font-mono text-[11px] text-slate-400">
                        {isAdmin ? 'Admin: any status' : 'Dev: +1 status step'}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="dev-stage"
                          className="block text-xs font-medium text-slate-300 mb-1.5"
                        >
                          Project Status
                        </label>
                        <select
                          id="dev-stage"
                          value={stage}
                          onChange={(e) => handleStageSelect(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                        >
                          {allowedStages.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.fullLabel} ({s.defaultProgress}%)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="dev-progress"
                            className="text-xs font-medium text-slate-300"
                          >
                            Completion Progress
                          </label>
                          <span className="font-mono text-xs font-bold text-cyan-400">
                            {progress}%
                          </span>
                        </div>
                        <input
                          id="dev-progress"
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          value={progress}
                          onChange={(e) => setProgress(Number(e.target.value))}
                          className="w-full accent-cyan-400 mt-1"
                        />
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {[0, 25, 50, 80, 100].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setProgress(val)}
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold border ${
                                progress === val
                                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-300'
                                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                              }`}
                            >
                              {val}%
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="dev-live"
                        className="block text-xs font-medium text-slate-300 mb-1.5"
                      >
                        Staging / Live Production URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="dev-live"
                          type="url"
                          placeholder="https://preview.loganathanm.in"
                          value={liveUrl}
                          onChange={(e) => setLiveUrl(e.target.value)}
                          className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                        {liveUrl && (
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-semibold text-cyan-300 hover:border-cyan-500/50"
                          >
                            <ExternalLink size={14} />
                            <span>Open</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label htmlFor="dev-msg" className="text-xs font-medium text-slate-300">
                          Release / Progress Note (Visible to Client)
                        </label>
                        <span className="font-mono text-[10px] text-slate-500">
                          Quick presets:
                        </span>
                      </div>
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {COMMIT_NOTE_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setMessage(preset)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
                          >
                            <Sparkles size={11} className="text-cyan-400" />
                            <span>{preset}</span>
                          </button>
                        ))}
                      </div>
                      <textarea
                        id="dev-msg"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Describe what was built, fixed, or deployed in this milestone..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="dev-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm disabled:opacity-60"
                    >
                      <Send size={15} />
                      <span>{saving ? 'Publishing...' : 'Publish Milestone Update'}</span>
                    </button>
                  </form>

                  {/* Editable Project Name, Description, Deadline & Client Details */}
                  <form
                    onSubmit={handleSaveDetails}
                    className="dev-card rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                        <FolderKanban size={17} className="text-cyan-400" />
                        <span>Project Details, Deadline &amp; Client Info</span>
                      </h3>
                      <span className="font-mono text-[10px] text-slate-500">
                        Syncs with client &amp; admin
                      </span>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Project Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={detailsForm.title}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, title: e.target.value }))
                          }
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Project Description
                        </label>
                        <textarea
                          rows={3}
                          value={detailsForm.description}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="Outline deliverables, tech stack, integrations, and key requirements..."
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                          <Calendar size={12} className="text-cyan-400" />
                          Project Deadline
                        </label>
                        <input
                          type="date"
                          value={detailsForm.dueDate}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, dueDate: e.target.value }))
                          }
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Package / Scope
                        </label>
                        <input
                          type="text"
                          value={detailsForm.packageName}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, packageName: e.target.value }))
                          }
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Client Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={detailsForm.customerName}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, customerName: e.target.value }))
                          }
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Client Company
                        </label>
                        <input
                          type="text"
                          value={detailsForm.customerCompany}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, customerCompany: e.target.value }))
                          }
                          placeholder="Company or brand"
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Client Email
                        </label>
                        <input
                          type="email"
                          value={detailsForm.customerEmail}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, customerEmail: e.target.value }))
                          }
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
                          value={detailsForm.customerPhone}
                          onChange={(e) =>
                            setDetailsForm((prev) => ({ ...prev, customerPhone: e.target.value }))
                          }
                          placeholder="+91 ..."
                          className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingDetails}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-60"
                    >
                      <Save size={14} />
                      <span>{savingDetails ? 'Saving...' : 'Save Project Details'}</span>
                    </button>
                  </form>

                  {/* Real-time Milestone Activity Stream */}
                  <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-3">
                    <h3 className="font-heading text-sm font-bold text-white flex items-center gap-2">
                      <Activity size={16} className="text-emerald-400" />
                      <span>Project Activity Feed ({updates.length})</span>
                    </h3>
                    {updates.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No milestone updates posted yet. Publish your first update above.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {updates.map((upd) => (
                          <li
                            key={upd.id}
                            className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-cyan-300">
                                {upd.authorName || 'System'}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500">
                                {upd.createdAt ? formatIST(upd.createdAt) : 'Just now'}
                              </span>
                            </div>
                            <p className="text-slate-200 leading-relaxed">{upd.message}</p>
                            {upd.stage && (
                              <span className="inline-block rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                                {upd.stage.replace(/_/g, ' ')} • {upd.progress ?? 0}%
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: Project Tasks, Client Details & Pre-Launch QA Checklist */}
              {workspaceTab === 'spec' && (
                <div className="space-y-5">
                  {/* Interactive Project Tasks */}
                  <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                        <ClipboardList size={17} className="text-amber-400" />
                        <span>Project Tasks &amp; Pending Items</span>
                      </h3>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                        {selectedOpenTasksCount} pending / {selectedTasks.length} total
                      </span>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newTaskTitle.trim()) return;
                        const text = newTaskTitle.trim();
                        setNewTaskTitle('');
                        await handleAddProjectTask(selected.id, text);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Add a task (e.g. Setup Razorpay checkout webhook)..."
                        className="min-h-[42px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-xs text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={savingTasks || !newTaskTitle.trim()}
                        className="dev-btn-primary inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs disabled:opacity-50"
                      >
                        <Plus size={14} />
                        <span>Add Task</span>
                      </button>
                    </form>

                    {selectedTasks.length === 0 ? (
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-5 text-center space-y-2.5">
                        <p className="text-xs text-slate-400">
                          No tasks added for this project yet.
                        </p>
                        <button
                          type="button"
                          disabled={savingTasks}
                          onClick={() => handleAddStarterTasks(selected.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                        >
                          <Sparkles size={13} />
                          <span>Add Starter Tasks</span>
                        </button>
                      </div>
                    ) : (
                      <ul className="space-y-2">
                        {selectedTasks.map((task) => (
                          <li
                            key={task.id}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${
                              task.done
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                                : 'border-slate-800 bg-slate-950/70 text-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={savingTasks}
                              onClick={() => handleToggleProjectTask(selected.id, task.id)}
                              className="flex flex-1 items-center gap-3 text-left min-w-0"
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  task.done
                                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                    : 'border-slate-600 bg-slate-900'
                                }`}
                              >
                                {task.done && <Check size={13} />}
                              </span>
                              <span className={`truncate ${task.done ? 'line-through opacity-80' : ''}`}>
                                {task.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={savingTasks}
                              onClick={() => handleDeleteProjectTask(selected.id, task.id)}
                              aria-label="Delete task"
                              className="rounded-lg border border-red-500/20 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20 shrink-0"
                            >
                              <Trash2 size={12} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Client Details & Brief */}
                  <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-4">
                    <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                      <Code2 size={17} className="text-cyan-400" />
                      <span>Client Details &amp; Technical Brief</span>
                    </h3>
                    <dl className="grid gap-4 sm:grid-cols-2 text-xs">
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Client / Brand
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-100">
                          {selected.requirements?.businessName || selected.customerName || '-'}
                          {selected.customerCompany ? ` • ${selected.customerCompany}` : ''}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Project Deadline
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-100">
                          {selected.dueDate
                            ? formatIST(selected.dueDate, { timeStyle: undefined })
                            : 'Not set'}
                        </dd>
                      </div>
                      <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Client Contact Info
                        </dt>
                        <dd className="mt-1 font-mono text-xs text-cyan-300">
                          {[selected.customerEmail, selected.customerPhone].filter(Boolean).join(' • ') ||
                            'No email or phone added yet (edit in Progress & Details tab).'}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Pages Needed
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-100">
                          {selected.requirements?.pagesNeeded || '-'}
                        </dd>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 min-w-0">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Colors &amp; References
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-100 break-words">
                          {selected.requirements?.colorPreferences || '-'}{' '}
                          {selected.requirements?.referenceUrls
                            ? `• ${selected.requirements.referenceUrls}`
                            : ''}
                        </dd>
                      </div>
                      {Array.isArray(selected.addons) && selected.addons.length > 0 && (
                        <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                          <dt className="font-mono text-[10px] uppercase text-slate-500 mb-1.5">
                            Selected Add-ons
                          </dt>
                          <dd className="flex flex-wrap gap-1.5">
                            {selected.addons.map((addon, idx) => (
                              <span
                                key={idx}
                                className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200"
                              >
                                {typeof addon === 'string' ? addon : addon.title || addon.slug}
                              </span>
                            ))}
                          </dd>
                        </div>
                      )}
                      <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <dt className="font-mono text-[10px] uppercase text-slate-500">
                          Project Description / Notes
                        </dt>
                        <dd className="mt-1 text-slate-200 leading-relaxed">
                          {selected.description ||
                            selected.requirements?.notes ||
                            'No extra description provided.'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Pre-Launch QA Checklist */}
                  <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                        <ClipboardCheck size={17} className="text-emerald-400" />
                        <span>Pre-Launch Developer QA Checklist</span>
                      </h3>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                        {qaCompletedCount}/{QA_CHECKLIST_ITEMS.length} passed
                      </span>
                    </div>
                    <div className="space-y-2">
                      {QA_CHECKLIST_ITEMS.map((item) => {
                        const checked = Boolean(qaChecks[item.id]);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleToggleQa(item.id)}
                            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs transition ${
                              checked
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                checked
                                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                  : 'border-slate-600 bg-slate-900'
                              }`}
                            >
                              {checked && <Check size={13} />}
                            </span>
                            <span className={checked ? 'line-through opacity-85' : ''}>
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Files & Document Uploads */}
              {workspaceTab === 'files' && (
                <div className="dev-card rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-white flex items-center gap-2">
                      <FileCode2 size={17} className="text-cyan-400" />
                      <span>Files &amp; Document Uploads</span>
                    </h3>
                    <span className="font-mono text-[11px] text-slate-400">
                      Private access • team &amp; client
                    </span>
                  </div>

                  <FileUploader
                    purpose="project_deliverable"
                    targetId={selected.id}
                    theme="dark"
                    label="Upload Project File or Document (PDF, DOCX, XLSX, ZIP, Figma, Images)"
                    helperText="Drag & drop or click to upload deliverables, proposals, contracts, or ZIP builds."
                    onUploaded={() => loadActivities()}
                  />

                  {/* Attach Document Link */}
                  <form
                    onSubmit={handleAddDocumentLink}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                  >
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Link2 size={13} className="text-cyan-400" />
                      <span>Or Attach External Document / Repo URL</span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        value={docLinkTitle}
                        onChange={(e) => setDocLinkTitle(e.target.value)}
                        placeholder="Doc title (e.g. Figma Prototype)"
                        className="min-h-[38px] sm:col-span-5 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                      <input
                        type="url"
                        value={docLinkUrl}
                        onChange={(e) => setDocLinkUrl(e.target.value)}
                        placeholder="https://figma.com/... or https://docs.google.com/..."
                        className="min-h-[38px] sm:col-span-5 rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono text-xs text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={addingDocLink}
                        className="min-h-[38px] sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-50"
                      >
                        <Plus size={14} />
                        <span>{addingDocLink ? 'Saving' : 'Attach'}</span>
                      </button>
                    </div>
                  </form>

                  {files.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs text-slate-400">
                      No project files or documents uploaded yet.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {files.map((f) => {
                        const canDelete = isAdmin || f.uploadedBy === uid;
                        const isLink = f.storageMode === 'external' || f.kind === 'document_link';
                        return (
                          <li
                            key={f.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs"
                          >
                            <div className="min-w-0 flex items-center gap-2.5">
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase shrink-0 ${
                                  isLink
                                    ? 'border-violet-500/30 bg-violet-500/10 text-violet-300'
                                    : f.kind === 'deliverable'
                                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                      : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                                }`}
                              >
                                {isLink ? 'link' : f.format || f.kind || 'file'}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-100">{f.name}</p>
                                <p className="font-mono text-[10px] text-slate-500">
                                  {isLink ? f.url : formatFileSize(f.bytes)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDownload(f)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-medium text-cyan-300 hover:border-cyan-500/50"
                              >
                                {isLink ? <ExternalLink size={13} /> : <Download size={13} />}
                                <span>{isLink ? 'Open Link' : 'Download'}</span>
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFile(f.id)}
                                  aria-label="Delete file"
                                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {/* TAB 4: Real-time Client Chat */}
              {workspaceTab === 'chat' && <ProjectChat projectId={selected.id} theme="dark" />}
            </div>
          )}
        </div>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleProjectCreated}
        getToken={getToken}
      />
    </DeveloperShell>
  );
}

import {
  Check,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { useSettings } from '../../../context/SettingsContext';
import { deleteAdminInquiry, updateAdminInquiry } from '../../../services/api';
import { formatIST } from '../../../utils/format';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

function buildWaHref(phone, name, brand) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hi ${name || 'there'}, thank you for reaching out to ${brand}! How can we help with your website project?`;
  return full
    ? `https://wa.me/${full}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export default function AdminInquiriesPanel({
  inquiries = [],
  newInquiryIds = new Set(),
  onClearNew,
  realtimeError = null,
  onInquiriesChange,
  onCreateInvoice,
  canManage = true,
}) {
  const { getToken } = useAuth();
  const site = useSettings('site');
  const brand = site?.brand || 'Loga ML';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const sorted = useMemo(
    () =>
      [...inquiries].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      ),
    [inquiries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter((item) => {
      const effectiveStatus = item.status || 'new';
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.email?.toLowerCase().includes(q) ||
        item.phone?.toLowerCase().includes(q) ||
        item.message?.toLowerCase().includes(q)
      );
    });
  }, [sorted, search, statusFilter]);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    try {
      const token = await getToken();
      await updateAdminInquiry(id, { status: nextStatus }, token);
      onInquiriesChange?.((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status: nextStatus } : row))
      );
      toast.success(`Inquiry marked ${nextStatus.replace('_', ' ')}`);
    } catch (err) {
      toast.error(err.message || 'Unable to update status.');
    } finally {
      setBusyId('');
    }
  };

  const handleSaveNote = async (id) => {
    const adminNote = noteDrafts[id] ?? '';
    setBusyId(id);
    try {
      const token = await getToken();
      await updateAdminInquiry(id, { adminNote }, token);
      onInquiriesChange?.((prev) =>
        prev.map((row) => (row.id === id ? { ...row, adminNote } : row))
      );
      toast.success('Admin note saved!');
    } catch (err) {
      toast.error(err.message || 'Unable to save note.');
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const token = await getToken();
      await deleteAdminInquiry(deleteTarget.id, token);
      onInquiriesChange?.((prev) => prev.filter((row) => row.id !== deleteTarget.id));
      toast.success('Inquiry deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Unable to delete inquiry.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 sm:space-y-5 overflow-hidden">
      {/* Live Sync Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-blue-200 bg-white px-4 py-3 sm:px-5 sm:py-3.5 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
              realtimeError
                ? 'bg-amber-50 text-amber-800'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                realtimeError ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
              }`}
            />
            <span>{realtimeError ? 'Auto-syncing (10s)' : 'Live Real-Time Sync Active'}</span>
          </span>
          <span className="text-slate-600">
            Showing <strong className="text-slate-900">{filtered.length}</strong> of{' '}
            {inquiries.length} contact form messages
          </span>
        </div>

        {newInquiryIds.size > 0 && (
          <button
            type="button"
            onClick={onClearNew}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Clear NEW badges ({newInquiryIds.size})
          </button>
        )}
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, email, phone, or message..."
            className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-white pl-10 pr-4 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {['all', 'new', 'in_progress', 'replied', 'archived'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white font-semibold shadow-sm'
                  : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Inquiries Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
          No contact inquiries match this filter yet. Messages submitted on <strong>/contact</strong> appear here in real time.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const effectiveStatus = item.status || 'new';
            const isNewLive = newInquiryIds.has(item.id);
            const noteValue =
              noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : item.adminNote || '';
            const emailSubject = encodeURIComponent(`Re: Your inquiry at ${brand}`);
            const emailBody = encodeURIComponent(
              `Hi ${item.name},\n\nThank you for reaching out to ${brand}!\n\nRegarding your message:\n"${item.message}"\n\nBest regards,\n${site?.owner || 'Loganathan M'}`
            );

            return (
              <div
                key={item.id}
                className={`card-luxury w-full min-w-0 overflow-hidden p-4 sm:p-5 space-y-3.5 sm:space-y-4 ${
                  isNewLive ? 'ring-2 ring-emerald-500/40 border-emerald-400' : ''
                }`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between min-w-0">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {isNewLive && (
                        <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          NEW
                        </span>
                      )}
                      <span className="font-heading text-sm font-bold text-slate-900 break-words [overflow-wrap:anywhere]">
                        {item.name}
                      </span>
                      <StatusBadge status={effectiveStatus} />
                      <span className="text-xs text-slate-500">
                        {formatIST(item.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 min-w-0">
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex min-w-0 max-w-full items-center gap-1 hover:text-blue-600"
                      >
                        <Mail size={13} className="text-blue-600 shrink-0" />
                        <span className="truncate [overflow-wrap:anywhere]">{item.email}</span>
                      </a>
                      <a
                        href={`tel:${item.phone}`}
                        className="inline-flex items-center gap-1 font-medium text-slate-800 hover:text-blue-600 shrink-0"
                      >
                        <Phone size={13} className="text-blue-600 shrink-0" />
                        <span>{item.phone}</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={buildWaHref(item.phone, item.name, brand)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-btn border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`mailto:${item.email}?subject=${emailSubject}&body=${emailBody}`}
                      className="btn-gold-outline min-h-[36px] px-3 py-1 text-xs gap-1"
                    >
                      <Mail size={13} />
                      <span>Email</span>
                    </a>

                    {onCreateInvoice && canManage && (
                      <button
                        type="button"
                        onClick={() => onCreateInvoice(item)}
                        className="btn-gold-outline min-h-[36px] px-3 py-1 text-xs gap-1"
                      >
                        <FileText size={13} />
                        <span>Invoice</span>
                      </button>
                    )}

                    <select
                      aria-label={`Status for inquiry from ${item.name}`}
                      disabled={busyId === item.id}
                      value={effectiveStatus}
                      onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      className="min-h-[36px] rounded-btn border border-blue-200 bg-slate-50 px-2.5 text-xs text-slate-900"
                    >
                      <option value="new">new</option>
                      <option value="in_progress">in progress</option>
                      <option value="replied">replied</option>
                      <option value="archived">archived</option>
                    </select>

                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete inquiry from ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Message Body */}
                <div className="w-full min-w-0 rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  {item.message}
                </div>

                {/* Internal Admin Note */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Add private follow-up note (only visible to admins)..."
                    className="min-h-[36px] flex-1 rounded-btn border border-blue-100 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  {noteDrafts[item.id] !== undefined &&
                    noteDrafts[item.id] !== (item.adminNote || '') && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleSaveNote(item.id)}
                        className="btn-gold min-h-[36px] px-3 py-1 text-xs gap-1 shrink-0"
                      >
                        <Check size={13} />
                        <span>Save Note</span>
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title={`Delete inquiry from ${deleteTarget?.name || ''}?`}
        description="This permanently deletes this contact message from Firestore."
        confirmLabel="Delete Message"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

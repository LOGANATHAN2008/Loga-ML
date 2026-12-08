import { Eye, History, RotateCcw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SETTINGS_PREVIEW_KEY, publishLocalSettingsUpdate } from '../../../context/SettingsContext';
import ConfirmDialog from './ConfirmDialog';
import HistoryDrawer from './HistoryDrawer';

export default function SettingsEditorFrame({
  docId,
  title,
  description,
  dirty = false,
  saving = false,
  draftValue = null,
  previewPath = '/',
  onSave,
  onReset,
  onRestored,
  children,
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const handlePreview = () => {
    try {
      const existingRaw = localStorage.getItem(SETTINGS_PREVIEW_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      localStorage.setItem(
        SETTINGS_PREVIEW_KEY,
        JSON.stringify({ ...existing, [docId]: draftValue })
      );
    } catch {
      // ignore storage errors
    }
    const cleanPath = previewPath.startsWith('/') ? previewPath : `/${previewPath}`;
    const sep = cleanPath.includes('?') ? '&' : '?';
    window.open(`${cleanPath}${sep}preview=1`, '_blank', 'noopener,noreferrer');
  };

  const confirmReset = async () => {
    setResetting(true);
    try {
      await onReset();
      setResetOpen(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-lg font-bold text-slate-900">{title}</h2>
            {dirty && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Unsaved changes
              </span>
            )}
          </div>
          {description && <p className="mt-0.5 text-xs text-slate-600">{description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
          >
            <History size={14} />
            <span>History</span>
          </button>
          <button
            type="button"
            onClick={handlePreview}
            className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={saving || !dirty}
            onClick={onSave}
            className="btn-gold min-h-[38px] px-4 py-1.5 text-xs gap-1.5 disabled:opacity-50"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {children}

      <HistoryDrawer
        open={historyOpen}
        docId={docId}
        onClose={() => setHistoryOpen(false)}
        onRestored={(data) => {
          publishLocalSettingsUpdate(docId, data);
          onRestored?.(data);
        }}
      />

      <ConfirmDialog
        open={resetOpen}
        danger
        title={`Reset ${title} to defaults?`}
        description="This reverts every value in this section back to the built-in Loga ML defaults (a backup snapshot will still be kept in History)."
        confirmLabel="Reset to Default"
        loading={resetting}
        onConfirm={confirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}

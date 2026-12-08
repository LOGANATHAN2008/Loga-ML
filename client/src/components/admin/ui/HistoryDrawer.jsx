import { History, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { fetchAdminSettingsHistory, restoreAdminSettingsVersion } from '../../../services/api';
import { formatIST } from '../../../utils/format';

function computeTopDiffKeys(before = {}, after = {}) {
  const keys = Array.from(new Set([...Object.keys(before || {}), ...Object.keys(after || {})]));
  return keys.filter((k) => JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k]));
}

export default function HistoryDrawer({ open, docId, onClose, onRestored }) {
  const { getToken } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (!open || !docId) return;
    let active = true;
    setLoading(true);
    getToken()
      .then((token) => fetchAdminSettingsHistory(docId, token))
      .then((res) => {
        if (active) setItems(res.data || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Unable to load version history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, docId, getToken]);

  if (!open) return null;

  const handleRestore = async (historyId) => {
    setRestoringId(historyId);
    try {
      const token = await getToken();
      const res = await restoreAdminSettingsVersion(docId, historyId, token);
      toast.success('Settings restored cleanly!');
      onRestored(res.data);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Restore failed.');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-blue-200">
        <div className="flex items-center justify-between border-b border-blue-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <History size={18} className="text-blue-600" />
            <div>
              <h2 id="history-drawer-title" className="font-heading text-base font-bold text-slate-900">
                Change History
              </h2>
              <p className="text-[11px] text-slate-500">settings/{docId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-blue-50 animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No saved versions recorded yet for this settings section.
            </p>
          ) : (
            items.map((ver) => {
              const changedKeys = computeTopDiffKeys(ver.before, ver.after);
              const isExpanded = expandedId === ver.id;

              return (
                <div
                  key={ver.id}
                  className="rounded-xl border border-blue-200 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {ver.changedByName || 'Admin'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {ver.changedAt ? formatIST(ver.changedAt) : '-'}
                      </p>
                      {ver.note && (
                        <span className="mt-1 inline-block rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                          {ver.note}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={restoringId === ver.id}
                      onClick={() => handleRestore(ver.id)}
                      className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs gap-1.5"
                    >
                      <RotateCcw size={13} />
                      <span>{restoringId === ver.id ? 'Restoring...' : 'Restore'}</span>
                    </button>
                  </div>

                  {changedKeys.length > 0 && (
                    <p className="text-[11px] text-slate-600">
                      Changed fields:{' '}
                      <span className="font-mono text-blue-700">{changedKeys.join(', ')}</span>
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : ver.id)}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    {isExpanded ? 'Hide diff' : 'Inspect before / after JSON'}
                  </button>

                  {isExpanded && (
                    <div className="grid gap-2 sm:grid-cols-2 text-[10px] font-mono">
                      <pre className="max-h-48 overflow-auto rounded-lg border border-red-200 bg-white p-2 text-slate-700">
                        {JSON.stringify(ver.before, null, 2)}
                      </pre>
                      <pre className="max-h-48 overflow-auto rounded-lg border border-emerald-200 bg-white p-2 text-slate-700">
                        {JSON.stringify(ver.after, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

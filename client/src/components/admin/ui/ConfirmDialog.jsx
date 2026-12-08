import { AlertTriangle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function ConfirmDialog({
  open,
  title = 'Confirm action',
  description = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  requireText = '',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (open) setTyped('');
  }, [open]);

  if (!open) return null;

  const isMatch = !requireText || typed.trim() === requireText;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                danger ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
              }`}
            >
              <AlertTriangle size={20} />
            </div>
            <h2 id="admin-confirm-title" className="font-heading text-lg font-bold text-slate-900">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {description && <p className="text-sm leading-relaxed text-slate-600">{description}</p>}

        {requireText && (
          <div>
            <label htmlFor="confirm-type-input" className="mb-1 block text-xs font-medium text-slate-700">
              Type <strong>{requireText}</strong> to continue
            </label>
            <input
              id="confirm-type-input"
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireText}
              className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn-gold-outline min-h-[40px] px-4 text-xs"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!isMatch || loading}
            onClick={onConfirm}
            className={`inline-flex min-h-[40px] items-center justify-center rounded-btn px-4 text-xs font-semibold text-white transition-colors disabled:opacity-50 ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'btn-gold'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

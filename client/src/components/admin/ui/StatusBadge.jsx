const VARIANT_MAP = {
  new: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
  replied: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  owner: 'bg-blue-50 text-blue-700 border-blue-200',
  manager: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  support: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
  no_show: 'bg-amber-50 text-amber-800 border-amber-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  partial: 'bg-amber-50 text-amber-800 border-amber-200',
  pending_payment: 'bg-amber-50 text-amber-800 border-amber-200',
  testing: 'bg-amber-50 text-amber-800 border-amber-200',
  festival: 'bg-amber-50 text-amber-800 border-amber-200',
  early_bird: 'bg-blue-50 text-blue-700 border-blue-200',
  limited_time: 'bg-red-50 text-red-700 border-red-200',
  bulk: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  coupon: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disabled: 'bg-red-50 text-red-700 border-red-200',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const cls = VARIANT_MAP[key] || 'bg-blue-50 text-blue-700 border-blue-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}
    >
      {label || String(status || '-').replace(/_/g, ' ')}
    </span>
  );
}

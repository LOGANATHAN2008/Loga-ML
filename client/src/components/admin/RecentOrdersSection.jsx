import { Download, ExternalLink, Pencil, Receipt } from 'lucide-react';
import { formatINR, formatIST } from '../../utils/format';
import StatusBadge from './ui/StatusBadge';

function toSortTimestamp(input) {
  if (!input) return 0;
  if (typeof input?.toDate === 'function') return input.toDate().getTime();
  if (typeof input === 'object' && ('_seconds' in input || 'seconds' in input)) {
    return Number(input._seconds ?? input.seconds) * 1000;
  }
  const ms = new Date(input).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function normalizeRecords(orders = [], invoices = []) {
  const orderCodes = new Set();
  const normalized = [];

  for (const o of orders) {
    const code = o.orderCode || o.id;
    if (code) orderCodes.add(code);
    const pkgTitle = o.packageName || o.packageSlug || 'Website Package';
    normalized.push({
      key: `order-${o.id}`,
      kind: 'order',
      code,
      customerName: o.customerName || 'Client',
      customerContact: o.customerEmail || o.customerPhone || '',
      itemTags: [pkgTitle],
      paymentMethod: o.paymentMethod || 'Razorpay',
      dateValue: o.paidAt || o.createdAt,
      totalPaise: Number(o.totalPaise || 0),
      status: o.status || 'created',
      raw: o,
    });
  }

  for (const inv of invoices) {
    if (inv.orderCode && orderCodes.has(inv.orderCode) && inv.orderCode !== inv.invoiceNumber) {
      continue;
    }
    const itemTags = Array.isArray(inv.items)
      ? inv.items.map((item) => item.title).filter(Boolean)
      : [];
    normalized.push({
      key: `invoice-${inv.id || inv.invoiceNumber}`,
      kind: 'invoice',
      code: inv.invoiceNumber || inv.id,
      customerName: inv.customerName || 'Client',
      customerContact: inv.customerPhone || inv.customerEmail || '',
      itemTags: itemTags.length > 0 ? itemTags : ['Custom Invoice'],
      paymentMethod: inv.paymentMethod || '',
      dateValue: inv.issuedAt || inv.createdAt,
      totalPaise: Number(inv.totalPaise || 0),
      status: inv.status || 'paid',
      raw: inv,
    });
  }

  normalized.sort((a, b) => toSortTimestamp(b.dateValue) - toSortTimestamp(a.dateValue));
  return normalized;
}

function CustomerAvatar({ name }) {
  const initial = String(name || 'C').trim().slice(0, 1).toUpperCase() || 'C';
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0B1B3F] via-[#1E3A8A] to-[#2563EB] font-heading text-xs font-bold text-amber-200 shadow-sm ring-2 ring-amber-300/40">
      {initial}
    </span>
  );
}

export default function RecentOrdersSection({
  orders = [],
  invoices = [],
  limitCount = 10,
  title = 'Recent Orders & Invoices',
  subtitle = 'Latest checkout orders and client invoices',
  isOwner = false,
  onOpenOrders,
  onOpenInvoices,
  onEditInvoice,
  onDownloadInvoice,
  onRefundOrder,
}) {
  const allRows = normalizeRecords(orders, invoices);
  const rows = limitCount > 0 ? allRows.slice(0, limitCount) : allRows;
  const paidCount = allRows.filter((r) => r.status === 'paid').length;
  const pendingCount = allRows.filter((r) =>
    ['pending', 'partial', 'pending_payment', 'created'].includes(r.status)
  ).length;

  return (
    <div className="overflow-hidden rounded-2xl border border-amber-300/60 bg-white shadow-[0_16px_42px_rgba(15,23,42,0.07)]">
      {/* Luxury Navy & Gold Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-300/40 bg-gradient-to-r from-[#0B1B3F] via-[#1E3A8A] to-[#2563EB] px-5 py-4 text-white">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/50 bg-amber-400/15 text-amber-300 shadow-inner">
            <Receipt size={18} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-base font-bold tracking-tight text-white">
                {title}
              </h2>
              <span className="rounded-full border border-amber-300/45 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                {allRows.length} total
              </span>
              {paidCount > 0 && (
                <span className="rounded-full border border-emerald-300/40 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {paidCount} paid
                </span>
              )}
              {pendingCount > 0 && (
                <span className="rounded-full border border-red-300/50 bg-red-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
                  {pendingCount} pending
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-blue-100/90">{subtitle}</p>
          </div>
        </div>

        {(onOpenOrders || onOpenInvoices) && (
          <div className="flex flex-wrap items-center gap-2">
            {onOpenInvoices && (
              <button
                type="button"
                onClick={onOpenInvoices}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300/50 bg-white/10 px-3.5 text-xs font-semibold text-amber-200 backdrop-blur-sm transition hover:bg-white/20 hover:text-white"
              >
                <span>Manage Invoices</span>
                <ExternalLink size={12} />
              </button>
            )}
            {onOpenOrders && (
              <button
                type="button"
                onClick={onOpenOrders}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-bold text-[#0B1B3F] shadow-sm transition hover:bg-amber-300"
              >
                <span>All Orders</span>
                <ExternalLink size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500">
          No orders or invoices recorded yet.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="divide-y divide-blue-100/80 md:hidden">
            {rows.map((row) => (
              <div key={row.key} className="p-4 space-y-3 bg-white">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CustomerAvatar name={row.customerName} />
                    <div className="min-w-0">
                      <p className="font-heading text-sm font-bold text-slate-900 truncate">
                        {row.customerName}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-blue-700 truncate">
                        {row.code}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={row.status} />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {row.itemTags.slice(0, 3).map((tag, idx) => (
                    <span
                      key={`${row.key}-tag-${idx}`}
                      className="rounded-lg border border-blue-100 bg-blue-50/70 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                  {row.itemTags.length > 3 && (
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                      +{row.itemTags.length - 3} more
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-gradient-to-r from-slate-50 to-blue-50/40 px-3 py-2">
                  <div className="text-[11px] text-slate-500">
                    <span>
                      {formatIST(row.dateValue, { dateStyle: 'medium', timeStyle: undefined }) || '-'}
                    </span>
                    {row.paymentMethod ? <span> • {row.paymentMethod}</span> : null}
                  </div>
                  <span className="font-heading text-base font-bold tabular-nums text-[#0B1B3F]">
                    {formatINR(row.totalPaise)}
                  </span>
                </div>

                <div className="flex gap-2">
                  {row.kind === 'invoice' && onDownloadInvoice && (
                    <button
                      type="button"
                      onClick={() => onDownloadInvoice(row.raw)}
                      className="flex-1 min-h-[36px] rounded-xl border border-blue-200 bg-blue-50/80 text-xs font-semibold text-blue-700 inline-flex items-center justify-center gap-1.5 hover:bg-blue-100"
                    >
                      <Download size={13} />
                      <span>PDF</span>
                    </button>
                  )}
                  {row.kind === 'invoice' && (onEditInvoice || onOpenInvoices) && (
                    <button
                      type="button"
                      onClick={() => (onEditInvoice ? onEditInvoice(row.raw) : onOpenInvoices())}
                      className="flex-1 min-h-[36px] rounded-xl border border-amber-300/70 bg-amber-50/70 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 hover:bg-amber-100"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                  {row.kind === 'order' && isOwner && row.status === 'paid' && onRefundOrder && (
                    <button
                      type="button"
                      onClick={() => onRefundOrder(row.code)}
                      className="flex-1 min-h-[36px] rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-600"
                    >
                      Issue Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Premium Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-amber-200/60 bg-gradient-to-r from-slate-50 via-blue-50/50 to-amber-50/30 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Order / Invoice</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Package &amp; Services</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.key}
                    className="group transition-colors hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-amber-50/30"
                  >
                    <td className="px-5 py-4 align-middle whitespace-nowrap">
                      <p className="font-mono text-xs font-bold tracking-tight text-[#0B1B3F]">
                        {row.code}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            row.kind === 'invoice'
                              ? 'border border-amber-300/70 bg-amber-50 text-amber-800'
                              : 'border border-blue-200 bg-blue-50 text-blue-700'
                          }`}
                        >
                          {row.kind === 'invoice' ? 'Invoice' : 'Checkout'}
                        </span>
                        {row.paymentMethod && (
                          <span className="text-[11px] font-medium text-slate-400">
                            {row.paymentMethod}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <CustomerAvatar name={row.customerName} />
                        <div>
                          <p className="font-heading text-xs font-bold text-slate-900">
                            {row.customerName}
                          </p>
                          {row.customerContact && (
                            <p className="text-[11px] text-slate-500">{row.customerContact}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <div className="flex flex-wrap gap-1.5 max-w-[300px]">
                        {row.itemTags.slice(0, 2).map((tag, idx) => (
                          <span
                            key={`${row.key}-dtag-${idx}`}
                            title={tag}
                            className="inline-flex max-w-[200px] truncate rounded-lg border border-blue-100 bg-blue-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                        {row.itemTags.length > 2 && (
                          <span
                            title={row.itemTags.slice(2).join(', ')}
                            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-500"
                          >
                            +{row.itemTags.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle text-xs font-medium text-slate-600 whitespace-nowrap">
                      {formatIST(row.dateValue, { dateStyle: 'medium', timeStyle: undefined }) || '-'}
                    </td>

                    <td className="px-4 py-4 align-middle text-right whitespace-nowrap">
                      <span className="font-heading text-base font-bold tabular-nums text-[#0B1B3F]">
                        {formatINR(row.totalPaise)}
                      </span>
                    </td>

                    <td className="px-4 py-4 align-middle text-center whitespace-nowrap">
                      <StatusBadge status={row.status} />
                    </td>

                    <td className="px-5 py-4 align-middle text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {row.kind === 'invoice' && onDownloadInvoice && (
                          <button
                            type="button"
                            onClick={() => onDownloadInvoice(row.raw)}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
                          >
                            <Download size={13} />
                            <span>PDF</span>
                          </button>
                        )}
                        {row.kind === 'invoice' && (onEditInvoice || onOpenInvoices) && (
                          <button
                            type="button"
                            onClick={() => (onEditInvoice ? onEditInvoice(row.raw) : onOpenInvoices())}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50/70 px-2.5 text-xs font-semibold text-slate-800 transition hover:border-amber-400 hover:bg-amber-100"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                        )}
                        {row.kind === 'order' && isOwner && row.status === 'paid' && onRefundOrder && (
                          <button
                            type="button"
                            onClick={() => onRefundOrder(row.code)}
                            className="inline-flex min-h-[32px] items-center rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

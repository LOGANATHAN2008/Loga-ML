import {
  BellRing,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import {
  downloadAdminInvoicePdf,
  downloadInvoicePdf,
  fetchAdminPayments,
  refundAdminOrder,
  sendOrderReminderApi,
} from '../../../services/api';
import { formatINR, formatIST } from '../../../utils/format';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

export default function AdminPaymentsPanel({
  orders = [],
  projects = [],
  isOwner = false,
  canManage = true,
  onRefresh,
}) {
  const { getToken } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [busyCode, setBusyCode] = useState('');

  const loadPayments = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetchAdminPayments(token);
      setPayments(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Unable to load Razorpay payments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const captured = payments.filter((p) => p.status === 'captured');
    const pending = payments.filter((p) => p.status === 'created');
    const failed = payments.filter((p) => p.status === 'failed');
    const refunded = payments.filter((p) => p.status === 'refunded');
    const revenuePaise = captured.reduce((sum, p) => sum + Number(p.amountPaise || 0), 0);
    return {
      totalCount: payments.length,
      capturedCount: captured.length,
      pendingCount: pending.length,
      failedCount: failed.length,
      refundedCount: refunded.length,
      revenuePaise,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.orderCode || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q) ||
        (p.razorpayPaymentId || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerEmail || '').toLowerCase().includes(q) ||
        (p.customerPhone || '').toLowerCase().includes(q) ||
        (p.paymentMethod || '').toLowerCase().includes(q) ||
        (p.packageName || '').toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, search]);

  const handleExportReport = async (format) => {
    try {
      const token = await getToken();
      const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
      const res = await fetch(`${base}/admin/reports/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `loga-ml-revenue-report.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmRefund = async () => {
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const token = await getToken();
      await refundAdminOrder(refundTarget.orderCode, token);
      toast.success(`Refund processed for ${refundTarget.orderCode}`);
      setRefundTarget(null);
      await loadPayments();
      onRefresh?.();
    } catch (err) {
      toast.error(err.message || 'Refund failed.');
    } finally {
      setRefunding(false);
    }
  };

  const handleReminder = async (orderCode, kind) => {
    setBusyCode(orderCode);
    try {
      const token = await getToken();
      await sendOrderReminderApi(orderCode, { kind }, token);
      toast.success(
        kind === 'deadline'
          ? `Deadline update notification sent for ${orderCode}`
          : `Pending payment reminder sent for ${orderCode}`
      );
    } catch (err) {
      toast.error(err.message || 'Unable to send reminder.');
    } finally {
      setBusyCode('');
    }
  };

  const handleDownloadPaymentInvoice = async (payment) => {
    try {
      const token = await getToken();
      if (payment.source === 'invoice') {
        await downloadAdminInvoicePdf(payment.invoiceNumber || payment.orderCode, token);
      } else {
        await downloadInvoicePdf(payment.orderCode, token);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Razorpay Payments &amp; Smart Order Tracking
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Track successful, pending, failed, and refunded Razorpay transactions &amp; Razorpay invoices, send reminders, inspect customer details, and export revenue reports.
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleExportReport('csv')}
              className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1"
            >
              <Download size={14} />
              <span>Revenue CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportReport('pdf')}
              className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1"
            >
              <Download size={14} />
              <span>Revenue PDF</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-luxury p-4">
          <p className="text-xs text-slate-500">Successful Revenue</p>
          <p className="mt-1 font-heading text-2xl font-bold text-emerald-700">
            {formatINR(stats.revenuePaise)}
          </p>
        </div>
        <div className="card-luxury p-4">
          <p className="text-xs text-slate-500">Captured Payments</p>
          <p className="mt-1 font-heading text-2xl font-bold text-blue-700">
            {stats.capturedCount}
          </p>
        </div>
        <div className="card-luxury p-4">
          <p className="text-xs text-slate-500">Pending Payment</p>
          <p className="mt-1 font-heading text-2xl font-bold text-amber-700">
            {stats.pendingCount}
          </p>
        </div>
        <div className="card-luxury p-4">
          <p className="text-xs text-slate-500">Failed / Refunded</p>
          <p className="mt-1 font-heading text-2xl font-bold text-red-600">
            {stats.failedCount} / {stats.refundedCount}
          </p>
        </div>
      </div>

      {/* Search & Status Tabs */}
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
            placeholder="Search order code, Razorpay pay_..., order_..., client..."
            className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-white pl-10 pr-4 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All' },
            { id: 'captured', label: 'Successful' },
            { id: 'created', label: 'Pending' },
            { id: 'failed', label: 'Failed' },
            { id: 'refunded', label: 'Refunded' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Payments Cards (Zero Horizontal Scroll) */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="h-44 rounded-card border border-blue-200 bg-white animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-xs text-slate-500">
            No Razorpay payment transactions match this filter.
          </div>
        ) : (
          filtered.map((p) => {
            const linkedProject = projects.find((pr) => pr.orderCode === p.orderCode);
            return (
              <div key={p.id} className="card-luxury p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-heading text-xs font-bold text-blue-700">{p.orderCode}</p>
                    <p className="mt-0.5 truncate font-heading text-sm font-bold text-slate-900">
                      {p.customerName || 'Client'}
                    </p>
                    {p.packageName && (
                      <p className="text-[11px] text-slate-500">{p.packageName}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-heading text-base font-bold text-slate-900">
                      {formatINR(p.amountPaise)}
                    </p>
                    <StatusBadge
                      status={
                        p.status === 'captured'
                          ? 'paid'
                          : p.status === 'created'
                            ? 'pending'
                            : p.status
                      }
                      label={
                        p.status === 'captured'
                          ? 'Successful'
                          : p.status === 'created'
                            ? 'Pending'
                            : p.status
                      }
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-blue-100 bg-slate-50 p-2.5 text-[11px] space-y-0.5 font-mono text-slate-600">
                  <p className="truncate">Pay ID: {p.razorpayPaymentId || '—'}</p>
                  <p className="truncate text-slate-400">Order: {p.id}</p>
                  <p className="font-sans text-slate-500">{formatIST(p.createdAt)}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDetail({ payment: p, project: linkedProject })}
                    className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
                  >
                    <Eye size={14} />
                    <span>Details</span>
                  </button>

                  {p.status === 'captured' && (
                    <button
                      type="button"
                      onClick={() => handleDownloadPaymentInvoice(p)}
                      className="btn-gold min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
                    >
                      <Download size={14} />
                      <span>Invoice</span>
                    </button>
                  )}

                  {p.status === 'created' && p.source !== 'invoice' && (
                    <button
                      type="button"
                      disabled={busyCode === p.orderCode}
                      onClick={() => handleReminder(p.orderCode, 'payment')}
                      className="min-h-[38px] rounded-btn border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800"
                    >
                      Send Reminder
                    </button>
                  )}

                  {linkedProject && linkedProject.stage !== 'completed' && (
                    <button
                      type="button"
                      disabled={busyCode === p.orderCode}
                      onClick={() => handleReminder(p.orderCode, 'deadline')}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-btn border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700"
                    >
                      <BellRing size={13} />
                      <span>Deadline Alert</span>
                    </button>
                  )}

                  {isOwner && p.source !== 'invoice' && p.status === 'captured' && p.orderStatus === 'paid' && (
                    <button
                      type="button"
                      onClick={() => setRefundTarget(p)}
                      className="col-span-2 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-btn border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700"
                    >
                      <RotateCcw size={13} />
                      <span>Issue Razorpay Refund</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Payments Table */}
      <div className="hidden md:block overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
        {loading ? (
          <div className="h-56 animate-pulse bg-slate-50" />
        ) : (
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-blue-100 bg-blue-50 text-blue-800 uppercase">
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Razorpay Txn / Order</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date (IST)</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No Razorpay payment transactions match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const linkedProject = projects.find((pr) => pr.orderCode === p.orderCode);
                  return (
                    <tr key={p.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3 font-semibold text-blue-700">
                        <div>{p.orderCode}</div>
                        {p.packageName && (
                          <div className="text-[11px] font-normal text-slate-500">
                            {p.packageName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{p.customerName || 'Client'}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.customerEmail || p.customerPhone || '-'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                        <div>{p.razorpayPaymentId || '—'}</div>
                        <div className="text-slate-400">{p.id}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatINR(p.amountPaise)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={
                            p.status === 'captured'
                              ? 'paid'
                              : p.status === 'created'
                                ? 'pending'
                                : p.status
                          }
                          label={
                            p.status === 'captured'
                              ? 'Successful'
                              : p.status === 'created'
                                ? 'Pending'
                                : p.status
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatIST(p.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedDetail({ payment: p, project: linkedProject })}
                            className="rounded border border-blue-200 bg-white p-1.5 text-blue-600 hover:bg-blue-50"
                            title="Customer & Payment details"
                          >
                            <Eye size={13} />
                          </button>
                          {p.status === 'captured' && (
                            <button
                              type="button"
                              onClick={() => handleDownloadPaymentInvoice(p)}
                              className="rounded border border-blue-200 bg-white p-1.5 text-blue-600 hover:bg-blue-50"
                              title="Download PDF Invoice"
                            >
                              <Download size={13} />
                            </button>
                          )}
                          {p.status === 'created' && p.source !== 'invoice' && (
                            <button
                              type="button"
                              disabled={busyCode === p.orderCode}
                              onClick={() => handleReminder(p.orderCode, 'payment')}
                              className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                              title="Send pending payment reminder"
                            >
                              Remind
                            </button>
                          )}
                          {linkedProject && linkedProject.stage !== 'completed' && (
                            <button
                              type="button"
                              disabled={busyCode === p.orderCode}
                              onClick={() => handleReminder(p.orderCode, 'deadline')}
                              className="rounded border border-blue-200 bg-blue-50 p-1.5 text-blue-700 hover:bg-blue-100"
                              title="Send milestone/deadline alert"
                            >
                              <BellRing size={13} />
                            </button>
                          )}
                          {isOwner && p.source !== 'invoice' && p.status === 'captured' && p.orderStatus === 'paid' && (
                            <button
                              type="button"
                              onClick={() => setRefundTarget(p)}
                              className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                              title="Issue Razorpay refund"
                            >
                              <RotateCcw size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Payment Details Modal */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-blue-100 pb-3">
              <h3 className="font-heading text-base font-bold text-slate-900">
                Payment Details — {selectedDetail.payment.orderCode}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <XCircle size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-slate-500">Customer Name</p>
                <p className="font-semibold text-slate-900">
                  {selectedDetail.payment.customerName || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Email / Phone</p>
                <p className="font-semibold text-slate-900">
                  {selectedDetail.payment.customerEmail || selectedDetail.payment.customerPhone || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">
                  {selectedDetail.payment.source === 'invoice'
                    ? 'Payment Method / Ref'
                    : 'Razorpay Payment ID'}
                </p>
                <p className="font-mono font-semibold text-blue-700">
                  {selectedDetail.payment.razorpayPaymentId || 'Pending'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">
                  {selectedDetail.payment.source === 'invoice' ? 'Invoice Number' : 'Razorpay Order ID'}
                </p>
                <p className="font-mono text-slate-800">{selectedDetail.payment.id}</p>
              </div>
              <div>
                <p className="text-slate-500">Amount</p>
                <p className="font-bold text-emerald-700 text-sm">
                  {formatINR(selectedDetail.payment.amountPaise)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <StatusBadge status={selectedDetail.payment.status} />
              </div>
              {selectedDetail.project?.dueDate && (
                <div className="col-span-2">
                  <p className="text-slate-500">Project Due Date</p>
                  <p className="font-semibold text-slate-900">
                    {formatIST(selectedDetail.project.dueDate)}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {selectedDetail.project && (
                <a
                  href={`/dashboard/projects/${selectedDetail.project.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline min-h-[36px] px-3 py-1 text-xs gap-1"
                >
                  <ExternalLink size={13} />
                  <span>Open Project Tracker</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="btn-gold min-h-[36px] px-4 py-1 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(refundTarget)}
        danger
        title={`Refund ${refundTarget?.orderCode || ''}?`}
        description={`This will trigger a full Razorpay refund of ${formatINR(
          refundTarget?.amountPaise || 0
        )} back to the customer.`}
        confirmLabel="Confirm Refund"
        loading={refunding}
        onConfirm={confirmRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </div>
  );
}

import { collection, limit, query, where } from 'firebase/firestore';
import { Download, ExternalLink, FileText, XCircle } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import {
  downloadInvoicePdf,
  downloadSampleInvoicePdf,
  getSampleInvoicePdfUrl,
  requestOrderCancellation,
} from '../../services/api';
import { formatINR, formatIST } from '../../utils/format';

export default function CustomerOrdersPage({ mode = 'orders' }) {
  const { firebaseUser, getToken } = useAuth();
  const uid = firebaseUser?.uid;
  const [downloadingCode, setDownloadingCode] = useState(null);
  const [cancelModalOrder, setCancelModalOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const { items: rawOrders, loading } = useCollection(
    () => (uid ? query(collection(db, 'orders'), where('userId', '==', uid), limit(50)) : null),
    [uid]
  );

  const orders = [...rawOrders].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  const handleDownload = async (orderCode) => {
    setDownloadingCode(orderCode);
    try {
      const token = await getToken();
      await downloadInvoicePdf(orderCode, token);
    } catch (err) {
      toast.error(err.message || 'Unable to download invoice.');
    } finally {
      setDownloadingCode(null);
    }
  };

  const openCancelModal = (order) => {
    setCancelModalOrder(order);
    setCancelReason('');
  };

  const handleSubmitCancelRequest = async (e) => {
    e.preventDefault();
    if (!cancelModalOrder) return;
    if (cancelReason.trim().length < 5) {
      toast.error('Please share a brief reason (at least 5 characters).');
      return;
    }
    setSubmittingCancel(true);
    try {
      const token = await getToken();
      const orderCode = cancelModalOrder.orderCode || cancelModalOrder.id;
      await requestOrderCancellation(orderCode, cancelReason.trim(), token);
      toast.success('Cancellation request sent! We will respond within 1 business day.');
      setCancelModalOrder(null);
      setCancelReason('');
    } catch (err) {
      toast.error(err.message || 'Could not submit cancellation request.');
    } finally {
      setSubmittingCancel(false);
    }
  };

  return (
    <DashboardLayout title={mode === 'payments' ? 'Payment History' : 'My Orders'}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white px-5 py-3.5 shadow-card">
        <div className="flex items-center gap-2.5 text-xs text-slate-600">
          <FileText size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
          <span>Want to preview our Razorpay PDF invoice layout before ordering?</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={getSampleInvoicePdfUrl({ packageSlug: 'standard' })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-btn border border-blue-200 px-3 text-xs font-medium text-blue-700 hover:bg-blue-50"
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span>Preview Sample PDF</span>
          </a>
          <button
            type="button"
            onClick={() =>
              downloadSampleInvoicePdf({ packageSlug: 'standard' }).catch((err) =>
                toast.error(err.message || 'Unable to download sample invoice.')
              )
            }
            className="inline-flex min-h-[36px] items-center gap-1 rounded-btn bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Download size={13} aria-hidden="true" />
            <span>Download Sample</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-card border border-blue-200 bg-white animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
          <FileText size={28} className="mx-auto mb-3 text-blue-600" />
          <p className="font-heading text-base font-semibold text-slate-900">No orders yet</p>
          <Link to="/packages" className="btn-gold mt-4 min-h-[44px]">
            Browse Website Packages
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-blue-100 bg-blue-50 text-xs uppercase text-blue-700">
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Package</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Date (IST)</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-blue-50/40">
                  <td className="px-5 py-4 font-heading font-semibold text-slate-900">
                    {order.orderCode || order.id}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {order.packageName || order.packageSnapshot?.name}
                  </td>
                  <td className="px-5 py-4 font-semibold text-blue-700">
                    {formatINR(order.totalPaise)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                          order.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.status === 'refunded'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {order.status?.replace('_', ' ')}
                      </span>
                      {order.cancellationRequested && order.status !== 'refunded' && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                          Cancellation requested
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {order.createdAt ? formatIST(order.createdAt) : '-'}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      {order.projectId && (
                        <Link
                          to={`/dashboard/projects/${order.projectId}`}
                          className="text-xs font-semibold text-blue-600 hover:underline px-1.5"
                        >
                          Track
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={downloadingCode === order.id}
                        onClick={() => handleDownload(order.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-btn border border-blue-200 px-3 text-xs font-medium text-blue-700 hover:bg-blue-50"
                      >
                        <Download size={14} />
                        <span>{downloadingCode === order.id ? '...' : 'Invoice PDF'}</span>
                      </button>
                      {order.status !== 'refunded' && !order.cancellationRequested && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(order)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-btn border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <XCircle size={14} aria-hidden="true" />
                          <span>Request cancellation</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cancelModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
        >
          <form
            onSubmit={handleSubmitCancelRequest}
            className="w-full max-w-md rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
                  Order Cancellation
                </p>
                <h2
                  id="cancel-order-title"
                  className="font-heading text-lg font-bold text-slate-900"
                >
                  Cancel {cancelModalOrder.orderCode || cancelModalOrder.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCancelModalOrder(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <XCircle size={18} />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              Refund eligibility depends on your project stage under our{' '}
              <a
                href="/refund-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-600 underline hover:text-blue-700"
              >
                Refund &amp; Cancellation Policy
              </a>
              . Tell us why you&apos;d like to cancel and our team will review promptly.
            </p>

            <div>
              <label
                htmlFor="cancel-reason-input"
                className="mb-1 block text-xs font-medium text-slate-800"
              >
                Reason for cancellation *
              </label>
              <textarea
                id="cancel-reason-input"
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Briefly describe why you want to cancel this order..."
                className="w-full rounded-btn border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setCancelModalOrder(null)}
                disabled={submittingCancel}
                className="btn-gold-outline min-h-[40px] px-4 text-xs"
              >
                Keep Order
              </button>
              <button
                type="submit"
                disabled={submittingCancel || cancelReason.trim().length < 5}
                className="inline-flex min-h-[40px] items-center justify-center rounded-btn bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {submittingCancel ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}

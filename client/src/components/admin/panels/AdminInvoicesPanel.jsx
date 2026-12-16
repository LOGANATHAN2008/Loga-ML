import { collection, limit, orderBy, query } from 'firebase/firestore';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { db } from '../../../config/firebase';
import { useAuth } from '../../../context/AuthContext';
import { useSettings } from '../../../context/SettingsContext';
import { DEFAULT_PACKAGES } from '../../../data/catalogDefaults';
import { ADDITIONAL_SERVICES } from '../../../data/siteContent';
import { useCollection } from '../../../hooks/useFirestore';
import {
  createAdminInvoice,
  deleteAdminInvoice,
  downloadAdminInvoicePdf,
  downloadInvoicePdf,
  ensureOrderShareToken,
  fetchAdminInvoicePdfBlob,
  fetchAdminInvoices,
  fetchOrderInvoicePdfBlob,
  getPublicInvoicePdfUrl,
  getPublicOrderInvoicePdfUrl,
  updateAdminInvoice,
} from '../../../services/api';
import { formatINR, formatIST } from '../../../utils/format';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

const INITIAL_LINE_ITEM = {
  title: 'Website Development',
  description: 'Custom responsive website with contact form & live tracking',
  badge: '7 days',
  qty: 1,
  unitPriceRupees: 1999,
};

function toDateInputValue(input) {
  if (!input) {
    return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  let dateObj = null;
  if (typeof input?.toDate === 'function') {
    dateObj = input.toDate();
  } else if (typeof input === 'object' && ('_seconds' in input || 'seconds' in input)) {
    dateObj = new Date(Number(input._seconds ?? input.seconds) * 1000);
  } else {
    const str = String(input);
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    dateObj = new Date(str);
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) {
    return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  return new Date(dateObj.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function makeEmptyForm() {
  const today = toDateInputValue();
  return {
    editingId: null,
    invoiceNumber: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerCompany: '',
    customerAddress: '',
    issuedAt: today,
    status: 'paid',
    paymentMethod: 'UPI',
    transactionId: '',
    items: [{ ...INITIAL_LINE_ITEM }],
    discountType: 'flat',
    discountValue: 0,
    taxPercent: 0,
    notes:
      'Project starts once requirements are approved.\nIncludes 7 days of free post-delivery support.\nTrack progress anytime from your dashboard.',
  };
}

function buildWhatsappPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function AdminInvoicesPanel({
  bookings = [],
  orders = [],
  users = [],
  prefillClient = null,
  onClearPrefill,
  editInvoice = null,
  onClearEditInvoice,
  onRefresh,
  canManage = true,
}) {
  const { firebaseUser, getToken } = useAuth();
  const site = useSettings('site');
  const brand = site?.brand || 'Loga ML';

  const canListen = Boolean(firebaseUser?.uid);
  const { items: liveInvoices, error: liveInvError } = useCollection(
    () =>
      canListen
        ? query(collection(db, 'invoices'), orderBy('createdAt', 'desc'), limit(50))
        : null,
    [canListen]
  );

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('custom'); // 'custom' | 'orders'
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(() => makeEmptyForm());
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInvoices = async () => {
    try {
      const token = await getToken();
      const res = await fetchAdminInvoices({ limit: 50 }, token);
      setInvoices(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Unable to load custom invoices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!liveInvError && liveInvoices.length > 0) {
      setInvoices(liveInvoices);
      setLoading(false);
    }
  }, [liveInvError, liveInvoices]);

  useEffect(() => {
    if (!prefillClient) return;
    setSubTab('custom');
    setForm((prev) => ({
      ...prev,
      editingId: null,
      customerName: prefillClient.name || prev.customerName,
      customerPhone: prefillClient.phone || prev.customerPhone,
      customerEmail: prefillClient.email || prev.customerEmail,
      customerCompany: prefillClient.company || prev.customerCompany,
    }));
    onClearPrefill?.();
  }, [prefillClient, onClearPrefill]);

  useEffect(() => {
    if (!editInvoice) return;
    setSubTab('custom');
    loadForEdit(editInvoice);
    onClearEditInvoice?.();
  }, [editInvoice, onClearEditInvoice]);

  const clientSuggestions = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      const key = (b.email || b.phone || b.name || '').toLowerCase();
      if (!key || map.has(key)) return;
      map.set(key, {
        key: `booking-${b.id}`,
        label: `${b.name} (${b.phone || b.email || b.id}) — Booking`,
        name: b.name || '',
        phone: b.phone || '',
        email: b.email || '',
        company: b.company || '',
      });
    });
    users.forEach((u) => {
      const key = (u.email || u.phone || u.name || '').toLowerCase();
      if (!key || map.has(key)) return;
      map.set(key, {
        key: `user-${u.id}`,
        label: `${u.name || u.email} (${u.phone || u.role}) — Account`,
        name: u.name || '',
        phone: u.phone || '',
        email: u.email || '',
        company: u.company || '',
      });
    });
    return Array.from(map.values());
  }, [bookings, users]);

  const computed = useMemo(() => {
    const subtotalPaise = form.items.reduce((sum, item) => {
      const qty = Math.max(1, Number(item.qty || 1));
      const unitPaise = Math.max(0, Math.round(Number(item.unitPriceRupees || 0) * 100));
      return sum + qty * unitPaise;
    }, 0);

    const discVal = Math.max(0, Number(form.discountValue || 0));
    const discountPaise =
      form.discountType === 'percent'
        ? Math.round((subtotalPaise * Math.min(100, discVal)) / 100)
        : Math.min(subtotalPaise, Math.round(discVal * 100));

    const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
    const taxPct = Math.max(0, Math.min(50, Number(form.taxPercent || 0)));
    const taxPaise = taxPct > 0 ? Math.round((taxablePaise * taxPct) / 100) : 0;
    const totalPaise = taxablePaise + taxPaise;

    return { subtotalPaise, discountPaise, taxPaise, totalPaise };
  }, [form.items, form.discountType, form.discountValue, form.taxPercent]);

  const handlePickClient = (selectedKey) => {
    const picked = clientSuggestions.find((c) => c.key === selectedKey);
    if (!picked) return;
    setForm((prev) => ({
      ...prev,
      customerName: picked.name || prev.customerName,
      customerPhone: picked.phone || prev.customerPhone,
      customerEmail: picked.email || prev.customerEmail,
      customerCompany: picked.company || prev.customerCompany,
    }));
    toast.success(`Filled details for ${picked.name || picked.email}`);
  };

  const addPresetItem = (item) => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          title: item.title,
          description: item.description,
          badge: item.badge || 'Service',
          qty: 1,
          unitPriceRupees: item.unitPriceRupees,
        },
      ],
    }));
  };

  const updateItem = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const removeItem = (idx) => {
    if (form.items.length <= 1) {
      toast.error('Invoice needs at least one line item.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const loadForEdit = (inv) => {
    const sourceItems =
      Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : [INITIAL_LINE_ITEM];
    setForm({
      editingId: inv.invoiceNumber || inv.id,
      invoiceNumber: inv.invoiceNumber || inv.id,
      customerName: inv.customerName || '',
      customerPhone: inv.customerPhone || '',
      customerEmail: inv.customerEmail || '',
      customerCompany: inv.customerCompany || '',
      customerAddress: inv.customerAddress || '',
      issuedAt: toDateInputValue(inv.issuedAt || inv.createdAt),
      status: inv.status || 'paid',
      paymentMethod: inv.paymentMethod || 'UPI',
      transactionId: inv.transactionId || '',
      items: sourceItems.map((it) => ({
        title: it.title || '',
        description: it.description || '',
        badge: it.badge || '',
        qty: Number(it.qty || 1),
        unitPriceRupees: Math.round(Number(it.unitPricePaise ?? it.pricePaise ?? 0) / 100),
      })),
      discountType: inv.discountType || 'flat',
      discountValue: Number(inv.discountValue || 0),
      taxPercent: Number(inv.taxPercent || 0),
      notes: Array.isArray(inv.notes) ? inv.notes.join('\n') : String(inv.notes || ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveInvoice = async (afterAction = 'save') => {
    if (!form.customerName.trim() || !form.customerPhone.trim()) {
      toast.error('Please enter client Name and Phone number.');
      return;
    }
    if (form.items.some((it) => !it.title.trim())) {
      toast.error('Every line item needs a title.');
      return;
    }

    setSaving(true);
    try {
      const token = await getToken();
      const payload = {
        ...(form.editingId ? {} : { invoiceNumber: form.invoiceNumber.trim() }),
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerEmail: form.customerEmail.trim(),
        customerCompany: form.customerCompany.trim(),
        customerAddress: form.customerAddress.trim(),
        issuedAt: form.issuedAt ? new Date(`${form.issuedAt}T10:00:00+05:30`).toISOString() : undefined,
        status: form.status,
        paymentMethod: form.paymentMethod.trim() || 'UPI',
        transactionId: form.transactionId.trim(),
        items: form.items.map((it) => ({
          title: it.title.trim(),
          description: it.description.trim(),
          badge: it.badge.trim(),
          qty: Math.max(1, Math.round(Number(it.qty || 1))),
          unitPriceRupees: Math.max(0, Number(it.unitPriceRupees || 0)),
        })),
        discountType: form.discountType,
        discountValue: Math.max(0, Number(form.discountValue || 0)),
        taxPercent: Math.max(0, Math.min(50, Number(form.taxPercent || 0))),
        notes: form.notes,
      };

      let saved;
      if (form.editingId) {
        const res = await updateAdminInvoice(form.editingId, payload, token);
        saved = res.data;
        setInvoices((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
        toast.success(`Updated invoice ${saved.invoiceNumber || saved.id}`);
      } else {
        const res = await createAdminInvoice(payload, token);
        saved = res.data;
        setInvoices((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
        toast.success(`Invoice ${saved.invoiceNumber || saved.id} generated!`);
      }

      setForm(makeEmptyForm());
      onRefresh?.();

      if (afterAction === 'download') {
        await handleDownloadCustom(saved);
      } else if (afterAction === 'whatsapp') {
        handleWhatsappShareCustom(saved);
      }
    } catch (err) {
      toast.error(err.message || 'Unable to save invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCustom = async (inv, inline = false) => {
    const id = inv.invoiceNumber || inv.id;
    setBusyId(id);
    try {
      const token = await getToken();
      await downloadAdminInvoicePdf(id, token, { inline });
      if (!inline) toast.success(`Downloaded LogaML-Invoice-${id}.pdf`);
    } catch (err) {
      toast.error(err.message || 'PDF download failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleCopyShareLinkCustom = async (inv) => {
    const id = inv.invoiceNumber || inv.id;
    const url = getPublicInvoicePdfUrl(id, inv.shareToken, true);
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Shareable PDF link copied!');
    } catch {
      window.prompt('Copy invoice PDF link:', url);
    }
  };

  const handleWhatsappShareCustom = (inv) => {
    const id = inv.invoiceNumber || inv.id;
    const pdfUrl = getPublicInvoicePdfUrl(id, inv.shareToken, true);
    const totalText = formatINR(inv.totalPaise);
    const statusText = String(inv.status || 'paid').toUpperCase();
    const message =
      `Hello ${inv.customerName || 'Client'},\n` +
      `Here is your invoice from *${brand}*.\n\n` +
      `*Invoice No:* ${id}\n` +
      `*Amount:* ${totalText}\n` +
      `*Status:* ${statusText}\n\n` +
      `Download / View PDF:\n${pdfUrl}\n\n` +
      `Thank you for your business!`;
    const phone = buildWhatsappPhone(inv.customerPhone);
    const waHref = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waHref, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShareCustom = async (inv) => {
    const id = inv.invoiceNumber || inv.id;
    const shareUrl = getPublicInvoicePdfUrl(id, inv.shareToken, true);
    const shareTitle = `${brand} Invoice ${id}`;
    const shareText = `Invoice ${id} (${formatINR(inv.totalPaise)}) for ${inv.customerName}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      setBusyId(id);
      try {
        const token = await getToken();
        const blob = await fetchAdminInvoicePdfBlob(id, token);
        const file = new File([blob], `LogaML-Invoice-${id}.pdf`, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            files: [file],
          });
          toast.success('Invoice PDF shared!');
          return;
        }
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      } finally {
        setBusyId('');
      }
    }

    await handleCopyShareLinkCustom(inv);
  };

  const handleMarkPaid = async (inv) => {
    const id = inv.invoiceNumber || inv.id;
    setBusyId(id);
    try {
      const token = await getToken();
      const nextStatus = inv.status === 'paid' ? 'pending' : 'paid';
      const res = await updateAdminInvoice(id, { status: nextStatus }, token);
      setInvoices((prev) => prev.map((x) => (x.id === id ? res.data : x)));
      onRefresh?.();
      toast.success(`Invoice ${id} marked ${nextStatus}.`);
    } catch (err) {
      toast.error(err.message || 'Status update failed.');
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.invoiceNumber || deleteTarget.id;
    setDeleting(true);
    try {
      const token = await getToken();
      await deleteAdminInvoice(id, token);
      setInvoices((prev) => prev.filter((x) => (x.invoiceNumber || x.id) !== id));
      onRefresh?.();
      toast.success(`Invoice ${id} deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  // Website Order Invoice Download & Share
  const handleDownloadOrderInvoice = async (order) => {
    setBusyId(order.id);
    try {
      const token = await getToken();
      await downloadInvoicePdf(order.id, token);
      toast.success(`Downloaded LogaML-Invoice-${order.id}.pdf`);
    } catch (err) {
      toast.error(err.message || 'Unable to download order invoice.');
    } finally {
      setBusyId('');
    }
  };

  const handleShareOrderInvoice = async (order, mode = 'whatsapp') => {
    setBusyId(order.id);
    try {
      const token = await getToken();
      const res = await ensureOrderShareToken(order.id, token);
      const shareToken = res?.data?.shareToken;
      const pdfUrl = getPublicOrderInvoicePdfUrl(order.id, shareToken, true);

      if (mode === 'copy') {
        await navigator.clipboard.writeText(pdfUrl);
        toast.success('Order PDF share link copied!');
        return;
      }

      if (mode === 'native' && navigator.share) {
        const blob = await fetchOrderInvoicePdfBlob(order.id, token);
        const file = new File([blob], `LogaML-Invoice-${order.id}.pdf`, { type: 'application/pdf' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${brand} Invoice ${order.id}`,
            text: `Invoice ${order.id} (${formatINR(order.totalPaise)})`,
            files: [file],
          });
          return;
        }
        await navigator.share({ title: `${brand} Invoice ${order.id}`, url: pdfUrl });
        return;
      }

      const matchedBooking = bookings.find(
        (b) => b.userId === order.userId || (b.email && b.email === order.customerEmail)
      );
      const phone = buildWhatsappPhone(order.customerPhone || matchedBooking?.phone || '');
      const msg =
        `Hello ${order.customerName || 'Client'},\n` +
        `Here is your invoice from *${brand}*.\n\n` +
        `*Invoice / Order:* ${order.id}\n` +
        `*Package:* ${order.packageName}\n` +
        `*Total Paid:* ${formatINR(order.totalPaise)}\n\n` +
        `Download / View PDF:\n${pdfUrl}`;
      const waHref = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(waHref, '_blank', 'noopener,noreferrer');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error(err.message || 'Unable to prepare share link.');
      }
    } finally {
      setBusyId('');
    }
  };

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (inv) =>
        (inv.invoiceNumber || inv.id || '').toLowerCase().includes(q) ||
        (inv.customerName || '').toLowerCase().includes(q) ||
        (inv.customerPhone || '').toLowerCase().includes(q) ||
        (inv.customerEmail || '').toLowerCase().includes(q) ||
        (inv.customerCompany || '').toLowerCase().includes(q)
    );
  }, [invoices, search]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        (o.id || '').toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.packageName || '').toLowerCase().includes(q)
    );
  }, [orders, search]);

  const inputCls =
    'min-h-[40px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText size={18} className="text-blue-600" />
            <span>Invoices — Generate, Download PDF &amp; Share</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Create custom branded INR PDF invoices for any client (Name, Phone, Email, Package/Items), download or share directly on WhatsApp &amp; Email.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('custom')}
            className={`min-h-[38px] rounded-btn px-3.5 text-xs font-semibold transition-colors ${
              subTab === 'custom'
                ? 'bg-blue-600 text-white'
                : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
            }`}
          >
            Custom Invoices ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`min-h-[38px] rounded-btn px-3.5 text-xs font-semibold transition-colors ${
              subTab === 'orders'
                ? 'bg-blue-600 text-white'
                : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
            }`}
          >
            Website Order Invoices ({orders.length})
          </button>
        </div>
      </div>

      {/* Custom Invoice Builder Form */}
      {subTab === 'custom' && canManage && (
        <div className="rounded-card border border-blue-200 bg-white p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-4">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900">
                {form.editingId ? `Edit Invoice: ${form.editingId}` : 'Create New Invoice'}
              </h3>
              <p className="text-xs text-slate-500">
                Fill customer details manually or auto-fill from an existing booking/account.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {clientSuggestions.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <UserCheck size={14} className="text-blue-600 shrink-0" />
                  <select
                    aria-label="Quick pick client"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handlePickClient(e.target.value);
                      e.target.value = '';
                    }}
                    className="min-h-[38px] max-w-[260px] rounded-btn border border-blue-200 bg-blue-50/70 px-3 text-xs font-medium text-blue-900"
                  >
                    <option value="">Auto-fill from Client / Booking...</option>
                    {clientSuggestions.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {form.editingId && (
                <button
                  type="button"
                  onClick={() => setForm(makeEmptyForm())}
                  className="btn-gold-outline min-h-[36px] px-3 py-1 text-xs"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 8 cols: Client + Line items */}
            <div className="lg:col-span-8 space-y-5">
              {/* Client Details */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Client Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Arjun Kumar"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Phone / WhatsApp <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    placeholder="client@example.com"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Business / Company Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sri Lakshmi Boutique"
                    value={form.customerCompany}
                    onChange={(e) => setForm({ ...form, customerCompany: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    City / Billing Address (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Bengaluru, Karnataka"
                    value={form.customerAddress}
                    onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Quick Preset Line Items */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700">
                  Quick Add Packages &amp; Add-ons:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_PACKAGES.map((pkg) => (
                    <button
                      key={pkg.slug}
                      type="button"
                      onClick={() =>
                        addPresetItem({
                          title: `${pkg.name} – ${pkg.subtitle}`,
                          description: pkg.invoiceDesc,
                          badge: `${pkg.deliveryDays} days`,
                          unitPriceRupees: Math.round(pkg.pricePaise / 100),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50/70 px-3 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                    >
                      <Plus size={12} />
                      <span>
                        {pkg.name} ({formatINR(pkg.pricePaise)})
                      </span>
                    </button>
                  ))}
                  {ADDITIONAL_SERVICES.slice(0, 4).map((addon) => (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() =>
                        addPresetItem({
                          title: addon.name,
                          description: addon.description,
                          badge: addon.priceLabel.includes('month') ? 'Monthly' : 'Add-on',
                          unitPriceRupees: Math.round((addon.pricePaise || 0) / 100),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                    >
                      <Plus size={12} />
                      <span>
                        {addon.name} ({addon.priceLabel})
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Items Editor */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Invoice Line Items ({form.items.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addPresetItem({
                        title: 'Custom Website Service',
                        description: '',
                        badge: 'Service',
                        unitPriceRupees: 999,
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <Plus size={14} />
                    <span>Add Blank Row</span>
                  </button>
                </div>

                {form.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2.5 rounded-xl border border-blue-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                        Item / Service Title
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateItem(idx, { title: e.target.value })}
                        placeholder="Website Development"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                        Description
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(idx, { description: e.target.value })}
                        placeholder="Details..."
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                        Tag / Timeline
                      </label>
                      <input
                        type="text"
                        value={item.badge}
                        onChange={(e) => updateItem(idx, { badge: e.target.value })}
                        placeholder="7 days"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) => updateItem(idx, { qty: Number(e.target.value || 1) })}
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1.5">
                      <div className="flex-1">
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.unitPriceRupees}
                          onChange={(e) =>
                            updateItem(idx, { unitPriceRupees: Number(e.target.value || 0) })
                          }
                          className={inputCls}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        aria-label={`Remove item ${idx + 1}`}
                        className="mt-4 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 4 cols: Meta, Discount, Tax, Summary */}
            <div className="lg:col-span-4 space-y-4 rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
              <div className="grid grid-cols-2 gap-2.5">
                {!form.editingId && (
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Invoice No. (leave blank for auto LOGAML-INV-...)
                    </label>
                    <input
                      type="text"
                      placeholder="Auto-generated LOGAML-INV-..."
                      value={form.invoiceNumber}
                      onChange={(e) =>
                        setForm({ ...form, invoiceNumber: e.target.value.toUpperCase() })
                      }
                      className={inputCls}
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Issue Date</label>
                  <input
                    type="date"
                    value={form.issuedAt}
                    onChange={(e) => setForm({ ...form, issuedAt: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className={inputCls}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Razorpay">Razorpay</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Txn / Ref ID
                  </label>
                  <input
                    type="text"
                    placeholder="UTR / pay_..."
                    value={form.transactionId}
                    onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Discount</label>
                  <div className="flex gap-1">
                    <select
                      value={form.discountType}
                      onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                      className="min-h-[40px] rounded-btn border border-blue-200 bg-slate-50 px-2 text-xs text-slate-900"
                    >
                      <option value="flat">₹</option>
                      <option value="percent">%</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={form.discountValue}
                      onChange={(e) =>
                        setForm({ ...form, discountValue: Number(e.target.value || 0) })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tax / GST (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={form.taxPercent}
                    onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value || 0) })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Invoice Notes (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-btn border border-blue-200 bg-white p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              {/* Totals Summary */}
              <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">
                    {formatINR(computed.subtotalPaise)}
                  </span>
                </div>
                {computed.discountPaise > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>– {formatINR(computed.discountPaise)}</span>
                  </div>
                )}
                {computed.taxPaise > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>GST ({form.taxPercent}%)</span>
                    <span>{formatINR(computed.taxPaise)}</span>
                  </div>
                )}
                <div className="border-t border-blue-100 pt-2 flex justify-between text-sm font-bold text-blue-700">
                  <span>Grand Total</span>
                  <span>{formatINR(computed.totalPaise)}</span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveInvoice('save')}
                  className="btn-gold w-full min-h-[42px] text-xs gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 size={15} />
                  <span>
                    {saving
                      ? 'Generating...'
                      : form.editingId
                        ? 'Update Invoice'
                        : 'Save Invoice'}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveInvoice('download')}
                    className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1 disabled:opacity-50"
                  >
                    <Download size={14} />
                    <span>Save &amp; PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveInvoice('whatsapp')}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-btn border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <MessageCircle size={14} />
                    <span>Save &amp; WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            subTab === 'custom'
              ? 'Search invoices by number, client name, phone, company...'
              : 'Search website orders by code, customer, package...'
          }
          className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-white pl-10 pr-4 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      </div>

      {/* Custom Invoices List */}
      {subTab === 'custom' && (
        <div className="space-y-3">
          {loading ? (
            <div className="h-44 rounded-card border border-blue-200 bg-white animate-pulse" />
          ) : filteredInvoices.length === 0 ? (
            <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
              No custom invoices yet. Fill the form above to generate &amp; share your first PDF invoice.
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const id = inv.invoiceNumber || inv.id;
              const isBusy = busyId === id;
              const emailSubject = encodeURIComponent(`${brand} Invoice ${id}`);
              const emailBody = encodeURIComponent(
                `Hello ${inv.customerName || 'Client'},\n\nPlease view/download your ${brand} invoice (${id}) for ${formatINR(inv.totalPaise)} here:\n${getPublicInvoicePdfUrl(id, inv.shareToken, true)}\n\nRegards,\n${site?.owner || 'Loganathan M'}`
              );
              return (
                <div
                  key={id}
                  className="card-luxury p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-bold text-blue-700">{id}</span>
                      <StatusBadge status={inv.status || 'paid'} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {inv.paymentMethod || 'UPI'}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatIST(inv.issuedAt || inv.createdAt, { timeStyle: undefined })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="font-semibold text-slate-900">{inv.customerName}</span>
                      {inv.customerCompany && (
                        <span className="text-slate-600">{inv.customerCompany}</span>
                      )}
                      {inv.customerPhone && (
                        <a href={`tel:${inv.customerPhone}`} className="text-blue-700 hover:underline">
                          {inv.customerPhone}
                        </a>
                      )}
                      {inv.customerEmail && (
                        <span className="text-slate-500">{inv.customerEmail}</span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      {(inv.items || []).map((it) => `${it.title} (${it.qty}x)`).join(' • ')} —{' '}
                      <strong className="text-blue-700 text-sm">{formatINR(inv.totalPaise)}</strong>
                    </p>
                  </div>

                  {/* Download & Share Actions */}
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDownloadCustom(inv, true)}
                      className="btn-gold-outline min-h-[38px] sm:min-h-[36px] px-3 py-1 text-xs gap-1 disabled:opacity-50"
                      title="Preview PDF"
                    >
                      <ExternalLink size={13} />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDownloadCustom(inv, false)}
                      className="btn-gold min-h-[38px] sm:min-h-[36px] px-3 py-1 text-xs gap-1 disabled:opacity-50"
                      title="Download PDF"
                    >
                      <Download size={13} />
                      <span>{isBusy ? 'Preparing...' : 'Download PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleWhatsappShareCustom(inv)}
                      className="inline-flex min-h-[38px] sm:min-h-[36px] items-center justify-center gap-1 rounded-btn border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      title="Share via WhatsApp"
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleNativeShareCustom(inv)}
                      className="btn-gold-outline min-h-[38px] sm:min-h-[36px] px-2.5 py-1 text-xs gap-1"
                      title="Share PDF File or Link"
                    >
                      <Share2 size={13} />
                      <span>Share</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyShareLinkCustom(inv)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-blue-200 bg-white text-slate-600 hover:text-blue-600"
                      aria-label={`Copy share link for ${id}`}
                      title="Copy PDF share link"
                    >
                      <Copy size={14} />
                    </button>

                    {inv.customerEmail && (
                      <a
                        href={`mailto:${inv.customerEmail}?subject=${emailSubject}&body=${emailBody}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-blue-200 bg-white text-slate-600 hover:text-blue-600"
                        aria-label={`Email invoice ${id}`}
                        title="Email client"
                      >
                        <Mail size={14} />
                      </a>
                    )}

                    {canManage && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkPaid(inv)}
                          className="inline-flex h-9 items-center rounded-btn border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                          title="Toggle Paid / Pending"
                        >
                          {inv.status === 'paid' ? 'Mark Pending' : 'Mark Paid'}
                        </button>
                        <button
                          type="button"
                          onClick={() => loadForEdit(inv)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
                          aria-label={`Edit ${id}`}
                          title="Edit invoice"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(inv)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-red-200 bg-white text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${id}`}
                          title="Delete invoice"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Website Razorpay Orders Invoices List */}
      {subTab === 'orders' && (
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-sm text-slate-500 shadow-card">
              No website orders found yet.
            </div>
          ) : (
            filteredOrders.map((o) => {
              const isBusy = busyId === o.id;
              return (
                <div
                  key={o.id}
                  className="card-luxury p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-bold text-blue-700">{o.id}</span>
                      <StatusBadge status={o.status} />
                      <span className="text-xs text-slate-500">
                        {formatIST(o.createdAt, { timeStyle: undefined })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">
                      <strong>{o.customerName}</strong> ({o.customerEmail}) • {o.packageName} •{' '}
                      <strong className="text-blue-700">{formatINR(o.totalPaise)}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDownloadOrderInvoice(o)}
                      className="btn-gold min-h-[36px] px-3 py-1 text-xs gap-1 disabled:opacity-50"
                    >
                      <Download size={13} />
                      <span>{isBusy ? 'Preparing...' : 'Download PDF'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleShareOrderInvoice(o, 'whatsapp')}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-btn border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleShareOrderInvoice(o, 'native')}
                      className="btn-gold-outline min-h-[36px] px-2.5 py-1 text-xs gap-1"
                    >
                      <Share2 size={13} />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleShareOrderInvoice(o, 'copy')}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-blue-200 bg-white text-slate-600 hover:text-blue-600"
                      aria-label={`Copy share link for ${o.id}`}
                      title="Copy PDF share link"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title={`Delete invoice ${deleteTarget?.invoiceNumber || deleteTarget?.id || ''}?`}
        description="This permanently removes this custom invoice and invalidates its shared PDF link."
        confirmLabel="Delete Invoice"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

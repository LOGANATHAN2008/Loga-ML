import {
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CLIENT_SETTINGS_DEFAULTS, deepMergeDefaults } from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import { publishLocalSettingsUpdate } from '../../../context/SettingsContext';
import {
  deleteAdminItem,
  fetchAdminPackages,
  fetchAdminSettingsDoc,
  saveAdminSettingsDoc,
  setFeaturedPackageApi,
  upsertAdminItem,
} from '../../../services/api';
import { formatINR } from '../../../utils/format';
import ConfirmDialog from '../ui/ConfirmDialog';
import StatusBadge from '../ui/StatusBadge';

function makeEmptyPkgForm(nextSort = 5) {
  return {
    editingSlug: null,
    slug: '',
    name: '',
    subtitle: '',
    badge: '',
    invoiceDesc: '',
    footnote: '',
    priceRupees: 999,
    originalPriceRupees: '',
    deliveryDays: 7,
    featuresText: 'Custom responsive layout\nContact form & WhatsApp\nMobile optimization',
    isFeatured: false,
    isActive: true,
    sortOrder: nextSort,
  };
}

export default function AdminPackagesPanel({ canManage = true }) {
  const { getToken } = useAuth();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => makeEmptyPkgForm());
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busySlug, setBusySlug] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Comparison Table State (stored in settings/offers.comparisonRows)
  const [offersDoc, setOffersDoc] = useState(CLIENT_SETTINGS_DEFAULTS.offers);
  const [comparisonRows, setComparisonRows] = useState(CLIENT_SETTINGS_DEFAULTS.offers.comparisonRows);
  const [savingComparison, setSavingComparison] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const [pkgRes, offersRes] = await Promise.all([
        fetchAdminPackages(token),
        fetchAdminSettingsDoc('offers', token).catch(() => null),
      ]);
      setPackages(pkgRes.data || []);
      if (offersRes?.data) {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, offersRes.data);
        setOffersDoc(merged);
        if (Array.isArray(merged.comparisonRows) && merged.comparisonRows.length > 0) {
          setComparisonRows(merged.comparisonRows);
        }
      }
    } catch (err) {
      toast.error(err.message || 'Unable to load packages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCreate = () => {
    setForm(makeEmptyPkgForm(packages.length + 1));
    setShowForm(true);
  };

  const startEdit = (pkg) => {
    const slug = pkg.slug || pkg.id;
    setForm({
      editingSlug: slug,
      slug,
      name: pkg.name || '',
      subtitle: pkg.subtitle || '',
      badge: pkg.badge || '',
      invoiceDesc: pkg.invoiceDesc || '',
      footnote: pkg.footnote || '',
      priceRupees: Math.round(Number(pkg.pricePaise || 0) / 100),
      originalPriceRupees: pkg.originalPricePaise
        ? Math.round(Number(pkg.originalPricePaise) / 100)
        : '',
      deliveryDays: Number(pkg.deliveryDays || 7),
      featuresText: (pkg.features || []).join('\n'),
      isFeatured: Boolean(pkg.isFeatured),
      isActive: pkg.isActive !== false,
      sortOrder: Number(pkg.sortOrder || 1),
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    const cleanSlug = (
      form.editingSlug ||
      form.slug ||
      form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    )
      .trim()
      .toLowerCase();
    const features = form.featuresText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    if (!cleanSlug || !form.name.trim()) {
      toast.error('Package name and slug are required.');
      return;
    }
    if (features.length === 0) {
      toast.error('Please include at least one feature line.');
      return;
    }

    const pricePaise = Math.max(100, Math.round(Number(form.priceRupees || 0) * 100));
    const originalPricePaise =
      form.originalPriceRupees !== '' && Number(form.originalPriceRupees) > 0
        ? Math.round(Number(form.originalPriceRupees) * 100)
        : null;

    setSaving(true);
    try {
      const token = await getToken();
      const payload = {
        slug: cleanSlug,
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        badge: form.badge.trim(),
        invoiceDesc: form.invoiceDesc.trim() || `${form.name.trim()} website package`,
        footnote: form.footnote.trim(),
        pricePaise,
        originalPricePaise,
        deliveryDays: Math.max(1, Math.round(Number(form.deliveryDays || 5))),
        features,
        isFeatured: Boolean(form.isFeatured),
        isActive: Boolean(form.isActive),
        sortOrder: Number(form.sortOrder || 1),
      };

      await upsertAdminItem('packages', payload, token, cleanSlug);
      if (payload.isFeatured) {
        await setFeaturedPackageApi(cleanSlug, token);
      }
      toast.success(
        form.editingSlug
          ? `Package "${payload.name}" (${formatINR(pricePaise)}) updated live!`
          : `Package "${payload.name}" created live!`
      );
      setShowForm(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save package.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (pkg) => {
    const slug = pkg.slug || pkg.id;
    setBusySlug(slug);
    try {
      const token = await getToken();
      const nextActive = pkg.isActive === false;
      const payload = {
        slug,
        name: pkg.name,
        subtitle: pkg.subtitle || '',
        badge: pkg.badge || '',
        invoiceDesc: pkg.invoiceDesc || '',
        footnote: pkg.footnote || '',
        pricePaise: Number(pkg.pricePaise),
        originalPricePaise: pkg.originalPricePaise || null,
        deliveryDays: Number(pkg.deliveryDays || 7),
        features: Array.isArray(pkg.features) && pkg.features.length ? pkg.features : [pkg.name],
        isFeatured: Boolean(pkg.isFeatured),
        isActive: nextActive,
        sortOrder: Number(pkg.sortOrder || 1),
      };
      await upsertAdminItem('packages', payload, token, slug);
      setPackages((prev) =>
        prev.map((p) => ((p.slug || p.id) === slug ? { ...p, isActive: nextActive } : p))
      );
      toast.success(`${pkg.name} ${nextActive ? 'enabled' : 'disabled'} cleanly!`);
    } catch (err) {
      toast.error(err.message || 'Toggle failed.');
    } finally {
      setBusySlug('');
    }
  };

  const handleSetMostPopular = async (pkg) => {
    const slug = pkg.slug || pkg.id;
    setBusySlug(slug);
    try {
      const token = await getToken();
      const res = await setFeaturedPackageApi(slug, token);
      setPackages(res.data || []);
      toast.success(`"${pkg.name}" marked as Most Popular!`);
    } catch (err) {
      toast.error(err.message || 'Unable to update Most Popular.');
    } finally {
      setBusySlug('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const slug = deleteTarget.slug || deleteTarget.id;
    setDeleting(true);
    try {
      const token = await getToken();
      await deleteAdminItem('packages', slug, token);
      setPackages((prev) => prev.filter((p) => (p.slug || p.id) !== slug));
      toast.success(`Package "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const updateCompRow = (idx, patch) => {
    setComparisonRows((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const updateCompCell = (idx, pkgSlug, rawVal) => {
    const parsed = rawVal === '__TRUE__' ? true : rawVal === '__FALSE__' ? false : rawVal;
    setComparisonRows((prev) =>
      prev.map((row, i) =>
        i === idx ? { ...row, values: { ...(row.values || {}), [pkgSlug]: parsed } } : row
      )
    );
  };

  const saveComparisonMatrix = async () => {
    setSavingComparison(true);
    try {
      const token = await getToken();
      const nextDoc = { ...offersDoc, comparisonRows };
      const res = await saveAdminSettingsDoc('offers', nextDoc, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, res.data);
      setOffersDoc(merged);
      publishLocalSettingsUpdate('offers', merged);
      toast.success('Package comparison table saved live!');
    } catch (err) {
      toast.error(err.message || 'Unable to save comparison table.');
    } finally {
      setSavingComparison(false);
    }
  };

  const inputCls =
    'min-h-[40px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Package &amp; Pricing Management
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Add packages, change INR prices (e.g. Basic ₹599 → ₹799), update features/delivery days, toggle visibility, or set Most Popular live.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={startCreate}
            className="btn-gold min-h-[40px] px-4 py-2 text-xs gap-1.5"
          >
            <Plus size={15} />
            <span>Add New Package</span>
          </button>
        )}
      </div>

      {/* Add / Edit Package Form */}
      {showForm && canManage && (
        <form
          onSubmit={handleSavePackage}
          className="rounded-card border border-blue-300 bg-white p-5 sm:p-6 shadow-card space-y-4"
        >
          <div className="flex items-center justify-between border-b border-blue-100 pb-3">
            <h3 className="font-heading text-base font-bold text-slate-900">
              {form.editingSlug ? `Edit Package: ${form.name}` : 'Create New Package'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Package Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Basic"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">URL Slug *</label>
              <input
                type="text"
                disabled={Boolean(form.editingSlug)}
                placeholder="basic"
                value={form.slug}
                onChange={(e) =>
                  setForm({
                    ...form,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                  })
                }
                className={`${inputCls} disabled:opacity-60`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Subtitle</label>
              <input
                type="text"
                placeholder="Starter Website"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Top Badge</label>
              <input
                type="text"
                placeholder="Most Popular / Best Value"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Selling Price (INR ₹) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={form.priceRupees}
                onChange={(e) => setForm({ ...form, priceRupees: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Original Strike Price (Optional ₹)
              </label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 999"
                value={form.originalPriceRupees}
                onChange={(e) => setForm({ ...form, originalPriceRupees: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Delivery Days *</label>
              <input
                type="number"
                required
                min={1}
                value={form.deliveryDays}
                onChange={(e) => setForm({ ...form, deliveryDays: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Sort Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value || 1) })}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Invoice Description
              </label>
              <input
                type="text"
                placeholder="Short summary printed inside PDF invoices"
                value={form.invoiceDesc}
                onChange={(e) => setForm({ ...form, invoiceDesc: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Footnote</label>
              <input
                type="text"
                placeholder="e.g. Starting price • Domain & hosting extra"
                value={form.footnote}
                onChange={(e) => setForm({ ...form, footnote: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Included Features (one per line) *
            </label>
            <textarea
              rows={5}
              required
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                <span>Package Enabled on Public Site</span>
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                <span>Highlight as Most Popular</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-gold-outline min-h-[40px] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-gold min-h-[40px] px-4 py-2 text-xs gap-1.5 disabled:opacity-50"
              >
                <Check size={14} />
                <span>{saving ? 'Saving...' : 'Save Package Live'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Packages Cards Grid */}
      {loading ? (
        <div className="h-56 rounded-card border border-blue-200 bg-white animate-pulse" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {packages.map((pkg) => {
            const slug = pkg.slug || pkg.id;
            const active = pkg.isActive !== false;
            const busy = busySlug === slug;
            return (
              <div
                key={slug}
                className={`card-luxury p-5 flex flex-col justify-between gap-4 ${
                  !active ? 'opacity-65 bg-slate-50' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          {pkg.name}
                          {pkg.subtitle ? ` – ${pkg.subtitle}` : ''}
                        </h3>
                        {pkg.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            <Star size={11} className="fill-amber-500 text-amber-500" />
                            MOST POPULAR
                          </span>
                        )}
                        <StatusBadge status={active ? 'active' : 'disabled'} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Slug: <code>/{slug}</code> • Delivery: <strong>{pkg.deliveryDays} days</strong>
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-heading text-xl font-bold text-blue-700">
                        {formatINR(pkg.pricePaise)}
                      </p>
                      {pkg.originalPricePaise > pkg.pricePaise && (
                        <p className="text-xs text-slate-400 line-through">
                          {formatINR(pkg.originalPricePaise)}
                        </p>
                      )}
                    </div>
                  </div>

                  <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-600">
                    {(pkg.features || []).map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <Check size={12} className="text-blue-600 shrink-0" />
                        <span className="truncate">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {canManage && (
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center border-t border-blue-100 pt-3">
                    <button
                      type="button"
                      onClick={() => startEdit(pkg)}
                      className="col-span-2 sm:col-span-1 btn-gold-outline min-h-[38px] sm:min-h-[34px] px-3 py-1 text-xs gap-1"
                    >
                      <Pencil size={13} />
                      <span>Edit Price / Features</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy || pkg.isFeatured}
                      onClick={() => handleSetMostPopular(pkg)}
                      className="btn-gold-outline min-h-[38px] sm:min-h-[34px] px-3 py-1 text-xs gap-1 disabled:opacity-50"
                    >
                      <Star size={13} />
                      <span>{pkg.isFeatured ? 'Most Popular' : 'Set Most Popular'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleActive(pkg)}
                      className={`inline-flex min-h-[38px] sm:min-h-[34px] items-center justify-center gap-1 rounded-btn border px-3 py-1 text-xs font-semibold ${
                        active
                          ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {active ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{active ? 'Disable' : 'Enable'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(pkg)}
                      aria-label={`Delete package ${pkg.name}`}
                      className="col-span-2 sm:col-span-1 sm:ml-auto inline-flex min-h-[38px] sm:h-8 sm:w-8 items-center justify-center gap-1.5 rounded-btn border border-red-200 bg-red-50/50 sm:bg-white text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                      <span className="sm:hidden">Delete Package</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Package Comparison Table Manager */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-base font-bold text-slate-900">
              Package Comparison Table Manager
            </h3>
            <p className="text-xs text-slate-600">
              Customize the side-by-side comparison matrix displayed on <code>/packages</code>. Use <code>__TRUE__</code> for checkmark, <code>__FALSE__</code> for dash, or custom text.
            </p>
          </div>
          {canManage && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setComparisonRows((prev) => [
                    ...prev,
                    { feature: 'New Capability', values: { basic: false, standard: true, premium: true, 'e-commerce': true } },
                  ])
                }
                className="btn-gold-outline min-h-[36px] px-3 py-1 text-xs gap-1"
              >
                <Plus size={14} />
                <span>Add Row</span>
              </button>
              <button
                type="button"
                disabled={savingComparison}
                onClick={saveComparisonMatrix}
                className="btn-gold min-h-[36px] px-3.5 py-1 text-xs gap-1 disabled:opacity-50"
              >
                <Save size={14} />
                <span>{savingComparison ? 'Saving...' : 'Save Table'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-blue-100 bg-blue-50 text-blue-800">
                <th className="px-3 py-2.5">Capability Row</th>
                {packages.map((p) => (
                  <th key={p.slug || p.id} className="px-2 py-2.5 text-center">
                    {p.name}
                  </th>
                ))}
                <th className="px-2 py-2.5 text-right">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100">
              {comparisonRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  <td className="p-2">
                    <input
                      type="text"
                      value={row.feature}
                      onChange={(e) => updateCompRow(rIdx, { feature: e.target.value })}
                      className={inputCls}
                    />
                  </td>
                  {packages.map((p) => {
                    const slug = p.slug || p.id;
                    const raw = row.values?.[slug];
                    const strVal =
                      raw === true ? '__TRUE__' : raw === false || raw === undefined ? '__FALSE__' : String(raw);
                    return (
                      <td key={slug} className="p-2">
                        <input
                          type="text"
                          value={strVal}
                          onChange={(e) => updateCompCell(rIdx, slug, e.target.value)}
                          className={`${inputCls} text-center`}
                        />
                      </td>
                    );
                  })}
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setComparisonRows((prev) => prev.filter((_, idx) => idx !== rIdx))
                      }
                      className="text-red-600 hover:opacity-75 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title={`Delete package "${deleteTarget?.name || ''}"?`}
        description="Customers will no longer be able to purchase this package on the website."
        confirmLabel="Delete Package"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

import { Copy, FileText, Plus, Sparkles, Tag, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CLIENT_SETTINGS_DEFAULTS, deepMergeDefaults } from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import { publishLocalSettingsUpdate } from '../../../context/SettingsContext';
import {
  deleteAdminItem,
  fetchAdminCollection,
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  saveAdminSettingsDoc,
  upsertAdminItem,
} from '../../../services/api';
import { formatINR } from '../../../utils/format';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';
import StatusBadge from '../ui/StatusBadge';

export default function AdminOffersPanel({ onOpenInvoices, canManage = true }) {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.offers);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.offers);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent',
    value: 15,
    maxUses: 100,
    offerType: 'festival',
    title: '',
    expiresAt: '',
    isActive: true,
  });

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) =>
        Promise.all([
          fetchAdminSettingsDoc('offers', token),
          fetchAdminCollection('coupons', { limit: 50 }, token),
        ])
      )
      .then(([offersRes, couponsRes]) => {
        if (!active) return;
        if (offersRes?.data) {
          const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, offersRes.data);
          setSavedDoc(merged);
          setForm(merged);
        }
        setCoupons(couponsRes?.data || []);
      })
      .catch((err) => toast.error(err.message || 'Unable to load offers & coupons.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const handleSaveOffers = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('offers', form, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, res.data);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('offers', merged);
      toast.success('Dynamic pricing & offers saved live!');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetOffers = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('offers', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('offers', merged);
    toast.success('Offers reset to default.');
  };

  const generateRandomCode = () => {
    const prefix =
      newCoupon.offerType === 'festival'
        ? 'FEST'
        : newCoupon.offerType === 'early_bird'
          ? 'EARLY'
          : newCoupon.offerType === 'bulk'
            ? 'BULK'
            : 'LOGA';
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    setNewCoupon((prev) => ({ ...prev, code: `${prefix}${rand}` }));
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) {
      toast.error('Please enter or generate a coupon code.');
      return;
    }
    try {
      const token = await getToken();
      const payload = {
        code: newCoupon.code.trim().toUpperCase(),
        type: newCoupon.type,
        value:
          newCoupon.type === 'flat'
            ? Math.max(100, Math.round(Number(newCoupon.value) * 100))
            : Math.min(90, Math.max(1, Math.round(Number(newCoupon.value)))),
        maxUses: newCoupon.maxUses ? Number(newCoupon.maxUses) : null,
        offerType: newCoupon.offerType,
        title: newCoupon.title.trim(),
        expiresAt: newCoupon.expiresAt || null,
        isActive: newCoupon.isActive,
      };
      await upsertAdminItem('coupons', payload, token, payload.code);
      const listRes = await fetchAdminCollection('coupons', { limit: 50 }, token);
      setCoupons(listRes.data || []);
      setNewCoupon({
        code: '',
        type: 'percent',
        value: 15,
        maxUses: 100,
        offerType: 'festival',
        title: '',
        expiresAt: '',
        isActive: true,
      });
      toast.success(`Offer coupon ${payload.code} saved!`);
    } catch (err) {
      toast.error(err.message || 'Unable to save coupon.');
    }
  };

  const handleDeleteCoupon = async (code) => {
    try {
      const token = await getToken();
      await deleteAdminItem('coupons', code, token);
      setCoupons((prev) => prev.filter((c) => c.id !== code));
      toast.success(`Coupon ${code} removed.`);
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const inputCls =
    'min-h-[40px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <div className="space-y-6">
      <SettingsEditorFrame
        docId="offers"
        title="Advanced Pricing, Offers & Discounts"
        description="Configure automatic festival discounts, limited-time countdowns, early-bird slots, and bulk multi-site rules."
        dirty={dirty}
        saving={saving}
        draftValue={form}
        previewPath="/packages"
        onSave={handleSaveOffers}
        onReset={handleResetOffers}
        onRestored={(data) => {
          const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.offers, data);
          setSavedDoc(merged);
          setForm(merged);
          publishLocalSettingsUpdate('offers', merged);
        }}
      >
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Festival / Limited-Time Dynamic Pricing */}
          <div className="lg:col-span-2 rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles size={16} className="text-blue-600" />
                <span>Festival &amp; Limited-Time Dynamic Pricing</span>
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.festivalOffer?.enabled)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: { ...form.festivalOffer, enabled: e.target.checked },
                    })
                  }
                />
                <span>Active</span>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Offer Title</label>
                <input
                  type="text"
                  value={form.festivalOffer?.title || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: { ...form.festivalOffer, title: e.target.value },
                    })
                  }
                  placeholder="Diwali Flash Sale"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Badge Text</label>
                <input
                  type="text"
                  value={form.festivalOffer?.badgeText || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: { ...form.festivalOffer, badgeText: e.target.value },
                    })
                  }
                  placeholder="LIMITED OFFER"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Discount Percent (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={form.festivalOffer?.discountPercent || 0}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: {
                        ...form.festivalOffer,
                        discountPercent: Number(e.target.value || 0),
                      },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Promo Code (if not auto-applied)
                </label>
                <input
                  type="text"
                  value={form.festivalOffer?.couponCode || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: {
                        ...form.festivalOffer,
                        couponCode: e.target.value.toUpperCase(),
                      },
                    })
                  }
                  placeholder="DIWALI20"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Starts At</label>
                <input
                  type="datetime-local"
                  value={form.festivalOffer?.startsAt || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: { ...form.festivalOffer, startsAt: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ends At</label>
                <input
                  type="datetime-local"
                  value={form.festivalOffer?.endsAt || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      festivalOffer: { ...form.festivalOffer, endsAt: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-xs">
              <div>
                <span className="font-semibold text-slate-900 block">
                  Auto-Apply Discount Across Packages &amp; Checkout
                </span>
                <span className="text-slate-600">
                  Automatically discounts package cards with strikethrough pricing and applies during Razorpay checkout.
                </span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form.festivalOffer?.autoApply)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    festivalOffer: { ...form.festivalOffer, autoApply: e.target.checked },
                  })
                }
              />
            </label>
          </div>

          {/* Early Bird, Bulk & Custom Quote */}
          <div className="space-y-4">
            <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm font-bold text-slate-900">Early-Bird Offer</h3>
                <input
                  type="checkbox"
                  checked={Boolean(form.earlyBird?.enabled)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      earlyBird: { ...form.earlyBird, enabled: e.target.checked },
                    })
                  }
                />
              </div>
              <input
                type="text"
                placeholder="Early-Bird Launch Bonus"
                value={form.earlyBird?.title || ''}
                onChange={(e) =>
                  setForm({ ...form, earlyBird: { ...form.earlyBird, title: e.target.value } })
                }
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                    Discount %
                  </label>
                  <input
                    type="number"
                    value={form.earlyBird?.discountPercent || 0}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        earlyBird: {
                          ...form.earlyBird,
                          discountPercent: Number(e.target.value || 0),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                    Slots Left
                  </label>
                  <input
                    type="number"
                    value={form.earlyBird?.maxSlotsLeft || 0}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        earlyBird: {
                          ...form.earlyBird,
                          maxSlotsLeft: Number(e.target.value || 0),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm font-bold text-slate-900">Bulk Order Discount</h3>
                <input
                  type="checkbox"
                  checked={Boolean(form.bulkDiscount?.enabled)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bulkDiscount: { ...form.bulkDiscount, enabled: e.target.checked },
                    })
                  }
                />
              </div>
              <input
                type="text"
                value={form.bulkDiscount?.label || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bulkDiscount: { ...form.bulkDiscount, label: e.target.value },
                  })
                }
                placeholder="Order 2+ websites & get 15% off"
                className={inputCls}
              />
            </div>

            {onOpenInvoices && (
              <button
                type="button"
                onClick={onOpenInvoices}
                className="btn-gold-outline w-full min-h-[42px] text-xs gap-1.5"
              >
                <FileText size={14} />
                <span>Open Custom Quotation / Invoice Builder</span>
              </button>
            )}
          </div>
        </div>
      </SettingsEditorFrame>

      {/* Coupon Code Generator */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <h3 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
          <Tag size={16} className="text-blue-600" />
          <span>Coupon Code Generator &amp; Active Campaigns</span>
        </h3>

        {canManage && (
          <form onSubmit={handleCreateCoupon} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2 flex gap-1.5">
              <input
                type="text"
                required
                placeholder="CODE (e.g. DIWALI20)"
                value={newCoupon.code}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                }
                className={`${inputCls} uppercase`}
              />
              <button
                type="button"
                onClick={generateRandomCode}
                title="Auto-generate code"
                className="btn-gold-outline min-h-[40px] px-3 py-1 text-xs shrink-0"
              >
                <Wand2 size={14} />
              </button>
            </div>

            <select
              value={newCoupon.offerType}
              onChange={(e) => setNewCoupon({ ...newCoupon, offerType: e.target.value })}
              className={inputCls}
            >
              <option value="festival">Festival</option>
              <option value="limited_time">Limited Time</option>
              <option value="early_bird">Early Bird</option>
              <option value="bulk">Bulk Order</option>
              <option value="coupon">Standard Coupon</option>
            </select>

            <select
              value={newCoupon.type}
              onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
              className={inputCls}
            >
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>

            <input
              type="number"
              required
              min={1}
              placeholder={newCoupon.type === 'percent' ? '% Off (e.g. 15)' : '₹ Off (e.g. 500)'}
              value={newCoupon.value}
              onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })}
              className={inputCls}
            />

            <input
              type="date"
              value={newCoupon.expiresAt}
              onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
              className={inputCls}
            />

            <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                placeholder="Optional offer campaign note (e.g. Diwali 2026 Special)"
                value={newCoupon.title}
                onChange={(e) => setNewCoupon({ ...newCoupon, title: e.target.value })}
                className={`${inputCls} max-w-md`}
              />
              <button type="submit" className="btn-gold min-h-[40px] px-4 py-2 text-xs gap-1">
                <Plus size={14} />
                <span>Create / Update Offer Coupon</span>
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-blue-100 bg-slate-50/70 p-3.5 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-blue-700">{c.id}</span>
                  <StatusBadge status={c.offerType || 'coupon'} />
                </div>
                <p className="text-slate-600">
                  {c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} • Used{' '}
                  {c.usedCount || 0}/{c.maxUses || '∞'}
                </p>
                {c.title && <p className="text-[11px] text-slate-500 truncate">{c.title}</p>}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(c.id);
                    toast.success(`Copied ${c.id}`);
                  }}
                  className="p-1.5 rounded border border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
                  title="Copy code"
                >
                  <Copy size={13} />
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(c.id)}
                    className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50"
                    title="Delete coupon"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

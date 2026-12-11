import { CheckCircle2, Clock, Power, PowerOff, ShieldCheck, Sliders, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CLIENT_SETTINGS_DEFAULTS, deepMergeDefaults } from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import { publishLocalSettingsUpdate, useSettings } from '../../../context/SettingsContext';
import {
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  saveAdminSettingsDoc,
} from '../../../services/api';
import { isMaintenanceActive } from '../../../utils/maintenance';
import MaintenanceScreen from '../../layout/MaintenanceScreen';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

const FEATURE_SWITCHES = [
  { key: 'liveChat', label: '24/7 Chatbot & Live Support Widget' },
  { key: 'whatsappButton', label: 'Floating WhatsApp Action' },
  { key: 'announcementBar', label: 'Top Announcement Ticker Bar' },
  { key: 'coupons', label: 'Promo Coupons at Checkout' },
  { key: 'referrals', label: 'Customer Referral Rewards' },
  { key: 'reviews', label: 'Verified Project Reviews' },
  { key: 'testimonials', label: 'Public Testimonials Section' },
  { key: 'searchServices', label: 'Services Search Filter' },
  { key: 'cookieBanner', label: 'GDPR / Cookie Consent Banner' },
  { key: 'darkMode', label: 'Public Dark Mode Support' },
];

export default function AdminMaintenancePanel() {
  const { getToken } = useAuth();
  const site = useSettings('site');
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.features);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.features);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('features', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.features, res.data);
        setSavedDoc(merged);
        setForm(merged);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Maintenance settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);
  const m = form.maintenanceMode || CLIENT_SETTINGS_DEFAULTS.features.maintenanceMode;
  const activeNow = isMaintenanceActive(m);

  const persistFeatures = async (nextPayload, successMsg) => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('features', nextPayload, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.features, res.data || nextPayload);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('features', merged);
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.message || 'Unable to save Maintenance settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleInstantToggle = () => {
    const nextEnabled = !m.enabled;
    const next = {
      ...form,
      maintenanceMode: {
        ...m,
        enabled: nextEnabled,
      },
    };
    setForm(next);
    persistFeatures(
      next,
      nextEnabled
        ? 'Under Maintenance Mode turned ON live for all visitors!'
        : 'Website is now LIVE again!'
    );
  };

  const handleSave = () => persistFeatures(form, 'Maintenance & Feature settings saved live!');

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('features', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.features, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('features', merged);
  };

  const updateMaintenance = (patch) => {
    setForm({
      ...form,
      maintenanceMode: {
        ...m,
        ...patch,
      },
    });
  };

  if (loading) {
    return <div className="h-72 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const inputCls =
    'min-h-[40px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <SettingsEditorFrame
      docId="features"
      title="Under Maintenance & Feature Toggles"
      description="Instantly put the public website & client portal under scheduled maintenance in real time while keeping Admin Studio open."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath="/"
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.features, data);
        setSavedDoc(merged);
        setForm(merged);
        publishLocalSettingsUpdate('features', merged);
      }}
    >
      {/* Instant Real-Time Maintenance Switch */}
      <div
        className={`rounded-card border p-5 shadow-card flex flex-wrap items-center justify-between gap-4 ${
          activeNow
            ? 'border-amber-300 bg-amber-50/70'
            : 'border-emerald-200 bg-emerald-50/50'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
              activeNow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {activeNow ? <Wrench size={24} className="animate-pulse" /> : <CheckCircle2 size={24} />}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Live Storefront Status
            </p>
            <h3 className="font-heading text-base font-bold text-slate-900">
              {activeNow
                ? 'Under Maintenance Mode ACTIVE (Real-time)'
                : m.enabled
                  ? 'Maintenance Enabled (Waiting for Scheduled Start Time)'
                  : 'Website is ONLINE for All Visitors'}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Changes propagate across all open visitor browsers immediately via Firestore real-time sync.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleInstantToggle}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-btn px-5 text-xs font-bold text-white shadow-sm transition-all disabled:opacity-60 ${
            m.enabled ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
          }`}
        >
          {m.enabled ? <Power size={16} /> : <PowerOff size={16} />}
          <span>{m.enabled ? 'Go Live Now (Turn OFF)' : 'Enable Maintenance Now (Turn ON)'}</span>
        </button>
      </div>

      {/* Main Content Editor + Live Preview */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900 flex items-center gap-2">
            <Wrench size={16} className="text-blue-600" />
            <span>Maintenance Screen Customization</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Headline</label>
              <input
                type="text"
                value={m.title || ''}
                onChange={(e) => updateMaintenance({ title: e.target.value })}
                placeholder="We Are Upgrading Our Website"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Visitor Message</label>
              <textarea
                rows={3}
                value={m.message || ''}
                onChange={(e) => updateMaintenance({ message: e.target.value })}
                placeholder="We are performing scheduled maintenance and will be back online shortly."
                className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Estimated Return Time / ETA (Optional)
              </label>
              <input
                type="text"
                value={m.eta || ''}
                onChange={(e) => updateMaintenance({ eta: e.target.value })}
                placeholder="e.g. Back in ~30 minutes or 12 Dec, 10:00 AM IST"
                className={inputCls}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                  <Clock size={12} className="text-blue-600" />
                  <span>Schedule Start (Optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={m.startsAt || ''}
                  onChange={(e) => updateMaintenance({ startsAt: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                  <Clock size={12} className="text-blue-600" />
                  <span>Schedule End (Optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={m.endsAt || ''}
                  onChange={(e) => updateMaintenance({ endsAt: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 pt-1">
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2.5">
                <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <ShieldCheck size={14} className="text-blue-600" />
                  <span>Allow Admins to View Site</span>
                </span>
                <input
                  type="checkbox"
                  checked={m.allowAdmins !== false}
                  onChange={(e) => updateMaintenance({ allowAdmins: e.target.checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2.5">
                <span className="font-semibold text-slate-800">Show WhatsApp &amp; Email Support</span>
                <input
                  type="checkbox"
                  checked={m.showContact !== false}
                  onChange={(e) => updateMaintenance({ showContact: e.target.checked })}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Live Visitor Preview */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Live Visitor Screen Preview
          </p>
          <MaintenanceScreen maintenance={m} site={site} embedded />
        </div>
      </div>

      {/* Site Feature Toggles */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <Sliders size={16} className="text-blue-600" />
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Global Feature Switches
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {FEATURE_SWITCHES.map((feat) => (
            <label
              key={feat.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50/70 px-3.5 py-3 hover:bg-blue-50/50"
            >
              <span className="font-semibold text-slate-800">{feat.label}</span>
              <input
                type="checkbox"
                checked={form[feat.key] !== false && (feat.key === 'darkMode' ? Boolean(form[feat.key]) : true)}
                onChange={(e) => setForm({ ...form, [feat.key]: e.target.checked })}
                className="h-4 w-4 rounded border-blue-300 text-blue-600"
              />
            </label>
          ))}
        </div>
      </div>
    </SettingsEditorFrame>
  );
}

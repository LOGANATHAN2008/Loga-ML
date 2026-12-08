import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CLIENT_SETTINGS_DEFAULTS, deepMergeDefaults } from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import { publishLocalSettingsUpdate } from '../../../context/SettingsContext';
import {
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  saveAdminSettingsDoc,
} from '../../../services/api';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

export default function AdminNavigationSettingsPanel() {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.navigation);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.navigation);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('navigation', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.navigation, res.data);
        setSavedDoc(merged);
        setForm(merged);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Navigation settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const navLinks = form.navbar?.links || [];

  const updateNavLink = (index, patch) => {
    const next = navLinks.map((lnk, i) => (i === index ? { ...lnk, ...patch } : lnk));
    setForm({ ...form, navbar: { ...form.navbar, links: next } });
  };

  const moveNavLink = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= navLinks.length) return;
    const copy = [...navLinks];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setForm({ ...form, navbar: { ...form.navbar, links: copy } });
  };

  const addNavLink = () => {
    setForm({
      ...form,
      navbar: {
        ...form.navbar,
        links: [
          ...navLinks,
          { label: 'New Link', to: '/services', external: false, newTab: false },
        ],
      },
    });
  };

  const removeNavLink = (index) => {
    setForm({
      ...form,
      navbar: {
        ...form.navbar,
        links: navLinks.filter((_, i) => i !== index),
      },
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('navigation', form, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.navigation, res.data);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('navigation', merged);
      toast.success('Navigation & Footer updated live!');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('navigation', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.navigation, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('navigation', merged);
    toast.success('Navigation reset to default.');
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const inputCls =
    'min-h-[38px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <SettingsEditorFrame
      docId="navigation"
      title="Navbar, Footer & Floating CTA"
      description="Add, rename, reorder, or hide navigation links and customize CTA labels live."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath="/"
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.navigation, data);
        setSavedDoc(merged);
        setForm(merged);
        publishLocalSettingsUpdate('navigation', merged);
      }}
    >
      <div className="space-y-6">
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-bold text-slate-900">Top Navbar Links</h3>
            <button type="button" onClick={addNavLink} className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs gap-1">
              <Plus size={14} />
              <span>Add Link</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {navLinks.map((lnk, idx) => (
              <div
                key={`${idx}-${lnk.label}`}
                className="grid gap-2.5 rounded-xl border border-blue-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={lnk.label || ''}
                    onChange={(e) => updateNavLink(idx, { label: e.target.value })}
                    placeholder="Label"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={lnk.to || ''}
                    onChange={(e) => updateNavLink(idx, { to: e.target.value })}
                    placeholder="/path or https://..."
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-3 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(lnk.newTab)}
                      onChange={(e) => updateNavLink(idx, { newTab: e.target.checked })}
                    />
                    <span>New tab</span>
                  </label>
                </div>
                <div className="sm:col-span-2 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveNavLink(idx, -1)}
                    aria-label="Move up"
                    className="rounded p-1.5 text-slate-600 hover:bg-white disabled:opacity-30"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === navLinks.length - 1}
                    onClick={() => moveNavLink(idx, 1)}
                    aria-label="Move down"
                    className="rounded p-1.5 text-slate-600 hover:bg-white disabled:opacity-30"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNavLink(idx)}
                    aria-label="Remove link"
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Navbar CTA Label</label>
              <input
                type="text"
                value={form.navbar?.ctaLabel || ''}
                onChange={(e) =>
                  setForm({ ...form, navbar: { ...form.navbar, ctaLabel: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Navbar CTA Target</label>
              <input
                type="text"
                value={form.navbar?.ctaLink || ''}
                onChange={(e) =>
                  setForm({ ...form, navbar: { ...form.navbar, ctaLink: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 px-3.5 py-2 text-xs">
              <span className="font-medium text-slate-800">Sticky Navbar</span>
              <input
                type="checkbox"
                checked={form.navbar?.sticky !== false}
                onChange={(e) =>
                  setForm({ ...form, navbar: { ...form.navbar, sticky: e.target.checked } })
                }
              />
            </label>
          </div>
        </div>

        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">Footer &amp; Floating Actions</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Copyright Text ({`{year}`}, {`{brand}`}, {`{owner}`})
              </label>
              <input
                type="text"
                value={form.footer?.bottomText || ''}
                onChange={(e) =>
                  setForm({ ...form, footer: { ...form.footer, bottomText: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 px-3.5 py-2 text-xs">
              <span className="font-medium text-slate-800">Show Social Icons in Footer</span>
              <input
                type="checkbox"
                checked={form.footer?.showSocials !== false}
                onChange={(e) =>
                  setForm({ ...form, footer: { ...form.footer, showSocials: e.target.checked } })
                }
              />
            </label>
          </div>
        </div>
      </div>
    </SettingsEditorFrame>
  );
}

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
import ImageUploader from '../ui/ImageUploader';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

export default function AdminSiteSettingsPanel() {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.site);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.site);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('site', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.site, res.data);
        setSavedDoc(merged);
        setForm(merged);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Site settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('site', form, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.site, res.data);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('site', merged);
      toast.success('Site & Brand settings saved live!');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('site', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.site, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('site', merged);
    toast.success('Site settings reset to default.');
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const inputCls =
    'min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <SettingsEditorFrame
      docId="site"
      title="Site & Brand Settings"
      description="Changes update your live navbar, footer, favicon, contact links, and branding across the public site immediately."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath="/"
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.site, data);
        setSavedDoc(merged);
        setForm(merged);
        publishLocalSettingsUpdate('site', merged);
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">Brand Identity</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Brand Name</label>
              <input
                type="text"
                value={form.brand || ''}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Owner / Founder</label>
              <input
                type="text"
                value={form.owner || ''}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Tagline</label>
              <input
                type="text"
                value={form.tagline || ''}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Logo Subtitle</label>
              <input
                type="text"
                value={form.logoSubtitle || ''}
                onChange={(e) => setForm({ ...form, logoSubtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Education Footer Line</label>
              <input
                type="text"
                value={form.education || ''}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <ImageUploader
            label="Light Theme Logo (Optional override)"
            value={form.logoLight || ''}
            onChange={(url) => setForm({ ...form, logoLight: url })}
          />
          <ImageUploader
            label="Dark Theme Logo (Optional)"
            value={form.logoDark || ''}
            onChange={(url) => setForm({ ...form, logoDark: url })}
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Favicon URL</label>
            <input
              type="text"
              value={form.favicon || ''}
              onChange={(e) => setForm({ ...form, favicon: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">Contact &amp; Social Profiles</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Support Email</label>
              <input
                type="email"
                value={form.contact?.email || ''}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, email: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">WhatsApp Digits (91...)</label>
              <input
                type="text"
                value={form.contact?.whatsapp || ''}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, whatsapp: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Display Phone</label>
              <input
                type="text"
                value={form.contact?.phone || ''}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Business Hours</label>
              <input
                type="text"
                value={form.businessHours || ''}
                onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">City / Address</label>
              <input
                type="text"
                value={form.contact?.address || ''}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, address: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Personal Website URL</label>
              <input
                type="url"
                value={form.socials?.website || ''}
                onChange={(e) =>
                  setForm({ ...form, socials: { ...form.socials, website: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">GitHub URL</label>
              <input
                type="url"
                value={form.socials?.github || ''}
                onChange={(e) =>
                  setForm({ ...form, socials: { ...form.socials, github: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">LinkedIn URL</label>
              <input
                type="url"
                value={form.socials?.linkedin || ''}
                onChange={(e) =>
                  setForm({ ...form, socials: { ...form.socials, linkedin: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Instagram URL</label>
              <input
                type="url"
                value={form.socials?.instagram || ''}
                onChange={(e) =>
                  setForm({ ...form, socials: { ...form.socials, instagram: e.target.value } })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </div>
    </SettingsEditorFrame>
  );
}

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CLIENT_SETTINGS_DEFAULTS,
  FONT_CHOICES,
  THEME_PRESETS,
  deepMergeDefaults,
} from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import { publishLocalSettingsUpdate } from '../../../context/SettingsContext';
import {
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  saveAdminSettingsDoc,
} from '../../../services/api';
import ColorPicker from '../ui/ColorPicker';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

export default function AdminThemeSettingsPanel() {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.theme);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.theme);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('theme', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.theme, res.data);
        setSavedDoc(merged);
        setForm(merged);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Theme settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const applyPreset = (presetKey) => {
    const preset = THEME_PRESETS[presetKey];
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      preset: presetKey,
      colors: { ...prev.colors, ...preset.colors },
      gradients: { ...prev.gradients, ...preset.gradients },
      darkModeDefault: Boolean(preset.darkModeDefault),
    }));
  };

  const setColor = (key, val) => {
    setForm((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: val },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('theme', form, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.theme, res.data);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('theme', merged);
      toast.success('Theme & colors applied live!');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('theme', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.theme, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('theme', merged);
    toast.success('Theme reset to default.');
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const selectCls =
    'min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900';

  return (
    <SettingsEditorFrame
      docId="theme"
      title="Theme, Colors & Typography"
      description="Switch presets or customize individual CSS tokens and Google Fonts live with no redeploy."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath="/"
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.theme, data);
        setSavedDoc(merged);
        setForm(merged);
        publishLocalSettingsUpdate('theme', merged);
      }}
    >
      {/* Presets */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
        <h3 className="font-heading text-sm font-bold text-slate-900">Quick Presets</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(THEME_PRESETS).map(([key, preset]) => {
            const active = form.preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/20 font-semibold'
                    : 'border-blue-200 bg-white hover:border-blue-400'
                }`}
              >
                <span className="text-slate-900">{preset.label}</span>
                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: preset.colors.bg }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: preset.colors.primary }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Colors */}
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">Color Tokens</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <ColorPicker
              label="Primary Accent"
              value={form.colors?.primary}
              onChange={(v) => setColor('primary', v)}
            />
            <ColorPicker
              label="Primary Dark"
              value={form.colors?.primaryDark}
              onChange={(v) => setColor('primaryDark', v)}
            />
            <ColorPicker
              label="Primary Light"
              value={form.colors?.primaryLight}
              onChange={(v) => setColor('primaryLight', v)}
            />
            <ColorPicker
              label="Page Background"
              value={form.colors?.bg}
              onChange={(v) => setColor('bg', v)}
            />
            <ColorPicker
              label="Card Surface"
              value={form.colors?.surface}
              onChange={(v) => setColor('surface', v)}
            />
            <ColorPicker
              label="Soft Tint (Surface 2)"
              value={form.colors?.surface2}
              onChange={(v) => setColor('surface2', v)}
            />
            <ColorPicker
              label="Main Text"
              value={form.colors?.text}
              contrastAgainst={form.colors?.surface}
              onChange={(v) => setColor('text', v)}
            />
            <ColorPicker
              label="Muted Text"
              value={form.colors?.muted}
              contrastAgainst={form.colors?.surface}
              onChange={(v) => setColor('muted', v)}
            />
            <ColorPicker
              label="Border Color"
              value={form.colors?.border}
              onChange={(v) => setColor('border', v)}
            />
          </div>
        </div>

        {/* Typography, Radius & Behavior */}
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Typography, Radii &amp; Mode
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Heading Font</label>
              <select
                value={form.fonts?.heading || 'Sora'}
                onChange={(e) =>
                  setForm({ ...form, fonts: { ...form.fonts, heading: e.target.value } })
                }
                className={selectCls}
              >
                {FONT_CHOICES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Body Font</label>
              <select
                value={form.fonts?.body || 'Inter'}
                onChange={(e) =>
                  setForm({ ...form, fonts: { ...form.fonts, body: e.target.value } })
                }
                className={selectCls}
              >
                {FONT_CHOICES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Card Radius</label>
              <input
                type="text"
                value={form.radius?.card || '18px'}
                onChange={(e) =>
                  setForm({ ...form, radius: { ...form.radius, card: e.target.value } })
                }
                className={selectCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Button Radius</label>
              <input
                type="text"
                value={form.radius?.button || '12px'}
                onChange={(e) =>
                  setForm({ ...form, radius: { ...form.radius, button: e.target.value } })
                }
                className={selectCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Animation Speed</label>
              <select
                value={form.animations?.speed || 'normal'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    animations: { ...form.animations, speed: e.target.value },
                  })
                }
                className={selectCls}
              >
                <option value="fast">Fast (120ms)</option>
                <option value="normal">Normal (200ms)</option>
                <option value="slow">Smooth Slow (340ms)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-800">Enable card &amp; UI hover animations</span>
              <input
                type="checkbox"
                checked={form.animations?.enabled !== false}
                onChange={(e) =>
                  setForm({
                    ...form,
                    animations: { ...form.animations, enabled: e.target.checked },
                  })
                }
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-800">Dark surface palette active by default</span>
              <input
                type="checkbox"
                checked={Boolean(form.darkModeDefault)}
                onChange={(e) => setForm({ ...form, darkModeDefault: e.target.checked })}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-800">Show public Light/Dark toggle in Navbar</span>
              <input
                type="checkbox"
                checked={Boolean(form.allowThemeToggle)}
                onChange={(e) => setForm({ ...form, allowThemeToggle: e.target.checked })}
              />
            </label>
          </div>
        </div>
      </div>
    </SettingsEditorFrame>
  );
}

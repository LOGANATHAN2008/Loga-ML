import {
  Calendar,
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CLIENT_SETTINGS_DEFAULTS, deepMergeDefaults } from '../../../config/defaults';
import { useAuth } from '../../../context/AuthContext';
import {
  SETTINGS_PREVIEW_KEY,
  publishLocalSettingsUpdate,
} from '../../../context/SettingsContext';
import {
  FESTIVAL_PRESETS,
  getAllFestivalDefinitions,
  resolveActiveFestival,
} from '../../../data/festivalPresets';
import {
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  saveAdminSettingsDoc,
} from '../../../services/api';
import ColorPicker from '../ui/ColorPicker';
import ImageUploader from '../ui/ImageUploader';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

const EMPTY_CUSTOM_FESTIVAL = {
  name: '',
  emoji: '🎉',
  effect: 'floral',
  darkMode: false,
  greetingTitle: '',
  greetingSubtitle: '',
  popupTitle: '',
  popupMessage: '',
  announcementText: '',
  colors: {
    bg: '#FFFBEB',
    surface: '#FFFFFF',
    surface2: '#FEF3C7',
    primary: '#D97706',
    primaryLight: '#F59E0B',
    primaryDark: '#92400E',
    text: '#1C1917',
    muted: '#57534E',
    border: '#FDE68A',
  },
};

export default function AdminFestivalPanel({ canManage = true }) {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.festivals);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.festivals);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedId, setSelectedId] = useState('diwali');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState(EMPTY_CUSTOM_FESTIVAL);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('festivals', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.festivals, res.data);
        setSavedDoc(merged);
        setForm(merged);
        if (merged.activeFestivalId) setSelectedId(merged.activeFestivalId);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Festival settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const allFestivals = useMemo(() => getAllFestivalDefinitions(form), [form]);
  const selectedFestival = useMemo(
    () => allFestivals.find((f) => f.id === selectedId) || allFestivals[0],
    [allFestivals, selectedId]
  );
  const liveActiveFestival = useMemo(() => resolveActiveFestival(form, ''), [form]);
  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const persistFestivalSettings = async (nextPayload, successMessage = 'Festival settings saved!') => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('festivals', nextPayload, token);
      const updated = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.festivals, res.data || nextPayload);
      setSavedDoc(updated);
      setForm(updated);
      publishLocalSettingsUpdate('festivals', updated);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err.message || 'Failed to save festival theme.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => persistFestivalSettings(form, 'Festival Theme Manager saved live!');

  const handleActivateSelected = () => {
    const next = {
      ...form,
      activeFestivalId: selectedFestival.id,
      manualOverride: true,
    };
    setForm(next);
    persistFestivalSettings(
      next,
      `${selectedFestival.emoji} ${selectedFestival.name} Theme is now LIVE on website!`
    );
  };

  const handleRestoreDefault = () => {
    const next = {
      ...form,
      activeFestivalId: '',
      manualOverride: false,
    };
    setForm(next);
    persistFestivalSettings(next, 'Default Royal Blue / Brand Theme restored!');
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('festivals', token);
    const updated = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.festivals, res.data);
    setSavedDoc(updated);
    setForm(updated);
    publishLocalSettingsUpdate('festivals', updated);
  };

  const handlePreviewSelected = () => {
    try {
      localStorage.setItem(SETTINGS_PREVIEW_KEY, JSON.stringify({ festivals: form }));
    } catch {
      // ignore storage errors
    }
    window.open(
      `/?preview=1&previewFestival=${encodeURIComponent(selectedFestival.id)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const isCustomSelected = useMemo(
    () => (form.customFestivals || []).some((c) => c.id === selectedFestival?.id),
    [form.customFestivals, selectedFestival?.id]
  );

  const updateSelectedFestivalPatch = (patch) => {
    if (!selectedFestival) return;
    if (isCustomSelected) {
      const nextCustom = (form.customFestivals || []).map((c) =>
        c.id === selectedFestival.id
          ? {
              ...c,
              ...patch,
              colors: patch.colors ? { ...c.colors, ...patch.colors } : c.colors,
            }
          : c
      );
      setForm({ ...form, customFestivals: nextCustom });
      return;
    }

    const existingOverride = form.overrides?.[selectedFestival.id] || {};
    const mergedOverride = {
      ...existingOverride,
      ...patch,
      colors: patch.colors
        ? { ...(existingOverride.colors || selectedFestival.colors), ...patch.colors }
        : existingOverride.colors,
    };
    setForm({
      ...form,
      overrides: {
        ...(form.overrides || {}),
        [selectedFestival.id]: mergedOverride,
      },
    });
  };

  const updateSchedule = (festId, patch) => {
    const current = form.schedules?.[festId] || { enabled: true, startDate: '', endDate: '' };
    setForm({
      ...form,
      schedules: {
        ...(form.schedules || {}),
        [festId]: { ...current, ...patch },
      },
    });
  };

  const handleCreateCustom = (e) => {
    e.preventDefault();
    if (!customDraft.name.trim()) return;
    const slug =
      customDraft.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `custom-${Date.now()}`;
    const newItem = {
      ...customDraft,
      id: slug,
      name: customDraft.name.trim(),
      greetingTitle:
        customDraft.greetingTitle.trim() || `${customDraft.emoji} Happy ${customDraft.name.trim()}!`,
      greetingSubtitle:
        customDraft.greetingSubtitle.trim() || 'Wishing joy and growth from Loga ML.',
      popupTitle:
        customDraft.popupTitle.trim() ||
        `${customDraft.emoji} ${customDraft.name.trim().toUpperCase()}`,
      popupMessage:
        customDraft.popupMessage.trim() ||
        'Wishing you happiness, success, and prosperity!\n\n– Loganathan M | Web Developer',
      announcementText:
        customDraft.announcementText.trim() ||
        `${customDraft.emoji} Celebrate ${customDraft.name.trim()} with Loga ML packages!`,
      gradients: {
        button: `linear-gradient(135deg, ${customDraft.colors.primaryLight}, ${customDraft.colors.primary} 55%, ${customDraft.colors.primaryDark})`,
        accent: `linear-gradient(90deg, ${customDraft.colors.primary}, ${customDraft.colors.primaryLight}, ${customDraft.colors.primaryDark})`,
      },
      bannerBg: customDraft.colors.primaryDark,
      bannerText: '#FFFFFF',
    };
    const nextCustom = [...(form.customFestivals || []), newItem];
    setForm({ ...form, customFestivals: nextCustom });
    setSelectedId(newItem.id);
    setCustomModalOpen(false);
    setCustomDraft(EMPTY_CUSTOM_FESTIVAL);
    toast.success(`Custom festival "${newItem.name}" added! Save changes or click Activate.`);
  };

  const handleDeleteCustom = (festId) => {
    const nextCustom = (form.customFestivals || []).filter((c) => c.id !== festId);
    const nextActive = form.activeFestivalId === festId ? '' : form.activeFestivalId;
    setForm({ ...form, customFestivals: nextCustom, activeFestivalId: nextActive });
    setSelectedId(FESTIVAL_PRESETS[0].id);
  };

  if (loading) {
    return <div className="h-72 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const selectedSchedule = form.schedules?.[selectedFestival?.id] || {
    enabled: true,
    startDate: '',
    endDate: '',
  };

  return (
    <SettingsEditorFrame
      docId="festivals"
      title="Festival Theme Manager"
      description="Automate full-website festival themes (Diwali, Christmas, Pongal, Independence Day & more), custom animations, welcome greetings, and date schedules."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath={`/?preview=1&previewFestival=${encodeURIComponent(selectedFestival?.id || '')}`}
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.festivals, data);
        setSavedDoc(merged);
        setForm(merged);
      }}
    >
      {/* Live Status + Global Automation Controls */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-2xl">
              {liveActiveFestival?.emoji || '🎨'}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Current Website Appearance
              </p>
              <p className="font-heading text-sm font-bold text-slate-900">
                {liveActiveFestival
                  ? `${liveActiveFestival.name} Festival Theme Active`
                  : 'Default Brand Theme Active'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {canManage && (
              <button
                type="button"
                onClick={() => setCustomModalOpen((v) => !v)}
                className="btn-gold-outline text-xs gap-1.5"
              >
                <Plus size={14} /> Add Custom Festival
              </button>
            )}
            {canManage && liveActiveFestival && (
              <button
                type="button"
                onClick={handleRestoreDefault}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-btn border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <RotateCcw size={14} /> Restore Default Theme
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 border-t border-blue-100 pt-4 text-xs">
          <label className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2.5 cursor-pointer">
            <span className="font-semibold text-slate-800">Auto-Activate by Date</span>
            <input
              type="checkbox"
              checked={form.autoSchedule !== false}
              onChange={(e) => setForm({ ...form, autoSchedule: e.target.checked })}
              className="h-4 w-4 rounded border-blue-300 text-blue-600"
            />
          </label>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2.5 cursor-pointer">
            <span className="font-semibold text-slate-800">Festival Welcome Popup</span>
            <input
              type="checkbox"
              checked={form.showWelcomePopup !== false}
              onChange={(e) => setForm({ ...form, showWelcomePopup: e.target.checked })}
              className="h-4 w-4 rounded border-blue-300 text-blue-600"
            />
          </label>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2.5 cursor-pointer">
            <span className="font-semibold text-slate-800">Enable Festive Animations</span>
            <input
              type="checkbox"
              checked={form.enableAnimations !== false}
              onChange={(e) => setForm({ ...form, enableAnimations: e.target.checked })}
              className="h-4 w-4 rounded border-blue-300 text-blue-600"
            />
          </label>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-slate-50 px-3 py-2">
            <span className="font-semibold text-slate-800">Animation Speed</span>
            <select
              value={form.animationSpeed || 'normal'}
              onChange={(e) => setForm({ ...form, animationSpeed: e.target.value })}
              className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
            >
              <option value="slow">Slow</option>
              <option value="normal">Normal</option>
              <option value="fast">Fast</option>
            </select>
          </div>
        </div>
      </div>

      {/* Optional Add Custom Festival Drawer */}
      {customModalOpen && (
        <form
          onSubmit={handleCreateCustom}
          className="rounded-card border-2 border-blue-300 bg-blue-50/40 p-5 shadow-card space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold text-slate-900">
              Create Custom Festival / Campaign Theme
            </h3>
            <button
              type="button"
              onClick={() => setCustomModalOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <input
              type="text"
              required
              placeholder="Festival Name (e.g. Karthigai Deepam)"
              value={customDraft.name}
              onChange={(e) => setCustomDraft({ ...customDraft, name: e.target.value })}
              className="rounded-btn border border-blue-200 bg-white px-3 py-2"
            />
            <input
              type="text"
              placeholder="Emoji (e.g. 🪔)"
              value={customDraft.emoji}
              onChange={(e) => setCustomDraft({ ...customDraft, emoji: e.target.value })}
              className="rounded-btn border border-blue-200 bg-white px-3 py-2"
            />
            <select
              value={customDraft.effect}
              onChange={(e) => setCustomDraft({ ...customDraft, effect: e.target.value })}
              className="rounded-btn border border-blue-200 bg-white px-3 py-2"
            >
              <option value="diwali">Diyas &amp; Golden Sparkles</option>
              <option value="fireworks">Fireworks</option>
              <option value="christmas">Snowfall &amp; Tree</option>
              <option value="pongal">Harvest Pot &amp; Sun</option>
              <option value="tricolour">Tricolour &amp; Chakra</option>
              <option value="holi">Vibrant Confetti</option>
              <option value="crescent">Crescent &amp; Lanterns</option>
              <option value="floral">Floating Flowers</option>
              <option value="hearts">Floating Hearts</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <input
              type="text"
              placeholder="Greeting Headline (optional)"
              value={customDraft.greetingTitle}
              onChange={(e) => setCustomDraft({ ...customDraft, greetingTitle: e.target.value })}
              className="rounded-btn border border-blue-200 bg-white px-3 py-2"
            />
            <label className="flex items-center gap-2 rounded-btn border border-blue-200 bg-white px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={customDraft.darkMode}
                onChange={(e) => setCustomDraft({ ...customDraft, darkMode: e.target.checked })}
              />
              <span className="font-medium text-slate-700">Use Dark Festive Background Mode</span>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorPicker
              label="Primary Accent Color"
              value={customDraft.colors.primary}
              onChange={(v) =>
                setCustomDraft({ ...customDraft, colors: { ...customDraft.colors, primary: v } })
              }
            />
            <ColorPicker
              label="Page Background Color"
              value={customDraft.colors.bg}
              onChange={(v) =>
                setCustomDraft({ ...customDraft, colors: { ...customDraft.colors, bg: v } })
              }
            />
          </div>
          <button type="submit" className="btn-gold text-xs">
            Create Custom Festival
          </button>
        </form>
      )}

      {/* Main Split: Festival Picker Grid + Selected Festival Customizer */}
      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        {/* Festival List */}
        <div className="rounded-card border border-blue-200 bg-white p-4 shadow-card space-y-2 max-h-[680px] overflow-y-auto">
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            All Festivals ({allFestivals.length})
          </p>
          {allFestivals.map((fest) => {
            const isSelected = fest.id === selectedFestival?.id;
            const isLive = liveActiveFestival?.id === fest.id;
            return (
              <button
                key={fest.id}
                type="button"
                onClick={() => setSelectedId(fest.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-base">{fest.emoji}</span>
                  <span className="truncate">{fest.name}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: fest.colors?.primary || '#2563EB' }}
                  />
                  {isLive && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      LIVE
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Customizer for Selected Festival */}
        {selectedFestival && (
          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{selectedFestival.emoji}</span>
                <div>
                  <h3 className="font-heading text-base font-bold text-slate-900">
                    {selectedFestival.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Default Annual Window:{' '}
                    {selectedFestival.defaultMonthDay
                      ? `${selectedFestival.defaultMonthDay.start} to ${selectedFestival.defaultMonthDay.end}`
                      : 'Custom Schedule'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePreviewSelected}
                  className="btn-gold-outline text-xs gap-1.5"
                >
                  <Eye size={14} /> Preview Site
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={handleActivateSelected}
                    disabled={saving}
                    className="btn-gold text-xs gap-1.5"
                  >
                    <CheckCircle2 size={14} /> Activate Now
                  </button>
                )}
                {isCustomSelected && canManage && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(selectedFestival.id)}
                    className="inline-flex items-center gap-1 rounded-btn border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Greeting & Popup Text */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Hero Greeting Headline
                </label>
                <input
                  type="text"
                  value={selectedFestival.greetingTitle || ''}
                  onChange={(e) => updateSelectedFestivalPatch({ greetingTitle: e.target.value })}
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Hero Greeting Subtitle
                </label>
                <input
                  type="text"
                  value={selectedFestival.greetingSubtitle || ''}
                  onChange={(e) =>
                    updateSelectedFestivalPatch({ greetingSubtitle: e.target.value })
                  }
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Welcome Popup Headline
                </label>
                <input
                  type="text"
                  value={selectedFestival.popupTitle || ''}
                  onChange={(e) => updateSelectedFestivalPatch({ popupTitle: e.target.value })}
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Announcement Ticker Text
                </label>
                <input
                  type="text"
                  value={selectedFestival.announcementText || ''}
                  onChange={(e) =>
                    updateSelectedFestivalPatch({ announcementText: e.target.value })
                  }
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="text-xs font-semibold text-slate-700">
                  Welcome Popup Message
                </label>
                <textarea
                  rows={3}
                  value={selectedFestival.popupMessage || ''}
                  onChange={(e) => updateSelectedFestivalPatch({ popupMessage: e.target.value })}
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Schedule Controls */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Calendar size={15} className="text-blue-600" />
                  <span>Festival Start &amp; End Schedule (Auto-Activates &amp; Restores Default)</span>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSchedule.enabled !== false}
                    onChange={(e) =>
                      updateSchedule(selectedFestival.id, { enabled: e.target.checked })
                    }
                  />
                  <span>Schedule Enabled</span>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <label className="block font-medium text-slate-600 mb-1">
                    Custom Start Date (optional)
                  </label>
                  <input
                    type="date"
                    value={selectedSchedule.startDate || ''}
                    onChange={(e) =>
                      updateSchedule(selectedFestival.id, { startDate: e.target.value })
                    }
                    className="w-full rounded-btn border border-blue-200 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">
                    Custom End Date (optional)
                  </label>
                  <input
                    type="date"
                    value={selectedSchedule.endDate || ''}
                    onChange={(e) =>
                      updateSchedule(selectedFestival.id, { endDate: e.target.value })
                    }
                    className="w-full rounded-btn border border-blue-200 bg-white px-3 py-2"
                  />
                </div>
              </div>
            </div>

            {/* Colors & Images */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ColorPicker
                label="Primary Color"
                value={selectedFestival.colors?.primary}
                onChange={(v) => updateSelectedFestivalPatch({ colors: { primary: v } })}
              />
              <ColorPicker
                label="Page Background"
                value={selectedFestival.colors?.bg}
                onChange={(v) => updateSelectedFestivalPatch({ colors: { bg: v } })}
              />
              <ColorPicker
                label="Card Surface"
                value={selectedFestival.colors?.surface}
                onChange={(v) => updateSelectedFestivalPatch({ colors: { surface: v } })}
              />
              <ColorPicker
                label="Heading / Text"
                value={selectedFestival.colors?.text}
                onChange={(v) => updateSelectedFestivalPatch({ colors: { text: v } })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ImageUploader
                label="Festival Background Artwork (Optional)"
                value={selectedFestival.backgroundImageUrl || ''}
                onChange={(url) => updateSelectedFestivalPatch({ backgroundImageUrl: url })}
                targetId={`festival-${selectedFestival.id}`}
                hint="Subtle full-page festive overlay image"
              />
              <ImageUploader
                label="Welcome Popup Illustration / Banner"
                value={selectedFestival.popupImageUrl || ''}
                onChange={(url) => updateSelectedFestivalPatch({ popupImageUrl: url })}
                targetId={`festival-popup-${selectedFestival.id}`}
                hint="Replaces default emoji header inside the welcome modal"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-slate-50 px-4 py-3 text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <Sparkles size={15} className="text-blue-600" />
                Dark Festival Palette Mode
              </span>
              <input
                type="checkbox"
                checked={Boolean(selectedFestival.darkMode)}
                onChange={(e) => updateSelectedFestivalPatch({ darkMode: e.target.checked })}
                className="h-4 w-4 rounded border-blue-300 text-blue-600"
              />
            </div>
          </div>
        )}
      </div>
    </SettingsEditorFrame>
  );
}

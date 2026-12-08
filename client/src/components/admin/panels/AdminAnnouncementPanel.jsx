import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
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
import TopAnnouncementBar from '../../layout/TopAnnouncementBar';
import ColorPicker from '../ui/ColorPicker';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

const EMOJI_PRESETS = ['✨', '🪔', '🎄', '🌾', '🔥', '⚡', '🚀', '📲', '🎉', '🇮🇳'];
const SEPARATOR_CHOICES = ['✦', '•', '★', '✨', '⚡', '|', '◆'];

export default function AdminAnnouncementPanel() {
  const { getToken } = useAuth();
  const [savedDoc, setSavedDoc] = useState(CLIENT_SETTINGS_DEFAULTS.announcement);
  const [form, setForm] = useState(CLIENT_SETTINGS_DEFAULTS.announcement);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('announcement', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.announcement, res.data);
        setSavedDoc(merged);
        setForm(merged);
      })
      .catch((err) => toast.error(err.message || 'Unable to load Announcement settings.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const items = Array.isArray(form.items) ? form.items : [];

  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    const syncTop =
      idx === 0
        ? {
            text: patch.text !== undefined ? patch.text : form.text,
            emoji: patch.emoji !== undefined ? patch.emoji : form.emoji,
            buttonText: patch.cta !== undefined ? patch.cta : form.buttonText,
            link: patch.to !== undefined ? patch.to : form.link,
          }
        : {};
    setForm({ ...form, ...syncTop, items: next });
  };

  const moveItem = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= items.length || fromIdx === toIdx) return;
    const copy = [...items];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setForm({
      ...form,
      text: copy[0]?.text || form.text,
      emoji: copy[0]?.emoji || form.emoji,
      buttonText: copy[0]?.cta || form.buttonText,
      link: copy[0]?.to || form.link,
      items: copy,
    });
  };

  const addItem = () => {
    setForm({
      ...form,
      items: [
        ...items,
        {
          id: `item-${Date.now()}`,
          emoji: '✨',
          text: 'Limited-time offer — book your free strategy call!',
          cta: 'Book now →',
          to: '/book',
        },
      ],
    });
  };

  const removeItem = (idx) => {
    if (items.length <= 1) {
      toast.error('At least one announcement ticker item is required.');
      return;
    }
    const next = items.filter((_, i) => i !== idx);
    setForm({
      ...form,
      text: next[0]?.text || '',
      emoji: next[0]?.emoji || '✨',
      buttonText: next[0]?.cta || '',
      link: next[0]?.to || '/packages',
      items: next,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('announcement', form, token);
      const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.announcement, res.data);
      setSavedDoc(merged);
      setForm(merged);
      publishLocalSettingsUpdate('announcement', merged);
      toast.success('Announcement Bar updated live!');
    } catch (err) {
      toast.error(err.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('announcement', token);
    const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.announcement, res.data);
    setSavedDoc(merged);
    setForm(merged);
    publishLocalSettingsUpdate('announcement', merged);
    toast.success('Announcement Bar reset to default.');
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  const inputCls =
    'min-h-[38px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <SettingsEditorFrame
      docId="announcement"
      title="Announcement Bar Manager"
      description="Control ticker messages, emoji, button CTA/URL, colors, speed, direction, separator, drag-and-drop order, and schedule live."
      dirty={dirty}
      saving={saving}
      draftValue={form}
      previewPath="/"
      onSave={handleSave}
      onReset={handleReset}
      onRestored={(data) => {
        const merged = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS.announcement, data);
        setSavedDoc(merged);
        setForm(merged);
        publishLocalSettingsUpdate('announcement', merged);
      }}
    >
      {/* Live Preview */}
      <div className="rounded-card border border-blue-200 bg-white overflow-hidden shadow-card">
        <div className="border-b border-blue-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Live Bar Preview
        </div>
        {form.enabled === false ? (
          <div className="p-4 text-center text-xs text-slate-500">
            Announcement Bar is currently toggled OFF.
          </div>
        ) : (
          <TopAnnouncementBar previewOverride={form} />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Visibility, Primary Copy & Schedule */}
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Visibility, Main Banner &amp; Schedule
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 p-3 text-xs font-semibold">
              <span>Show Announcement Bar</span>
              <input
                type="checkbox"
                checked={form.enabled !== false}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 p-3 text-xs font-semibold">
              <span>Allow Visitor to Dismiss</span>
              <input
                type="checkbox"
                checked={Boolean(form.dismissible)}
                onChange={(e) => setForm({ ...form, dismissible: e.target.checked })}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Emoji / Icon</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={form.emoji || '✨'}
                  onChange={(e) => {
                    const emoji = e.target.value;
                    const updatedItems = items.map((it, i) => (i === 0 ? { ...it, emoji } : it));
                    setForm({ ...form, emoji, items: updatedItems });
                  }}
                  className={`${inputCls} text-center`}
                />
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {EMOJI_PRESETS.slice(0, 6).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      const updatedItems = items.map((it, i) => (i === 0 ? { ...it, emoji: em } : it));
                      setForm({ ...form, emoji: em, items: updatedItems });
                    }}
                    className="rounded border border-blue-100 bg-slate-50 px-1.5 py-0.5 text-xs hover:bg-blue-50"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Primary Announcement Text
              </label>
              <input
                type="text"
                value={form.text || ''}
                onChange={(e) => {
                  const text = e.target.value;
                  const updatedItems = items.map((it, i) => (i === 0 ? { ...it, text } : it));
                  setForm({ ...form, text, items: updatedItems });
                }}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Button Text</label>
              <input
                type="text"
                value={form.buttonText || ''}
                onChange={(e) => {
                  const buttonText = e.target.value;
                  const updatedItems = items.map((it, i) =>
                    i === 0 ? { ...it, cta: buttonText } : it
                  );
                  setForm({ ...form, buttonText, items: updatedItems });
                }}
                placeholder="Explore →"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">Button URL</label>
              <input
                type="text"
                value={form.link || ''}
                onChange={(e) => {
                  const link = e.target.value;
                  const updatedItems = items.map((it, i) => (i === 0 ? { ...it, to: link } : it));
                  setForm({ ...form, link, items: updatedItems });
                }}
                placeholder="/packages or https://..."
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Schedule Start (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.startsAt || ''}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Schedule End (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.endsAt || ''}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Colors, Typography, Animation Speed & Direction */}
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Appearance, Speed &amp; Direction
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <ColorPicker
              label="Background Color"
              value={form.bgColor || '#1D4ED8'}
              onChange={(bgColor) => setForm({ ...form, bgColor })}
            />
            <ColorPicker
              label="Text Color"
              value={form.textColor || '#FFFFFF'}
              contrastAgainst={form.bgColor || '#1D4ED8'}
              onChange={(textColor) => setForm({ ...form, textColor })}
            />

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Font Size</label>
              <select
                value={form.fontSize || '12px'}
                onChange={(e) => setForm({ ...form, fontSize: e.target.value })}
                className={inputCls}
              >
                <option value="11px">Small (11px)</option>
                <option value="12px">Default (12px)</option>
                <option value="13px">Medium (13px)</option>
                <option value="14px">Large (14px)</option>
                <option value="15px">Bold Promo (15px)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Animation Direction
              </label>
              <select
                value={form.direction || 'left'}
                onChange={(e) => setForm({ ...form, direction: e.target.value })}
                className={inputCls}
              >
                <option value="left">Scroll Right → Left (Standard)</option>
                <option value="right">Scroll Left → Right (Reverse)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Scrolling Speed ({form.speedSeconds || 38}s per loop)
              </label>
              <input
                type="range"
                min={10}
                max={80}
                value={Number(form.speedSeconds || 38)}
                onChange={(e) =>
                  setForm({ ...form, speedSeconds: Number(e.target.value || 38) })
                }
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Separator Icon</label>
              <div className="flex flex-wrap gap-1.5">
                {SEPARATOR_CHOICES.map((sep) => (
                  <button
                    key={sep}
                    type="button"
                    onClick={() => setForm({ ...form, separator: sep })}
                    className={`h-8 w-8 rounded-btn border text-xs font-bold ${
                      (form.separator || '✦') === sep
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-blue-200 bg-slate-50 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {sep}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Drag & Drop Ticker Display Order */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-sm font-bold text-slate-900">
              Ticker Items &amp; Drag-and-Drop Display Order
            </h3>
            <p className="text-xs text-slate-500">
              Drag rows cleanly or use arrows to reorder announcement messages. Supports <code>{'{{owner}}'}</code>, <code>{'{{whatsapp}}'}</code>, <code>{'{{linkedin}}'}</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs gap-1"
          >
            <Plus size={14} />
            <span>Add Ticker Item</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) moveItem(dragIdx, idx);
                setDragIdx(null);
              }}
              className="grid gap-2 rounded-xl border border-blue-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-center cursor-move"
            >
              <div className="sm:col-span-1 flex items-center gap-1 text-slate-400">
                <GripVertical size={15} />
                <span className="text-[11px] font-bold text-slate-500">#{idx + 1}</span>
              </div>
              <div className="sm:col-span-1">
                <input
                  type="text"
                  value={item.emoji || ''}
                  onChange={(e) => updateItem(idx, { emoji: e.target.value })}
                  className={`${inputCls} text-center`}
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={item.text || ''}
                  onChange={(e) => updateItem(idx, { text: e.target.value })}
                  placeholder="Announcement text"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={item.cta || ''}
                  onChange={(e) => updateItem(idx, { cta: e.target.value })}
                  placeholder="Button label"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={item.to || ''}
                  onChange={(e) => updateItem(idx, { to: e.target.value })}
                  placeholder="/packages"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(idx, idx - 1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded border border-blue-200 bg-white disabled:opacity-40"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, idx + 1)}
                  disabled={idx === items.length - 1}
                  className="p-1.5 rounded border border-blue-200 bg-white disabled:opacity-40"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="p-1.5 rounded border border-red-200 bg-white text-red-600"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SettingsEditorFrame>
  );
}

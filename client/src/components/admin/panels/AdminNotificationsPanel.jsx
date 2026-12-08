import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Play,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import {
  NOTIF_PREFS_STORAGE_KEY,
  playNotificationChime,
  useNotifications,
} from '../../../hooks/useFirestore';
import {
  fetchAdminSettingsDoc,
  resetAdminSettingsDoc,
  runSmartNotificationChecksApi,
  saveAdminSettingsDoc,
} from '../../../services/api';
import { formatIST } from '../../../utils/format';
import SettingsEditorFrame from '../ui/SettingsEditorFrame';

const SMART_EVENT_LIST = [
  { key: 'newOrder', label: 'New Order Notification' },
  { key: 'paymentReceived', label: 'Payment Received Alert' },
  { key: 'paymentFailed', label: 'Payment Failed Alert' },
  { key: 'newBooking', label: 'New Consultation Booking' },
  { key: 'newContact', label: 'New Enquiry Alert' },
  { key: 'deadlineReminder', label: 'Project Deadline Reminder' },
  { key: 'pendingPaymentReminder', label: 'Pending Payment Reminder' },
  { key: 'customerReply', label: 'Customer Reply / Revision Alert' },
  { key: 'dailySummary', label: 'Daily Business Summary' },
  { key: 'lowSalesAlert', label: 'Low Sales Alert' },
  { key: 'refundRequest', label: 'Refund / Cancellation Request' },
  { key: 'newReview', label: 'New Client Review' },
];

const DEFAULT_NOTIF_CFG = {
  enabled: true,
  soundAlert: true,
  browserPush: false,
  emailEnabled: true,
  events: Object.fromEntries(
    SMART_EVENT_LIST.map((ev) => [ev.key, { inApp: true, email: true, whatsapp: false }])
  ),
};

export default function AdminNotificationsPanel({ canManage = true }) {
  const { firebaseUser, getToken } = useAuth();
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications(firebaseUser?.uid);

  const [savedDoc, setSavedDoc] = useState(DEFAULT_NOTIF_CFG);
  const [form, setForm] = useState(DEFAULT_NOTIF_CFG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningChecks, setRunningChecks] = useState(false);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'

  const pushPermission =
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminSettingsDoc('notifications', token))
      .then((res) => {
        if (!active || !res?.data) return;
        const merged = {
          ...DEFAULT_NOTIF_CFG,
          ...res.data,
          events: { ...DEFAULT_NOTIF_CFG.events, ...(res.data.events || {}) },
        };
        setSavedDoc(merged);
        setForm(merged);
        localStorage.setItem(
          NOTIF_PREFS_STORAGE_KEY,
          JSON.stringify({
            enabled: merged.enabled !== false,
            soundAlert: merged.soundAlert !== false,
            browserPush: Boolean(merged.browserPush),
          })
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const dirty = JSON.stringify(form) !== JSON.stringify(savedDoc);

  const persistLocalPrefs = (cfg) => {
    try {
      localStorage.setItem(
        NOTIF_PREFS_STORAGE_KEY,
        JSON.stringify({
          enabled: cfg.enabled !== false,
          soundAlert: cfg.soundAlert !== false,
          browserPush: Boolean(cfg.browserPush),
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken();
      const res = await saveAdminSettingsDoc('notifications', form, token);
      const merged = {
        ...DEFAULT_NOTIF_CFG,
        ...res.data,
        events: { ...DEFAULT_NOTIF_CFG.events, ...(res.data?.events || {}) },
      };
      setSavedDoc(merged);
      setForm(merged);
      persistLocalPrefs(merged);
      toast.success('Notification settings saved live!');
    } catch (err) {
      toast.error(err.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const token = await getToken();
    const res = await resetAdminSettingsDoc('notifications', token);
    const merged = {
      ...DEFAULT_NOTIF_CFG,
      ...res.data,
      events: { ...DEFAULT_NOTIF_CFG.events, ...(res.data?.events || {}) },
    };
    setSavedDoc(merged);
    setForm(merged);
    persistLocalPrefs(merged);
    toast.success('Notification preferences reset.');
  };

  const handleEnableBrowserPush = async () => {
    if (typeof Notification === 'undefined') {
      toast.error('This browser does not support Web Push notifications.');
      return;
    }
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      const next = { ...form, browserPush: true };
      setForm(next);
      persistLocalPrefs(next);
      new Notification('Loga ML Alerts Active', {
        body: 'Browser push notifications are now enabled for orders & client messages.',
      });
      toast.success('Browser push permission granted!');
    } else {
      toast.error('Browser push permission denied.');
    }
  };

  const handleRunSmartChecks = async () => {
    setRunningChecks(true);
    try {
      const token = await getToken();
      const res = await runSmartNotificationChecksApi(token);
      toast.success(
        `Smart check done: ${res.data?.pendingCount || 0} pending orders, ${
          res.data?.dueSoonCount || 0
        } deadlines.`
      );
    } catch (err) {
      toast.error(err.message || 'Smart check failed.');
    } finally {
      setRunningChecks(false);
    }
  };

  const toggleEvent = (key, field) => {
    setForm((prev) => ({
      ...prev,
      events: {
        ...prev.events,
        [key]: {
          inApp: true,
          email: true,
          whatsapp: false,
          ...(prev.events?.[key] || {}),
          [field]: !(prev.events?.[key]?.[field] ?? true),
        },
      },
    }));
  };

  const displayedList =
    filterMode === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {canManage && (
        <SettingsEditorFrame
          docId="notifications"
          title="Notification Settings & Smart Alerts"
          description="Control global alert channels, sound & browser push alerts, and smart triggers across orders, payments, deadlines, and client replies."
          dirty={dirty}
          saving={saving}
          draftValue={form}
          onSave={handleSave}
          onReset={handleReset}
          onRestored={(data) => {
            const merged = { ...DEFAULT_NOTIF_CFG, ...data };
            setSavedDoc(merged);
            setForm(merged);
            persistLocalPrefs(merged);
          }}
        >
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Global Controls */}
            <div className="lg:col-span-5 rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
              <h3 className="font-heading text-sm font-bold text-slate-900">Channel Controls</h3>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 p-3 text-xs">
                <span className="flex items-center gap-2 font-semibold text-slate-900">
                  {form.enabled !== false ? <Bell size={15} className="text-blue-600" /> : <BellOff size={15} />}
                  <span>Enable Admin Notifications</span>
                </span>
                <input
                  type="checkbox"
                  checked={form.enabled !== false}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                />
              </label>

              <div className="rounded-xl border border-blue-200 bg-slate-50 p-3 space-y-2 text-xs">
                <label className="flex cursor-pointer items-center justify-between font-semibold text-slate-900">
                  <span className="flex items-center gap-2">
                    <Volume2 size={15} className="text-blue-600" />
                    <span>Sound Alert ON/OFF</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.soundAlert !== false}
                    onChange={(e) => {
                      const next = { ...form, soundAlert: e.target.checked };
                      setForm(next);
                      persistLocalPrefs(next);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={playNotificationChime}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                >
                  <Play size={11} />
                  <span>Test Alert Sound</span>
                </button>
              </div>

              <div className="rounded-xl border border-blue-200 bg-slate-50 p-3 space-y-2 text-xs">
                <label className="flex cursor-pointer items-center justify-between font-semibold text-slate-900">
                  <span>Browser Push Notifications</span>
                  <input
                    type="checkbox"
                    checked={Boolean(form.browserPush)}
                    onChange={(e) => {
                      const next = { ...form, browserPush: e.target.checked };
                      setForm(next);
                      persistLocalPrefs(next);
                    }}
                  />
                </label>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Permission: {pushPermission}</span>
                  {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={handleEnableBrowserPush}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Allow Browser Push
                    </button>
                  )}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50 p-3 text-xs font-semibold text-slate-900">
                <span>Email Alert Notifications</span>
                <input
                  type="checkbox"
                  checked={form.emailEnabled !== false}
                  onChange={(e) => setForm({ ...form, emailEnabled: e.target.checked })}
                />
              </label>

              <button
                type="button"
                disabled={runningChecks}
                onClick={handleRunSmartChecks}
                className="btn-gold-outline w-full min-h-[40px] text-xs gap-1.5"
              >
                <Sparkles size={14} />
                <span>
                  {runningChecks
                    ? 'Running Smart Checks...'
                    : 'Run Smart Alerts & Daily Summary Now'}
                </span>
              </button>
            </div>

            {/* Smart Event Toggles */}
            <div className="lg:col-span-7 rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Smart Notification Triggers
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-blue-100 text-[11px] uppercase text-slate-500">
                      <th className="py-2">Event</th>
                      <th className="py-2 text-center">In-App Bell</th>
                      <th className="py-2 text-center">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-50">
                    {SMART_EVENT_LIST.map((ev) => {
                      const cfg = form.events?.[ev.key] || { inApp: true, email: true };
                      return (
                        <tr key={ev.key}>
                          <td className="py-2.5 font-medium text-slate-800">{ev.label}</td>
                          <td className="py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={cfg.inApp !== false}
                              onChange={() => toggleEvent(ev.key, 'inApp')}
                            />
                          </td>
                          <td className="py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(cfg.email)}
                              onChange={() => toggleEvent(ev.key, 'email')}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </SettingsEditorFrame>
      )}

      {/* Full All-Notifications Center */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-3">
          <div>
            <h3 className="font-heading text-base font-bold text-slate-900">
              All Notifications ({notifications.length} total • {unreadCount} unread)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'unread'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`min-h-[34px] rounded-btn px-3 text-xs font-semibold capitalize ${
                  filterMode === mode
                    ? 'bg-blue-600 text-white'
                    : 'border border-blue-200 bg-white text-slate-600'
                }`}
              >
                {mode}
              </button>
            ))}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead().catch(() => {})}
                className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs gap-1"
              >
                <CheckCheck size={14} />
                <span>Mark all read</span>
              </button>
            )}
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => clearAllNotifications().catch(() => {})}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-btn border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 size={13} />
                <span>Delete All</span>
              </button>
            )}
          </div>
        </div>

        {displayedList.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No {filterMode === 'unread' ? 'unread ' : ''}notifications.
          </p>
        ) : (
          <div className="space-y-2">
            {displayedList.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                  n.isRead ? 'border-slate-200 bg-slate-50/50' : 'border-blue-200 bg-blue-50/60'
                }`}
              >
                <button
                  type="button"
                  onClick={async () => {
                    if (!n.isRead) await markRead(n.id).catch(() => {});
                    if (n.link) navigate(n.link);
                  }}
                  className="flex-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                    <p className="font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[11px] text-slate-400">{formatIST(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{n.body}</p>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id).catch(() => {})}
                      className="rounded border border-blue-200 bg-white p-1.5 text-blue-600"
                      title="Mark as read"
                    >
                      <Check size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(n.id).catch(() => {})}
                    className="rounded border border-red-200 bg-white p-1.5 text-red-600"
                    title="Delete notification"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

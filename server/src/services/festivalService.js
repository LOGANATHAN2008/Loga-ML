import { db, FieldValue } from '../config/firebase.js';
import { deepMergeDefaults, SETTINGS_DEFAULTS } from '../data/settingsDefaults.js';
import { recordAuditLog } from './auditService.js';
import { notifyAdmins } from './notificationService.js';
import { clearPublicSettingsCache } from './settingsService.js';

const BUILTIN_ANNUAL_WINDOWS = [
  { id: 'new-year', start: '12-30', end: '01-03', name: 'New Year' },
  { id: 'pongal', start: '01-13', end: '01-17', name: 'Pongal' },
  { id: 'republic-day', start: '01-25', end: '01-27', name: 'Republic Day' },
  { id: 'valentines-day', start: '02-13', end: '02-15', name: "Valentine's Day" },
  { id: 'ramadan', start: '03-01', end: '03-29', name: 'Ramadan' },
  { id: 'womens-day', start: '03-07', end: '03-09', name: "Women's Day" },
  { id: 'holi', start: '03-13', end: '03-15', name: 'Holi' },
  { id: 'eid', start: '03-30', end: '04-01', name: 'Eid' },
  { id: 'tamil-new-year', start: '04-13', end: '04-15', name: 'Tamil New Year' },
  { id: 'independence-day', start: '08-14', end: '08-16', name: 'Independence Day' },
  { id: 'onam', start: '09-04', end: '09-07', name: 'Onam' },
  { id: 'teachers-day', start: '09-05', end: '09-05', name: "Teachers' Day" },
  { id: 'ganesh-chaturthi', start: '09-06', end: '09-09', name: 'Ganesh Chaturthi' },
  { id: 'navaratri', start: '10-02', end: '10-12', name: 'Navaratri' },
  { id: 'diwali', start: '10-28', end: '11-04', name: 'Diwali' },
  { id: 'childrens-day', start: '11-14', end: '11-14', name: "Children's Day" },
  { id: 'christmas', start: '12-20', end: '12-26', name: 'Christmas' },
];

let lastCheckAt = 0;

function getTodayIstString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

function inMonthDayWindow(todayYmd, startMmDd, endMmDd) {
  const mmdd = todayYmd.slice(5, 10);
  if (startMmDd <= endMmDd) return mmdd >= startMmDd && mmdd <= endMmDd;
  return mmdd >= startMmDd || mmdd <= endMmDd;
}

/**
 * Checks settings/festivals schedules against IST date.
 * Automatically activates a scheduled festival on its start date and restores the default theme once it ends.
 */
export async function reconcileScheduledFestivals({ force = false } = {}) {
  if (!force && Date.now() - lastCheckAt < 45000) return { skipped: true };
  lastCheckAt = Date.now();

  try {
    const docRef = db.doc('settings/festivals');
    const snap = await docRef.get();
    const stored = snap.exists ? snap.data() : {};
    const cfg = deepMergeDefaults(SETTINGS_DEFAULTS.festivals, stored);

    if (!cfg.autoSchedule) return { ok: true, autoSchedule: false };

    const today = getTodayIstString();
    const schedules = cfg.schedules || {};
    const customList = Array.isArray(cfg.customFestivals) ? cfg.customFestivals : [];

    let scheduledId = '';
    const candidateIds = [
      ...BUILTIN_ANNUAL_WINDOWS.map((w) => w.id),
      ...customList.map((c) => c.id).filter(Boolean),
    ];

    for (const id of candidateIds) {
      const sch = schedules[id];
      if (sch && sch.enabled !== false && sch.startDate && sch.endDate) {
        if (today >= sch.startDate && today <= sch.endDate) {
          scheduledId = id;
          break;
        }
      }
    }

    if (!scheduledId) {
      for (const w of BUILTIN_ANNUAL_WINDOWS) {
        const sch = schedules[w.id];
        if (sch && sch.enabled === false) continue;
        if (inMonthDayWindow(today, w.start, w.end)) {
          scheduledId = w.id;
          break;
        }
      }
    }

    // If admin manually forced a theme without matching schedule, respect manualActivation flag
    if (cfg.manualOverride && cfg.activeFestivalId) {
      return { ok: true, manualOverride: true, activeFestivalId: cfg.activeFestivalId };
    }

    const currentAutoId = cfg.activeFestivalId || '';
    if (scheduledId === currentAutoId) {
      return { ok: true, unchanged: true, activeFestivalId: currentAutoId };
    }

    await docRef.set(
      {
        ...cfg,
        activeFestivalId: scheduledId,
        lastScheduledSyncDate: today,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'festival-scheduler',
      },
      { merge: true }
    );
    clearPublicSettingsCache();

    await recordAuditLog({
      actor: { uid: 'system', name: 'Festival Scheduler', email: 'system@logaml' },
      action: scheduledId ? 'festival.auto_activate' : 'festival.auto_restore_default',
      target: 'settings',
      targetId: 'festivals',
      details: { festivalId: scheduledId || 'default', date: today },
    });

    await notifyAdmins({
      type: 'festival_theme_changed',
      eventKey: 'dailySummary',
      title: scheduledId
        ? `Festival Theme Activated: ${scheduledId}`
        : 'Default Website Theme Restored',
      body: scheduledId
        ? `Scheduled festival theme "${scheduledId}" is now live across book.loganathanm.in.`
        : 'Festival period ended. Default website theme restored automatically.',
      link: '/admin?tab=festivals',
    }).catch(() => {});

    return { ok: true, updated: true, activeFestivalId: scheduledId };
  } catch (err) {
    console.warn('[festival-scheduler] check skipped:', err.message);
    return { ok: false, error: err.message };
  }
}

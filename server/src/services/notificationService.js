import { db, FieldValue } from '../config/firebase.js';

async function isEventAllowedForAdmins(eventKey) {
  try {
    const snap = await db.doc('settings/notifications').get();
    if (!snap.exists) return true;
    const cfg = snap.data() || {};
    if (cfg.enabled === false) return false;
    if (eventKey && cfg.events && cfg.events[eventKey]?.inApp === false) return false;
    return true;
  } catch {
    return true;
  }
}

export async function notifyUser({ userId, type, title, body, link = null }) {
  if (!userId) return null;
  const ref = db.collection('notifications').doc();
  await ref.set({
    userId,
    type,
    title,
    body,
    link,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}

export async function notifyAdmins({ type, eventKey = null, title, body, link = null }) {
  const allowed = await isEventAllowedForAdmins(eventKey || type);
  if (!allowed) return [];

  const adminsSnap = await db.collection('users').where('role', '==', 'admin').get();
  if (adminsSnap.empty) return [];

  const batch = db.batch();
  const ids = [];

  for (const adminDoc of adminsSnap.docs) {
    const ref = db.collection('notifications').doc();
    ids.push(ref.id);
    batch.set(ref, {
      userId: adminDoc.id,
      type,
      title,
      body,
      link,
      isRead: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
  return ids;
}

export async function runSmartNotificationChecks() {
  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;
  const in48Hours = now + 48 * 60 * 60 * 1000;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [ordersSnap, projectsSnap] = await Promise.all([
    db.collection('orders').orderBy('createdAt', 'desc').limit(100).get(),
    db.collection('projects').limit(100).get(),
  ]);

  let pendingCount = 0;
  let dueSoonCount = 0;
  let paidTodayCount = 0;
  let paidTodayPaise = 0;

  ordersSnap.docs.forEach((d) => {
    const o = d.data();
    const createdMs = o.createdAt?.toDate ? o.createdAt.toDate().getTime() : 0;
    if (o.status === 'pending_payment' && createdMs > 0 && createdMs < oneHourAgo) {
      pendingCount += 1;
    }
    if (o.status === 'paid' && createdMs >= startOfDay.getTime()) {
      paidTodayCount += 1;
      paidTodayPaise += Number(o.totalPaise || 0);
    }
  });

  projectsSnap.docs.forEach((d) => {
    const p = d.data();
    if (p.stage === 'completed') return;
    const dueMs = p.dueDate?.toDate ? p.dueDate.toDate().getTime() : 0;
    if (dueMs > 0 && dueMs <= in48Hours) {
      dueSoonCount += 1;
    }
  });

  const dispatches = [];
  if (pendingCount > 0) {
    dispatches.push(
      notifyAdmins({
        type: 'pending_payment_reminder',
        eventKey: 'pendingPaymentReminder',
        title: `Pending Payment Alert (${pendingCount})`,
        body: `${pendingCount} order(s) are awaiting payment for over 1 hour.`,
        link: '/admin?tab=payments',
      })
    );
  }
  if (dueSoonCount > 0) {
    dispatches.push(
      notifyAdmins({
        type: 'deadline_reminder',
        eventKey: 'deadlineReminder',
        title: `Project Deadline Reminder (${dueSoonCount})`,
        body: `${dueSoonCount} active project(s) are due within 48 hours or overdue.`,
        link: '/admin?tab=projects',
      })
    );
  }

  const revenueInr = Math.round(paidTodayPaise / 100).toLocaleString('en-IN');
  dispatches.push(
    notifyAdmins({
      type: 'daily_summary',
      eventKey: 'dailySummary',
      title: `Daily Business Summary`,
      body: `Today: ${paidTodayCount} paid order(s) • Revenue INR ${revenueInr} • Pending: ${pendingCount}.`,
      link: '/admin?tab=payments',
    })
  );

  if (paidTodayCount === 0) {
    dispatches.push(
      notifyAdmins({
        type: 'low_sales_alert',
        eventKey: 'lowSalesAlert',
        title: 'Low Sales Alert',
        body: 'No paid website orders recorded yet today. Consider running a Promo or WhatsApp broadcast.',
        link: '/admin?tab=offers',
      })
    );
  }

  await Promise.all(dispatches);
  return { pendingCount, dueSoonCount, paidTodayCount, paidTodayPaise };
}

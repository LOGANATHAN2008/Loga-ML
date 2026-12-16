import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { adminAuth, db, FieldValue, Timestamp } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';
import { runPaginatedQuery, serializeDoc } from '../utils/firestore.js';
import { sendProjectCompletedEmail } from './emailService.js';
import { recordAuditLog } from './auditService.js';
import { notifyUser } from './notificationService.js';

const STAGE_ORDER = [
  'booking_confirmed',
  'requirements_approved',
  'development_started',
  'testing',
  'completed',
];

const STAGE_PROGRESS_MAP = {
  booking_confirmed: 0,
  requirements_approved: 25,
  development_started: 50,
  testing: 80,
  completed: 100,
};

export async function setUserRole({ uid, role, adminRole = 'owner', actor = null, ip = '' }) {
  const userRef = db.doc(`users/${uid}`);
  const userSnap = await userRef.get();
  if (!userSnap.exists) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const nextAdminRole = role === 'admin' ? adminRole || 'owner' : null;
  await adminAuth.setCustomUserClaims(
    uid,
    role === 'admin' ? { role: 'admin', adminRole: nextAdminRole } : { role }
  );
  await userRef.update({
    role,
    adminRole: nextAdminRole,
    updatedAt: FieldValue.serverTimestamp(),
  });

  if (actor) {
    await recordAuditLog({
      actor,
      action: 'user.role.update',
      target: 'users',
      targetId: uid,
      details: { role, adminRole: nextAdminRole },
      ip,
    });
  }

  const updated = await userRef.get();
  return serializeDoc(updated);
}

export async function listUsers(queryParams) {
  const col = db.collection('users');
  try {
    let q = col;
    if (queryParams.role) {
      q = q.where('role', '==', queryParams.role);
    }
    q = q.orderBy('createdAt', 'desc');
    return await runPaginatedQuery(q, col, queryParams);
  } catch (err) {
    if (!/requires an index|FAILED_PRECONDITION/i.test(err?.message || '') && err?.code !== 9) {
      throw err;
    }
    const snap = await col.orderBy('createdAt', 'desc').limit(100).get();
    const items = snap.docs
      .map(serializeDoc)
      .filter((u) => !queryParams.role || u.role === queryParams.role);
    return { items, pagination: { limit: 100, hasMore: false, nextCursor: null } };
  }
}

export async function toggleUserActive({ uid, isActive }) {
  const userRef = db.doc(`users/${uid}`);
  const snap = await userRef.get();
  if (!snap.exists) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  await userRef.update({
    isActive: Boolean(isActive),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return serializeDoc(await userRef.get());
}

function normalizeProjectTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks
    .slice(0, 50)
    .map((task, idx) => {
      const title = String(task?.title || '').trim().slice(0, 200);
      if (!title) return null;
      return {
        id: String(task?.id || `task-${Date.now()}-${idx}`).slice(0, 64),
        title,
        done: Boolean(task?.done),
        createdAt: task?.createdAt || new Date().toISOString(),
      };
    })
    .filter(Boolean);
}

function parseProjectDueDate(dueDateInput, deliveryDays = 7) {
  if (dueDateInput) {
    const parsed = new Date(dueDateInput);
    if (!Number.isNaN(parsed.getTime())) {
      return Timestamp.fromDate(parsed);
    }
  }
  const safeDays = Math.max(1, Math.min(365, Number(deliveryDays || 7)));
  return Timestamp.fromMillis(Date.now() + safeDays * 24 * 60 * 60 * 1000);
}

export async function listDeveloperProjects({ uid, role, scope = 'assigned' }) {
  const col = db.collection('projects');
  const snap =
    role === 'admin' && scope === 'all'
      ? await col.limit(50).get()
      : await col.where('developerId', '==', uid).limit(50).get();
  return snap.docs
    .map(serializeDoc)
    .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));
}

export async function listDeveloperActivities({ uid, role, scope = 'assigned', limitCount = 20 }) {
  const projects = await listDeveloperProjects({ uid, role, scope });
  const targetProjects = projects.slice(0, 15);
  const batches = await Promise.all(
    targetProjects.map(async (project) => {
      const snap = await db
        .collection(`projects/${project.id}/updates`)
        .orderBy('createdAt', 'desc')
        .limit(6)
        .get();
      return snap.docs.map((d) => ({
        ...serializeDoc(d),
        projectId: project.id,
        projectTitle: project.title,
        orderCode: project.orderCode || project.id,
      }));
    })
  );

  return batches
    .flat()
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, Math.max(1, Math.min(50, Number(limitCount || 20))));
}

export async function assignDeveloperToProject({ projectId, developerId }) {
  const [projectSnap, devSnap] = await Promise.all([
    db.doc(`projects/${projectId}`).get(),
    db.doc(`users/${developerId}`).get(),
  ]);

  if (!projectSnap.exists) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (!devSnap.exists || !['developer', 'admin'].includes(devSnap.data()?.role)) {
    throw new AppError('Selected user is not an active developer.', 400, 'INVALID_DEVELOPER');
  }

  const project = projectSnap.data();
  const developer = devSnap.data();
  const members = Array.from(new Set([project.customerId, developerId].filter(Boolean)));

  await db.doc(`projects/${projectId}`).update({
    developerId,
    developerName: developer.name,
    members,
  });

  await Promise.all([
    notifyUser({
      userId: developerId,
      type: 'project_assigned',
      title: `New Project Assigned: ${project.title}`,
      body: `Assigned to you. Current stage: ${project.stage}.`,
      link: `/developer`,
    }),
    notifyUser({
      userId: project.customerId,
      type: 'developer_assigned',
      title: 'Developer Assigned to Your Project',
      body: `${developer.name} is now assigned to ${project.title}.`,
      link: `/dashboard/projects/${projectId}`,
    }),
  ]);

  return serializeDoc(await db.doc(`projects/${projectId}`).get());
}

export async function updateProjectStage({ projectId, actor, payload }) {
  const projectRef = db.doc(`projects/${projectId}`);
  const snap = await projectRef.get();
  if (!snap.exists) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }

  const project = snap.data();
  const isAdmin = actor.role === 'admin';
  const isAssignedDev = actor.role === 'developer' && project.developerId === actor.uid;

  if (!isAdmin && !isAssignedDev) {
    throw new AppError('You do not have permission to update this project.', 403, 'FORBIDDEN');
  }

  const nextStage = payload.stage || project.stage;
  if (!STAGE_ORDER.includes(nextStage)) {
    throw new AppError('Invalid project stage.', 400, 'INVALID_STAGE');
  }

  const currentIdx = STAGE_ORDER.indexOf(project.stage);
  const nextIdx = STAGE_ORDER.indexOf(nextStage);

  if (!isAdmin) {
    if (nextIdx < currentIdx || nextIdx > currentIdx + 1) {
      throw new AppError(
        'Developers can only advance project stages one step forward at a time.',
        400,
        'INVALID_STAGE_TRANSITION'
      );
    }
  }

  const nextProgress =
    typeof payload.progress === 'number'
      ? payload.progress
      : STAGE_PROGRESS_MAP[nextStage] ?? project.progress;

  const updates = {
    stage: nextStage,
    progress: nextProgress,
    [`stageDates.${nextStage}`]: Timestamp.now(),
  };

  if (payload.liveUrl !== undefined) {
    updates.liveUrl = payload.liveUrl.trim();
  }
  if (nextStage === 'completed' && !project.deliveredAt) {
    updates.deliveredAt = Timestamp.now();
  }

  const batch = db.batch();
  batch.update(projectRef, updates);

  if (payload.message && payload.message.trim()) {
    batch.set(projectRef.collection('updates').doc(), {
      authorId: actor.uid,
      authorName: actor.profile?.name || actor.name || actor.email,
      message: payload.message.trim(),
      stage: nextStage,
      progress: nextProgress,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();

  await notifyUser({
    userId: project.customerId,
    type: 'project_updated',
    title: `Project Update: ${project.title}`,
    body: `Stage: ${nextStage.replace(/_/g, ' ')} (${nextProgress}%).`,
    link: `/dashboard/projects/${projectId}`,
  });

  if (nextStage === 'completed' && project.customerId) {
    const customerSnap = await db.doc(`users/${project.customerId}`).get();
    if (customerSnap.exists) {
      await sendProjectCompletedEmail({
        project: { ...project, ...updates },
        customerEmail: customerSnap.data().email,
        customerName: customerSnap.data().name,
      });
    }
  }

  return serializeDoc(await projectRef.get());
}

export async function createAdminProject({ payload, actor, ip = '' }) {
  const stage = STAGE_ORDER.includes(payload.stage) ? payload.stage : 'booking_confirmed';
  const progress =
    typeof payload.progress === 'number' && Number.isFinite(payload.progress)
      ? Math.max(0, Math.min(100, Math.round(payload.progress)))
      : STAGE_PROGRESS_MAP[stage] ?? 0;
  const nowTs = Timestamp.now();
  const deliveryDays = Math.max(1, Math.min(365, Number(payload.deliveryDays || 7)));
  const dueTs = parseProjectDueDate(payload.dueDate, deliveryDays);

  let customerId = payload.customerId ? String(payload.customerId).trim() : null;
  const cleanEmail = String(payload.customerEmail || '').trim().toLowerCase();
  if (!customerId && cleanEmail) {
    const userSnap = await db.collection('users').where('email', '==', cleanEmail).limit(1).get();
    if (!userSnap.empty) {
      customerId = userSnap.docs[0].id;
    }
  }

  let developerId = payload.developerId ? String(payload.developerId).trim() : null;
  if (!developerId && actor?.role === 'developer' && actor?.uid) {
    developerId = actor.uid;
  }

  let developerName = null;
  if (developerId) {
    const devSnap = await db.doc(`users/${developerId}`).get();
    if (!devSnap.exists || !['developer', 'admin'].includes(devSnap.data()?.role)) {
      throw new AppError('Selected user is not an active developer.', 400, 'INVALID_DEVELOPER');
    }
    developerName = devSnap.data()?.name || devSnap.data()?.email || 'Developer';
  }

  const orderCode = String(payload.orderCode || '').trim();
  const baseSlug = orderCode
    ? orderCode.replace(/[^A-Za-z0-9-]/g, '').replace(/^[A-Z]+-/, '')
    : Math.random().toString(36).slice(2, 8).toUpperCase();
  let projectId = `PRJ-${baseSlug || Date.now().toString(36).toUpperCase()}`;
  const existing = await db.doc(`projects/${projectId}`).get();
  if (existing.exists) {
    projectId = `${projectId}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  const members = Array.from(new Set([customerId, developerId].filter(Boolean)));
  const tasks = normalizeProjectTasks(payload.tasks);

  const projectRef = db.doc(`projects/${projectId}`);
  const record = {
    orderCode: orderCode || projectId,
    customerId: customerId || null,
    customerName: String(payload.customerName || 'Client').trim(),
    customerEmail: cleanEmail,
    customerPhone: String(payload.customerPhone || '').trim(),
    customerCompany: String(payload.customerCompany || '').trim(),
    developerId: developerId || null,
    developerName,
    packageName: String(payload.packageName || 'Custom Website').trim(),
    title: String(payload.title || '').trim(),
    description: String(payload.description || '').trim(),
    stage,
    stageDates: { [stage]: nowTs },
    progress,
    tasks,
    startDate: nowTs,
    dueDate: dueTs,
    deliveredAt: stage === 'completed' ? nowTs : null,
    liveUrl: payload.liveUrl ? String(payload.liveUrl).trim() : null,
    paymentStatus: payload.paymentStatus || 'paid',
    members,
    createdAt: FieldValue.serverTimestamp(),
  };

  const batch = db.batch();
  batch.set(projectRef, record);
  batch.set(projectRef.collection('updates').doc(), {
    authorId: actor?.uid || 'system',
    authorName: actor?.profile?.name || actor?.name || actor?.email || 'Admin',
    message: `Project created at stage "${stage.replace(/_/g, ' ')}" (${progress}%).`,
    stage,
    progress,
    createdAt: FieldValue.serverTimestamp(),
  });
  await batch.commit();

  if (customerId) {
    await notifyUser({
      userId: customerId,
      type: 'project_created',
      title: `Project Started: ${record.title}`,
      body: `Current stage: ${stage.replace(/_/g, ' ')} (${progress}%).`,
      link: `/dashboard/projects/${projectId}`,
    });
  }

  if (developerId && developerId !== actor?.uid) {
    await notifyUser({
      userId: developerId,
      type: 'project_assigned',
      title: `New Project Assigned: ${record.title}`,
      body: `Assigned to you. Current stage: ${stage.replace(/_/g, ' ')}.`,
      link: `/developer`,
    });
  }

  await recordAuditLog({
    actor,
    action: 'project.create',
    target: 'projects',
    targetId: projectId,
    details: { title: record.title, stage, orderCode: record.orderCode, developerId },
    ip,
  });

  return serializeDoc(await projectRef.get());
}

export async function updateProjectDetails({ projectId, actor, payload }) {
  const projectRef = db.doc(`projects/${projectId}`);
  const snap = await projectRef.get();
  if (!snap.exists) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }

  const project = snap.data();
  const isAdmin = actor.role === 'admin';
  const isAssignedDev = actor.role === 'developer' && project.developerId === actor.uid;

  if (!isAdmin && !isAssignedDev) {
    throw new AppError('You do not have permission to update this project.', 403, 'FORBIDDEN');
  }

  const updates = { updatedAt: FieldValue.serverTimestamp() };
  const changedParts = [];

  if (payload.title !== undefined && String(payload.title).trim()) {
    updates.title = String(payload.title).trim();
    if (updates.title !== project.title) changedParts.push('project name');
  }
  if (payload.description !== undefined) {
    updates.description = String(payload.description || '').trim();
    changedParts.push('description');
  }
  if (payload.packageName !== undefined && String(payload.packageName).trim()) {
    updates.packageName = String(payload.packageName).trim();
  }
  if (payload.customerName !== undefined && String(payload.customerName).trim()) {
    updates.customerName = String(payload.customerName).trim();
    changedParts.push('client details');
  }
  if (payload.customerEmail !== undefined) {
    updates.customerEmail = String(payload.customerEmail || '').trim().toLowerCase();
  }
  if (payload.customerPhone !== undefined) {
    updates.customerPhone = String(payload.customerPhone || '').trim();
  }
  if (payload.customerCompany !== undefined) {
    updates.customerCompany = String(payload.customerCompany || '').trim();
  }
  if (payload.liveUrl !== undefined) {
    updates.liveUrl = String(payload.liveUrl || '').trim();
  }
  if (payload.dueDate !== undefined) {
    updates.dueDate = parseProjectDueDate(payload.dueDate, 7);
    changedParts.push('deadline');
  }
  if (payload.tasks !== undefined) {
    updates.tasks = normalizeProjectTasks(payload.tasks);
  }

  let nextStage = project.stage;
  if (payload.stage && STAGE_ORDER.includes(payload.stage) && payload.stage !== project.stage) {
    const currentIdx = STAGE_ORDER.indexOf(project.stage);
    const nextIdx = STAGE_ORDER.indexOf(payload.stage);
    if (!isAdmin && (nextIdx < currentIdx || nextIdx > currentIdx + 1)) {
      throw new AppError(
        'Developers can only advance project stages one step forward at a time.',
        400,
        'INVALID_STAGE_TRANSITION'
      );
    }
    nextStage = payload.stage;
    updates.stage = nextStage;
    updates[`stageDates.${nextStage}`] = Timestamp.now();
    if (nextStage === 'completed' && !project.deliveredAt) {
      updates.deliveredAt = Timestamp.now();
    }
    changedParts.push(`stage -> ${nextStage.replace(/_/g, ' ')}`);
  }

  let nextProgress = Number(project.progress || 0);
  if (typeof payload.progress === 'number' && Number.isFinite(payload.progress)) {
    nextProgress = Math.max(0, Math.min(100, Math.round(payload.progress)));
    updates.progress = nextProgress;
  } else if (nextStage !== project.stage) {
    nextProgress = STAGE_PROGRESS_MAP[nextStage] ?? nextProgress;
    updates.progress = nextProgress;
  }

  const activityMessage =
    String(payload.activityNote || '').trim() ||
    (changedParts.length > 0 ? `Updated ${changedParts.join(', ')}.` : '');

  const batch = db.batch();
  batch.update(projectRef, updates);
  if (activityMessage) {
    batch.set(projectRef.collection('updates').doc(), {
      authorId: actor.uid,
      authorName: actor.profile?.name || actor.name || actor.email || 'Developer',
      message: activityMessage,
      stage: nextStage,
      progress: nextProgress,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();

  if (nextStage === 'completed' && project.stage !== 'completed' && project.customerId) {
    const customerSnap = await db.doc(`users/${project.customerId}`).get();
    if (customerSnap.exists) {
      await sendProjectCompletedEmail({
        project: { ...project, ...updates },
        customerEmail: customerSnap.data().email,
        customerName: customerSnap.data().name,
      });
    }
  }

  return serializeDoc(await projectRef.get());
}

const PACKAGE_SLUGS = ['basic', 'standard', 'premium', 'e-commerce'];

function getIstYearMonth(dateInput) {
  if (!dateInput) return null;
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(dt);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return year && month ? `${year}-${month}` : null;
}

function buildLastSixMonths(now = new Date()) {
  const istParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const curYear = Number(istParts.find((p) => p.type === 'year')?.value || now.getUTCFullYear());
  const curMonth = Number(istParts.find((p) => p.type === 'month')?.value || now.getUTCMonth() + 1);

  const series = [];
  const byKey = new Map();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(curYear, curMonth - 1 - offset, 15));
    const key = getIstYearMonth(d);
    const label = d.toLocaleString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' });
    const entry = { month: label, orders: 0, revenuePaise: 0 };
    series.push(entry);
    if (key) byKey.set(key, entry);
  }
  return { series, byKey };
}

function detectPackageSlugsFromInvoice(invoice) {
  const matched = new Set();
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  for (const item of items) {
    const title = String(item?.title || '').toLowerCase();
    if (!title) continue;
    if (title.includes('e-commerce') || title.includes('ecommerce')) {
      matched.add('e-commerce');
    }
    for (const slug of ['basic', 'standard', 'premium']) {
      if (title.includes(slug)) {
        matched.add(slug);
      }
    }
  }
  return matched;
}

/**
 * Computes admin analytics across paid checkout orders and paid custom invoices
 * using single-field queries (no undeployed composite indexes required).
 */
export async function getAdminAnalytics() {
  const ordersCol = db.collection('orders');
  const invoicesCol = db.collection('invoices');
  const bookingsCol = db.collection('bookings');
  const projectsCol = db.collection('projects');
  const usersCol = db.collection('users');

  const [
    totalOrdersSnap,
    totalInvoicesSnap,
    totalBookingsSnap,
    confirmedBookingsSnap,
    activeProjectsSnap,
    totalCustomersSnap,
    paidOrdersSnap,
    paidInvoicesSnap,
    pendingOrdersSnap,
    pendingInvoicesSnap,
    ...stageSnaps
  ] = await Promise.all([
    ordersCol.count().get(),
    invoicesCol.count().get(),
    bookingsCol.count().get(),
    bookingsCol.where('status', '==', 'confirmed').count().get(),
    projectsCol.where('stage', '!=', 'completed').count().get(),
    usersCol.where('role', '==', 'customer').count().get(),
    ordersCol.where('status', '==', 'paid').limit(500).get(),
    invoicesCol.where('status', '==', 'paid').limit(500).get(),
    ordersCol.where('status', 'in', ['pending_payment', 'pending', 'created']).limit(500).get(),
    invoicesCol.where('status', 'in', ['pending', 'partial']).limit(500).get(),
    ...STAGE_ORDER.map((stage) => projectsCol.where('stage', '==', stage).count().get()),
  ]);

  const paidOrders = paidOrdersSnap.docs.map(serializeDoc);
  const paidOrderCodes = new Set(paidOrders.map((o) => o.orderCode || o.id).filter(Boolean));
  const paidInvoices = paidInvoicesSnap.docs
    .map(serializeDoc)
    .filter((inv) => !inv.orderCode || !paidOrderCodes.has(inv.orderCode));

  const pendingOrders = pendingOrdersSnap.docs.map(serializeDoc);
  const pendingOrderCodes = new Set(pendingOrders.map((o) => o.orderCode || o.id).filter(Boolean));
  const pendingInvoices = pendingInvoicesSnap.docs
    .map(serializeDoc)
    .filter((inv) => !inv.orderCode || !pendingOrderCodes.has(inv.orderCode));

  const pendingAmountPaise =
    pendingOrders.reduce((sum, o) => sum + Number(o.totalPaise || 0), 0) +
    pendingInvoices.reduce((sum, inv) => sum + Number(inv.totalPaise || 0), 0);
  const pendingCount = pendingOrders.length + pendingInvoices.length;

  const paidEntries = [
    ...paidOrders.map((o) => ({
      amountPaise: Number(o.totalPaise || 0),
      dateIso: o.paidAt || o.createdAt,
      packageSlugs: o.packageSlug ? [o.packageSlug] : [],
    })),
    ...paidInvoices.map((inv) => ({
      amountPaise: Number(inv.totalPaise || 0),
      dateIso: inv.issuedAt || inv.createdAt,
      packageSlugs: Array.from(detectPackageSlugsFromInvoice(inv)),
    })),
  ];

  const now = new Date();
  const currentMonthKey = getIstYearMonth(now);
  const { series: monthlySeries, byKey: monthlyByKey } = buildLastSixMonths(now);
  const packageCounts = Object.fromEntries(PACKAGE_SLUGS.map((slug) => [slug, 0]));

  let totalRevenuePaise = 0;
  let monthRevenuePaise = 0;

  for (const entry of paidEntries) {
    totalRevenuePaise += entry.amountPaise;
    const monthKey = getIstYearMonth(entry.dateIso);
    if (monthKey && monthKey === currentMonthKey) {
      monthRevenuePaise += entry.amountPaise;
    }
    const bucket = monthKey ? monthlyByKey.get(monthKey) : null;
    if (bucket) {
      bucket.orders += 1;
      bucket.revenuePaise += entry.amountPaise;
    }
    for (const slug of entry.packageSlugs) {
      if (slug in packageCounts) {
        packageCounts[slug] += 1;
      }
    }
  }

  const paidCheckoutOrders = paidOrders.length;
  const paidInvoicesCount = paidInvoices.length;
  const paidOrdersCount = paidCheckoutOrders + paidInvoicesCount;
  const totalBookings = Number(totalBookingsSnap.data().count || 0);
  const conversionRate =
    totalBookings > 0 ? Math.round((paidOrdersCount / totalBookings) * 1000) / 10 : 0;

  return {
    kpis: {
      monthRevenuePaise,
      totalRevenuePaise,
      totalOrders: Number(totalOrdersSnap.data().count || 0),
      totalInvoices: Number(totalInvoicesSnap.data().count || 0),
      paidOrders: paidOrdersCount,
      paidCheckoutOrders,
      paidInvoices: paidInvoicesCount,
      totalBookings,
      confirmedBookings: Number(confirmedBookingsSnap.data().count || 0),
      activeProjects: Number(activeProjectsSnap.data().count || 0),
      totalCustomers: Number(totalCustomersSnap.data().count || 0),
      conversionRate,
      pendingAmountPaise,
      pendingCount,
    },
    stageDistribution: STAGE_ORDER.map((stage, i) => ({
      stage,
      count: Number(stageSnaps[i].data().count || 0),
    })),
    monthlySeries,
    packageSeries: PACKAGE_SLUGS.map((slug) => ({
      package: slug,
      orders: packageCounts[slug],
    })),
  };
}

export async function refundPaidOrder({ orderCode }) {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new AppError('Razorpay credentials are not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
  }

  const paymentQuery = await db
    .collection('payments')
    .where('orderCode', '==', orderCode)
    .limit(1)
    .get();
  if (paymentQuery.empty) {
    throw new AppError('Payment not found for this order.', 404, 'PAYMENT_NOT_FOUND');
  }

  const paymentDoc = paymentQuery.docs[0];
  const payment = paymentDoc.data();
  if (payment.status !== 'captured' || !payment.razorpayPaymentId) {
    throw new AppError('Only captured payments can be refunded.', 400, 'NOT_REFUNDABLE');
  }

  const razorpay = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });

  const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
    amount: payment.amountPaise,
  });

  const batch = db.batch();
  batch.update(paymentDoc.ref, { status: 'refunded', raw: refund });
  batch.update(db.doc(`orders/${orderCode}`), { status: 'refunded' });
  await batch.commit();

  return { orderCode, status: 'refunded', refundId: refund.id };
}

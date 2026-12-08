import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { adminAuth, AggregateField, db, FieldValue, Timestamp } from '../config/firebase.js';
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
  const members = Array.from(new Set([project.customerId, developerId]));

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

  if (nextStage === 'completed') {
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

/**
 * Computes analytics strictly using Firestore server-side count() and AggregateField.sum()
 * so no full collections are downloaded.
 */
export async function getAdminAnalytics() {
  const ordersCol = db.collection('orders');
  const bookingsCol = db.collection('bookings');
  const projectsCol = db.collection('projects');
  const usersCol = db.collection('users');

  const now = new Date();
  const monthStart = Timestamp.fromDate(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)));

  try {
    const [
      totalOrdersSnap,
      paidOrdersAggSnap,
      monthPaidAggSnap,
      totalBookingsSnap,
      confirmedBookingsSnap,
      activeProjectsSnap,
      totalCustomersSnap,
      ...stageSnaps
    ] = await Promise.all([
      ordersCol.count().get(),
      ordersCol
        .where('status', '==', 'paid')
        .aggregate({
          count: AggregateField.count(),
          revenuePaise: AggregateField.sum('totalPaise'),
        })
        .get(),
      ordersCol
        .where('status', '==', 'paid')
        .where('createdAt', '>=', monthStart)
        .aggregate({
          count: AggregateField.count(),
          revenuePaise: AggregateField.sum('totalPaise'),
        })
        .get(),
      bookingsCol.count().get(),
      bookingsCol.where('status', '==', 'confirmed').count().get(),
      projectsCol.where('stage', '!=', 'completed').count().get(),
      usersCol.where('role', '==', 'customer').count().get(),
      ...STAGE_ORDER.map((stage) => projectsCol.where('stage', '==', stage).count().get()),
    ]);

    const paidOrdersCount = Number(paidOrdersAggSnap.data().count || 0);
    const totalBookings = Number(totalBookingsSnap.data().count || 0);
    const conversionRate =
      totalBookings > 0 ? Math.round((paidOrdersCount / totalBookings) * 1000) / 10 : 0;

    const monthlySeries = await Promise.all(
      Array.from({ length: 6 }).map(async (_, idx) => {
        const offset = 5 - idx;
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
        const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset + 1, 1));
        const snap = await ordersCol
          .where('status', '==', 'paid')
          .where('createdAt', '>=', Timestamp.fromDate(start))
          .where('createdAt', '<', Timestamp.fromDate(end))
          .aggregate({
            orders: AggregateField.count(),
            revenuePaise: AggregateField.sum('totalPaise'),
          })
          .get();
        return {
          month: start.toLocaleString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }),
          orders: Number(snap.data().orders || 0),
          revenuePaise: Number(snap.data().revenuePaise || 0),
        };
      })
    );

    const packageSlugs = ['basic', 'standard', 'premium', 'e-commerce'];
    const packageSeries = await Promise.all(
      packageSlugs.map(async (slug) => {
        const countSnap = await ordersCol
          .where('status', '==', 'paid')
          .where('packageSlug', '==', slug)
          .count()
          .get();
        return {
          package: slug,
          orders: Number(countSnap.data().count || 0),
        };
      })
    );

    return {
      kpis: {
        monthRevenuePaise: Number(monthPaidAggSnap.data().revenuePaise || 0),
        totalRevenuePaise: Number(paidOrdersAggSnap.data().revenuePaise || 0),
        totalOrders: Number(totalOrdersSnap.data().count || 0),
        paidOrders: paidOrdersCount,
        totalBookings,
        confirmedBookings: Number(confirmedBookingsSnap.data().count || 0),
        activeProjects: Number(activeProjectsSnap.data().count || 0),
        totalCustomers: Number(totalCustomersSnap.data().count || 0),
        conversionRate,
      },
      stageDistribution: STAGE_ORDER.map((stage, i) => ({
        stage,
        count: Number(stageSnaps[i].data().count || 0),
      })),
      monthlySeries,
      packageSeries,
    };
  } catch (err) {
    if (!/requires an index|FAILED_PRECONDITION/i.test(err?.message || '') && err?.code !== 9) {
      throw err;
    }
    // Graceful single-field fallback while composite indexes are not deployed yet
    const [totalOrdersSnap, totalBookingsSnap, confirmedSnap, customersSnap, paidSnap, ...stageSnaps] =
      await Promise.all([
        ordersCol.count().get(),
        bookingsCol.count().get(),
        bookingsCol.where('status', '==', 'confirmed').count().get(),
        usersCol.where('role', '==', 'customer').count().get(),
        ordersCol.where('status', '==', 'paid').limit(200).get(),
        ...STAGE_ORDER.map((stage) => projectsCol.where('stage', '==', stage).count().get()),
      ]);

    const paidOrders = paidSnap.docs.map(serializeDoc);
    const totalRevenuePaise = paidOrders.reduce((s, o) => s + Number(o.totalPaise || 0), 0);
    const monthIso = monthStart.toDate().toISOString();
    const monthRevenuePaise = paidOrders
      .filter((o) => (o.createdAt || '') >= monthIso)
      .reduce((s, o) => s + Number(o.totalPaise || 0), 0);
    const totalBookings = Number(totalBookingsSnap.data().count || 0);
    const conversionRate =
      totalBookings > 0 ? Math.round((paidOrders.length / totalBookings) * 1000) / 10 : 0;

    return {
      kpis: {
        monthRevenuePaise,
        totalRevenuePaise,
        totalOrders: Number(totalOrdersSnap.data().count || 0),
        paidOrders: paidOrders.length,
        totalBookings,
        confirmedBookings: Number(confirmedSnap.data().count || 0),
        activeProjects: stageSnaps
          .slice(0, 4)
          .reduce((s, snap) => s + Number(snap.data().count || 0), 0),
        totalCustomers: Number(customersSnap.data().count || 0),
        conversionRate,
      },
      stageDistribution: STAGE_ORDER.map((stage, i) => ({
        stage,
        count: Number(stageSnaps[i].data().count || 0),
      })),
      monthlySeries: [],
      packageSeries: ['basic', 'standard', 'premium', 'e-commerce'].map((slug) => ({
        package: slug,
        orders: paidOrders.filter((o) => o.packageSlug === slug).length,
      })),
    };
  }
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

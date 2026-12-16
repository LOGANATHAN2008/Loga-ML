import { db, FieldValue } from '../config/firebase.js';
import {
  deleteDocument,
  generateOrdersReport,
  listCollectionPaginated,
  setReviewApproval,
  triggerSitemapRebuild,
  updateAvailabilitySettings,
  updateBookingStatus,
  upsertDocument,
} from '../services/adminCrudService.js';
import {
  assignDeveloperToProject,
  createAdminProject,
  getAdminAnalytics,
  listDeveloperActivities,
  listDeveloperProjects,
  listUsers,
  refundPaidOrder,
  setUserRole,
  toggleUserActive,
  updateProjectDetails,
  updateProjectStage,
} from '../services/adminService.js';
import { listAuditLogs, recordAuditLog } from '../services/auditService.js';
import { attachOrGenerateMeetLink } from '../services/bookingService.js';
import {
  buildCustomInvoicePdf,
  createAdminInvoice,
  deleteAdminInvoice,
  ensureOrderShareToken,
  listAdminInvoices,
  updateAdminInvoice,
} from '../services/invoiceService.js';
import {
  notifyAdmins,
  notifyUser,
  runSmartNotificationChecks,
} from '../services/notificationService.js';
import { clearPublicCatalogCache, listPackagesAdmin } from '../services/publicService.js';
import {
  getIntegrationsStatus,
  getSettingsDoc,
  listSettingsHistory,
  resetSettingsDoc,
  restoreSettingsVersion,
  saveSettingsDoc,
} from '../services/settingsService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { serializeDoc } from '../utils/firestore.js';

export const getAnalytics = asyncHandler(async (_req, res) => {
  const data = await getAdminAnalytics();
  res.json({ ok: true, data });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const result = await listUsers(req.query);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const postUserRole = asyncHandler(async (req, res) => {
  const updated = await setUserRole({
    uid: req.params.uid,
    role: req.body.role,
    adminRole: req.body.adminRole || 'owner',
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const patchUserActive = asyncHandler(async (req, res) => {
  const updated = await toggleUserActive({ uid: req.params.uid, isActive: req.body.isActive });
  await recordAuditLog({
    actor: req.user,
    action: req.body.isActive ? 'user.activate' : 'user.deactivate',
    target: 'users',
    targetId: req.params.uid,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const getMyDeveloperProjects = asyncHandler(async (req, res) => {
  const items = await listDeveloperProjects({
    uid: req.user.uid,
    role: req.user.role,
    scope: req.query.scope === 'all' ? 'all' : 'assigned',
  });
  res.json({ ok: true, data: items });
});

export const getMyDeveloperActivities = asyncHandler(async (req, res) => {
  const items = await listDeveloperActivities({
    uid: req.user.uid,
    role: req.user.role,
    scope: req.query.scope === 'all' ? 'all' : 'assigned',
    limitCount: req.query.limit ? Number(req.query.limit) : 20,
  });
  res.json({ ok: true, data: items });
});

export const postDeveloperProject = asyncHandler(async (req, res) => {
  const created = await createAdminProject({
    payload: req.body,
    actor: req.user,
    ip: req.ip,
  });
  res.status(201).json({ ok: true, data: created });
});

export const patchProjectDetails = asyncHandler(async (req, res) => {
  const updated = await updateProjectDetails({
    projectId: req.params.projectId,
    actor: req.user,
    payload: req.body,
  });
  await recordAuditLog({
    actor: req.user,
    action: 'project.details_update',
    target: 'projects',
    targetId: req.params.projectId,
    details: { title: req.body?.title, stage: req.body?.stage, progress: req.body?.progress },
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const postAdminProject = asyncHandler(async (req, res) => {
  const created = await createAdminProject({
    payload: req.body,
    actor: req.user,
    ip: req.ip,
  });
  res.status(201).json({ ok: true, data: created });
});

export const postAssignDeveloper = asyncHandler(async (req, res) => {
  const updated = await assignDeveloperToProject({
    projectId: req.params.projectId,
    developerId: req.body.developerId,
  });
  await recordAuditLog({
    actor: req.user,
    action: 'project.assign_developer',
    target: 'projects',
    targetId: req.params.projectId,
    details: { developerId: req.body.developerId },
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const patchProjectStage = asyncHandler(async (req, res) => {
  const updated = await updateProjectStage({
    projectId: req.params.projectId,
    actor: req.user,
    payload: req.body,
  });
  await recordAuditLog({
    actor: req.user,
    action: 'project.stage_update',
    target: 'projects',
    targetId: req.params.projectId,
    details: req.body,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const patchApproveRequirements = asyncHandler(async (req, res) => {
  const updated = await updateProjectStage({
    projectId: req.params.projectId,
    actor: req.user,
    payload: {
      stage: 'requirements_approved',
      progress: 25,
      message: req.body?.message || 'Requirements approved by admin.',
    },
  });
  await recordAuditLog({
    actor: req.user,
    action: 'project.approve_requirements',
    target: 'projects',
    targetId: req.params.projectId,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const postOrderRefund = asyncHandler(async (req, res) => {
  const result = await refundPaidOrder({ orderCode: req.params.orderCode });
  await recordAuditLog({
    actor: req.user,
    action: 'order.refund',
    target: 'orders',
    targetId: req.params.orderCode,
    ip: req.ip,
  });
  res.json({ ok: true, data: result });
});

export const getAdminCollection = (collectionName, orderField, orderDir = 'desc') =>
  asyncHandler(async (req, res) => {
    const result = await listCollectionPaginated(
      collectionName,
      orderField,
      orderDir,
      req.query
    );
    res.json({ ok: true, data: result.items, pagination: result.pagination });
  });

const SITEMAP_COLLECTIONS = new Set(['services', 'packages', 'portfolio']);

export const upsertAdminDoc = (collectionName, idParam = 'id') =>
  asyncHandler(async (req, res) => {
    const docId = req.params[idParam] || req.body.slug || req.body.code || null;
    const saved = await upsertDocument(collectionName, docId, req.body);
    clearPublicCatalogCache(
      collectionName === 'portfolio' ? 'portfolio' : collectionName.replace(/s$/, '')
    );
    await recordAuditLog({
      actor: req.user,
      action: `${collectionName}.upsert`,
      target: collectionName,
      targetId: saved?.id || docId || 'new',
      ip: req.ip,
    });
    if (SITEMAP_COLLECTIONS.has(collectionName)) {
      triggerSitemapRebuild({ reason: `${collectionName}_upserted` }).catch((err) => {
        console.warn('[sitemap] Auto deploy hook failed:', err.message);
      });
    }
    res.json({ ok: true, data: saved });
  });

export const deleteAdminDoc = (collectionName, idParam = 'id') =>
  asyncHandler(async (req, res) => {
    const result = await deleteDocument(collectionName, req.params[idParam]);
    clearPublicCatalogCache(
      collectionName === 'portfolio' ? 'portfolio' : collectionName.replace(/s$/, '')
    );
    await recordAuditLog({
      actor: req.user,
      action: `${collectionName}.delete`,
      target: collectionName,
      targetId: req.params[idParam],
      ip: req.ip,
    });
    if (SITEMAP_COLLECTIONS.has(collectionName)) {
      triggerSitemapRebuild({ reason: `${collectionName}_deleted` }).catch((err) => {
        console.warn('[sitemap] Auto deploy hook failed:', err.message);
      });
    }
    res.json({ ok: true, data: result });
  });

export const patchAdminBookingStatus = asyncHandler(async (req, res) => {
  const updated = await updateBookingStatus({
    bookingId: req.params.bookingId,
    status: req.body.status,
  });
  await recordAuditLog({
    actor: req.user,
    action: 'booking.status_update',
    target: 'bookings',
    targetId: req.params.bookingId,
    details: { status: req.body.status },
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const putAdminAvailability = asyncHandler(async (req, res) => {
  const updated = await updateAvailabilitySettings(req.body);
  await recordAuditLog({
    actor: req.user,
    action: 'booking.availability_update',
    target: 'settings',
    targetId: 'availability',
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const patchAdminReview = asyncHandler(async (req, res) => {
  const updated = await setReviewApproval({
    reviewId: req.params.reviewId,
    isApproved: req.body.isApproved,
  });
  clearPublicCatalogCache('reviews');
  await recordAuditLog({
    actor: req.user,
    action: req.body.isApproved ? 'review.approve' : 'review.hide',
    target: 'reviews',
    targetId: req.params.reviewId,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const exportAdminReport = asyncHandler(async (req, res) => {
  const { from, to, format } = req.query;
  const report = await generateOrdersReport({
    fromDate: from,
    toDate: to,
    format: format === 'pdf' ? 'pdf' : 'csv',
  });
  res.setHeader('Content-Type', report.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
  res.send(report.buffer);
});

export const postRebuildSitemap = asyncHandler(async (req, res) => {
  const result = await triggerSitemapRebuild({ reason: 'admin_manual_trigger' });
  await recordAuditLog({
    actor: req.user,
    action: 'sitemap.rebuild',
    target: 'sitemap',
    targetId: 'vercel',
    details: result,
    ip: req.ip,
  });
  res.json({ ok: true, data: result });
});

export const getAdminSettingsDoc = asyncHandler(async (req, res) => {
  const data = await getSettingsDoc(req.params.docId, req.user);
  res.json({ ok: true, data });
});

export const putAdminSettingsDoc = asyncHandler(async (req, res) => {
  const data = await saveSettingsDoc({
    docId: req.params.docId,
    payload: req.body || {},
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data });
});

export const postResetSettingsDoc = asyncHandler(async (req, res) => {
  const data = await resetSettingsDoc({
    docId: req.params.docId,
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data });
});

export const getAdminSettingsHistory = asyncHandler(async (req, res) => {
  const items = await listSettingsHistory(req.params.docId, req.user);
  res.json({ ok: true, data: items });
});

export const postRestoreSettingsVersion = asyncHandler(async (req, res) => {
  const data = await restoreSettingsVersion({
    docId: req.params.docId,
    historyId: req.params.historyId,
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data });
});

export const getAdminAuditLogs = asyncHandler(async (req, res) => {
  const result = await listAuditLogs(req.query);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const getAdminIntegrationsStatus = asyncHandler(async (_req, res) => {
  const data = getIntegrationsStatus();
  res.json({ ok: true, data });
});

export const getAdminInvoices = asyncHandler(async (req, res) => {
  const result = await listAdminInvoices(req.query);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const postAdminInvoice = asyncHandler(async (req, res) => {
  const created = await createAdminInvoice({
    payload: req.body,
    actor: req.user,
    ip: req.ip,
  });
  res.status(201).json({ ok: true, data: created });
});

export const putAdminInvoice = asyncHandler(async (req, res) => {
  const updated = await updateAdminInvoice({
    invoiceNumber: req.params.invoiceNumber,
    payload: req.body,
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

export const removeAdminInvoice = asyncHandler(async (req, res) => {
  const result = await deleteAdminInvoice({
    invoiceNumber: req.params.invoiceNumber,
    actor: req.user,
    ip: req.ip,
  });
  res.json({ ok: true, data: result });
});

export const getAdminInvoicePdf = asyncHandler(async (req, res) => {
  const buffer = await buildCustomInvoicePdf({
    invoiceNumber: req.params.invoiceNumber,
    requireShareToken: false,
  });
  const isInline = req.query.inline === '1' || req.query.inline === 'true';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isInline ? 'inline' : 'attachment'}; filename="LogaML-Invoice-${req.params.invoiceNumber}.pdf"`
  );
  res.send(buffer);
});

export const postOrderShareToken = asyncHandler(async (req, res) => {
  const result = await ensureOrderShareToken(req.params.orderCode);
  res.json({ ok: true, data: result });
});

export const patchAdminInquiry = asyncHandler(async (req, res) => {
  const saved = await upsertDocument('contactMessages', req.params.id, {
    ...(req.body.status !== undefined && { status: req.body.status }),
    ...(req.body.adminNote !== undefined && { adminNote: String(req.body.adminNote || '').trim() }),
  });
  await recordAuditLog({
    actor: req.user,
    action: 'inquiry.update',
    target: 'contactMessages',
    targetId: req.params.id,
    details: req.body,
    ip: req.ip,
  });
  res.json({ ok: true, data: saved });
});

export const getAdminPackages = asyncHandler(async (_req, res) => {
  const items = await listPackagesAdmin();
  res.json({ ok: true, data: items });
});

export const postSetFeaturedPackage = asyncHandler(async (req, res) => {
  const targetSlug = req.params.id;
  const col = db.collection('packages');
  const snap = await col.get();
  if (!snap.docs.some((d) => d.id === targetSlug)) {
    return res.status(404).json({ ok: false, error: { message: 'Package not found.' } });
  }
  const batch = db.batch();
  snap.docs.forEach((docSnap) => {
    batch.update(docSnap.ref, { isFeatured: docSnap.id === targetSlug });
  });
  await batch.commit();
  clearPublicCatalogCache('package');
  await recordAuditLog({
    actor: req.user,
    action: 'package.set_featured',
    target: 'packages',
    targetId: targetSlug,
    ip: req.ip,
  });
  const items = await listPackagesAdmin();
  res.json({ ok: true, data: items });
});

export const getAdminPayments = asyncHandler(async (_req, res) => {
  const [paySnap, ordersSnap, invoicesSnap] = await Promise.all([
    db.collection('payments').orderBy('createdAt', 'desc').limit(100).get(),
    db.collection('orders').orderBy('createdAt', 'desc').limit(100).get(),
    db.collection('invoices').orderBy('createdAt', 'desc').limit(100).get(),
  ]);

  const orderMap = new Map();
  ordersSnap.docs.forEach((d) => {
    const data = serializeDoc(d);
    orderMap.set(d.id, data);
  });

  const paymentOrderCodes = new Set();
  const razorpayItems = paySnap.docs.map((d) => {
    const p = serializeDoc(d);
    if (p.orderCode) paymentOrderCodes.add(p.orderCode);
    const ord = orderMap.get(p.orderCode) || null;
    return {
      ...p,
      source: 'razorpay',
      paymentMethod: p.method || 'Razorpay',
      customerName: ord?.customerName || '',
      customerEmail: ord?.customerEmail || '',
      customerPhone: ord?.customerPhone || '',
      packageName: ord?.packageName || ord?.packageSlug || '',
      orderStatus: ord?.status || p.status,
    };
  });

  const invoiceItems = invoicesSnap.docs
    .map((d) => serializeDoc(d))
    .filter(
      (inv) =>
        /razorpay/i.test(String(inv.paymentMethod || '')) &&
        (!inv.orderCode || !paymentOrderCodes.has(inv.orderCode))
    )
    .map((inv) => {
      const code = inv.invoiceNumber || inv.id;
      const mappedStatus =
        inv.status === 'paid'
          ? 'captured'
          : ['pending', 'partial'].includes(inv.status)
            ? 'created'
            : 'failed';
      const packageSummary = Array.isArray(inv.items)
        ? inv.items.map((item) => item.title).filter(Boolean).join(', ')
        : 'Custom Invoice';
      return {
        id: inv.transactionId || code,
        invoiceNumber: code,
        orderCode: code,
        source: 'invoice',
        paymentMethod: inv.paymentMethod || 'UPI',
        razorpayPaymentId: inv.transactionId || inv.paymentMethod || 'Manual Invoice',
        amountPaise: Number(inv.totalPaise || 0),
        status: mappedStatus,
        orderStatus: inv.status || 'paid',
        customerName: inv.customerName || '',
        customerEmail: inv.customerEmail || '',
        customerPhone: inv.customerPhone || '',
        packageName: packageSummary,
        createdAt: inv.issuedAt || inv.createdAt,
      };
    });

  const items = [...razorpayItems, ...invoiceItems].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  res.json({ ok: true, data: items });
});

export const postOrderReminder = asyncHandler(async (req, res) => {
  const orderSnap = await db.doc(`orders/${req.params.orderCode}`).get();
  if (!orderSnap.exists) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  const order = orderSnap.data();
  const kind = req.body?.kind === 'deadline' ? 'deadline' : 'payment';
  if (order.userId) {
    await notifyUser({
      userId: order.userId,
      type: kind === 'deadline' ? 'deadline_reminder' : 'payment_reminder',
      title:
        kind === 'deadline'
          ? `Project Milestone Reminder (${req.params.orderCode})`
          : `Pending Payment Reminder (${req.params.orderCode})`,
      body:
        req.body?.message ||
        (kind === 'deadline'
          ? `Quick update on your ${order.packageName} build — check your project portal for latest status.`
          : `Your order ${req.params.orderCode} for ${order.packageName} is awaiting payment completion.`),
      link: order.projectId ? `/dashboard/projects/${order.projectId}` : '/dashboard/orders',
    });
  }
  await recordAuditLog({
    actor: req.user,
    action: `order.${kind}_reminder`,
    target: 'orders',
    targetId: req.params.orderCode,
    ip: req.ip,
  });
  res.json({ ok: true, data: { sent: true } });
});

export const postRunSmartNotificationChecks = asyncHandler(async (req, res) => {
  const summary = await runSmartNotificationChecks();
  await recordAuditLog({
    actor: req.user,
    action: 'notifications.smart_checks',
    target: 'notifications',
    details: summary,
    ip: req.ip,
  });
  res.json({ ok: true, data: summary });
});

export const getAdminChatThreads = asyncHandler(async (_req, res) => {
  const snap = await db.collection('chatThreads').orderBy('updatedAt', 'desc').limit(60).get();
  res.json({ ok: true, data: snap.docs.map(serializeDoc) });
});

export const postAdminChatReply = asyncHandler(async (req, res) => {
  const threadId = req.params.threadId;
  const threadRef = db.doc(`chatThreads/${threadId}`);
  const snap = await threadRef.get();
  if (!snap.exists) {
    throw new AppError('Chat thread not found.', 404, 'THREAD_NOT_FOUND');
  }
  const thread = snap.data();
  const text = String(req.body?.text || '').trim();
  const audioUrl = String(req.body?.audioUrl || '').trim();
  if (!text && !audioUrl) {
    throw new AppError('Reply message or voice clip is required.', 400, 'EMPTY_MESSAGE');
  }

  const msgRef = threadRef.collection('messages').doc();
  await msgRef.set({
    senderRole: 'admin',
    senderName: req.user.name || req.user.email || 'Admin',
    senderId: req.user.uid,
    text,
    audioUrl: audioUrl || null,
    createdAt: FieldValue.serverTimestamp(),
  });

  await threadRef.update({
    lastMessage: text || 'Voice message',
    unreadForAdmin: 0,
    updatedAt: FieldValue.serverTimestamp(),
  });

  if (thread.userId) {
    await notifyUser({
      userId: thread.userId,
      type: 'admin_chat_reply',
      title: 'New Support Reply from Loga ML',
      body: text ? text.slice(0, 100) : 'Sent a voice message reply.',
      link: '/dashboard/inbox',
    });
  }

  res.status(201).json({ ok: true, data: serializeDoc(await msgRef.get()) });
});

export const postRequestProjectRevision = asyncHandler(async (req, res) => {
  const projectRef = db.doc(`projects/${req.params.projectId}`);
  const snap = await projectRef.get();
  if (!snap.exists) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  const project = snap.data();
  if (req.user.role !== 'admin' && project.customerId !== req.user.uid) {
    throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  }

  const note = String(req.body?.note || '').trim();
  if (!note) {
    throw new AppError('Please describe the revision you want.', 400, 'NOTE_REQUIRED');
  }

  const nextUsed = Number(project.revisionsUsed || 0) + 1;
  const batch = db.batch();
  batch.update(projectRef, {
    revisionsUsed: nextUsed,
    lastRevisionAt: FieldValue.serverTimestamp(),
  });
  batch.set(projectRef.collection('updates').doc(), {
    authorId: req.user.uid,
    authorName: req.user.name || req.user.email || 'Client',
    message: `[Revision Request #${nextUsed}] ${note}`,
    stage: project.stage,
    progress: project.progress || 0,
    createdAt: FieldValue.serverTimestamp(),
  });
  await batch.commit();

  await notifyAdmins({
    type: 'revision_requested',
    eventKey: 'customerReply',
    title: `Revision Requested: ${project.title}`,
    body: note.slice(0, 110),
    link: '/admin?tab=projects',
  });
  if (project.developerId) {
    await notifyUser({
      userId: project.developerId,
      type: 'revision_requested',
      title: `Client Revision #${nextUsed}: ${project.title}`,
      body: note.slice(0, 110),
      link: `/developer`,
    });
  }

  res.status(201).json({ ok: true, data: { revisionsUsed: nextUsed } });
});

export const postGenerateBookingMeet = asyncHandler(async (req, res) => {
  const updated = await attachOrGenerateMeetLink({
    bookingId: req.params.bookingId,
    customMeetLink: req.body?.meetLink || '',
  });
  await recordAuditLog({
    actor: req.user,
    action: 'booking.meet_attached',
    target: 'bookings',
    targetId: req.params.bookingId,
    details: { meetLink: updated.meetLink },
    ip: req.ip,
  });
  res.json({ ok: true, data: updated });
});

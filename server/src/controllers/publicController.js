import { db, FieldValue } from '../config/firebase.js';
import {
  getPackageBySlug,
  getPortfolioBySlug,
  getServiceBySlug,
  listApprovedReviews,
  listFaqs,
  listPackages,
  listPortfolio,
  listServices,
  saveContactMessage,
} from '../services/publicService.js';
import { buildCustomInvoicePdf, buildSharedOrderInvoicePdf } from '../services/invoiceService.js';
import { reconcileScheduledFestivals } from '../services/festivalService.js';
import { notifyAdmins } from '../services/notificationService.js';
import { getAllPublicSettings } from '../services/settingsService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { serializeDoc } from '../utils/firestore.js';

export const getSharedCustomInvoicePdf = asyncHandler(async (req, res) => {
  const buffer = await buildCustomInvoicePdf({
    invoiceNumber: req.params.invoiceNumber,
    shareToken: req.query.token,
    requireShareToken: true,
  });
  const isInline = req.query.inline === '1' || req.query.inline === 'true';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isInline ? 'inline' : 'attachment'}; filename="LogaML-Invoice-${req.params.invoiceNumber}.pdf"`
  );
  res.send(buffer);
});

export const getSharedOrderInvoicePdf = asyncHandler(async (req, res) => {
  const buffer = await buildSharedOrderInvoicePdf({
    orderCode: req.params.orderCode,
    shareToken: req.query.token,
  });
  const isInline = req.query.inline === '1' || req.query.inline === 'true';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isInline ? 'inline' : 'attachment'}; filename="LogaML-Invoice-${req.params.orderCode}.pdf"`
  );
  res.send(buffer);
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  await reconcileScheduledFestivals().catch(() => { });
  const data = await getAllPublicSettings();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, data });
});

const CACHE_CONTROL_PUBLIC = 'public, max-age=60, stale-while-revalidate=300';

export const getServices = asyncHandler(async (req, res) => {
  const result = await listServices(req.query);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await getServiceBySlug(req.params.slug);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: service });
});

export const getPackages = asyncHandler(async (req, res) => {
  const result = await listPackages(req.query);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const getPackage = asyncHandler(async (req, res) => {
  const pkg = await getPackageBySlug(req.params.slug);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: pkg });
});

export const getFaqs = asyncHandler(async (req, res) => {
  const result = await listFaqs(req.query);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const getPortfolio = asyncHandler(async (req, res) => {
  const result = await listPortfolio(req.query);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: result.items, pagination: result.pagination });
});

export const getPortfolioItem = asyncHandler(async (req, res) => {
  const item = await getPortfolioBySlug(req.params.slug);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({ ok: true, data: item });
});

export const getReviews = asyncHandler(async (req, res) => {
  const result = await listApprovedReviews(req.query);
  res.setHeader('Cache-Control', CACHE_CONTROL_PUBLIC);
  res.json({
    ok: true,
    data: result.items,
    summary: result.summary,
    pagination: result.pagination,
  });
});

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, phone, message, website } = req.body;

  if (website && website.trim().length > 0) {
    return res.status(201).json({
      ok: true,
      message: 'Thank you for contacting Loga ML. We will respond shortly.',
    });
  }

  const saved = await saveContactMessage({ name, email, phone, message });
  return res.status(201).json({
    ok: true,
    data: saved,
    message: 'Thank you for contacting Loga ML. We will respond shortly.',
  });
});

export const postPublicChatMessage = asyncHandler(async (req, res) => {
  const rawThreadId = req.user?.uid || req.body?.threadId || '';
  const threadId = String(rawThreadId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  if (!threadId) {
    throw new AppError('Chat session ID required.', 400, 'THREAD_REQUIRED');
  }
  const text = String(req.body?.text || '').trim().slice(0, 2000);
  const audioUrl = String(req.body?.audioUrl || '').trim();
  if (audioUrl && audioUrl.length > 500000) {
    throw new AppError('Voice clip is too large (keep under 30 seconds).', 400, 'AUDIO_TOO_LARGE');
  }
  if (!text && !audioUrl) {
    throw new AppError('Message or voice clip required.', 400, 'EMPTY_MESSAGE');
  }

  const senderName =
    req.user?.name || req.body?.senderName?.trim() || 'Website Visitor';
  const senderEmail = req.user?.email || req.body?.senderEmail?.trim() || '';
  const senderPhone = String(req.body?.senderPhone || '').trim();

  const threadRef = db.doc(`chatThreads/${threadId}`);
  const msgRef = threadRef.collection('messages').doc();

  await threadRef.set(
    {
      threadId,
      userId: req.user?.uid || null,
      customerName: senderName,
      customerEmail: senderEmail,
      customerPhone: senderPhone,
      lastMessage: text || 'Voice message',
      unreadForAdmin: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await msgRef.set({
    senderRole: 'client',
    senderName,
    senderId: req.user?.uid || threadId,
    text,
    audioUrl: audioUrl || null,
    createdAt: FieldValue.serverTimestamp(),
  });

  notifyAdmins({
    type: 'customer_reply',
    eventKey: 'customerReply',
    title: `Live Chat: ${senderName}`,
    body: text ? text.slice(0, 100) : 'Sent a voice message in Live Support Chat.',
    link: '/admin?tab=communication',
  }).catch(() => { });

  res.status(201).json({ ok: true, data: serializeDoc(await msgRef.get()) });
});

export const getPublicChatMessages = asyncHandler(async (req, res) => {
  const threadId = String(req.params.threadId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!threadId) return res.json({ ok: true, data: [] });
  const snap = await db
    .collection(`chatThreads/${threadId}/messages`)
    .orderBy('createdAt', 'asc')
    .limit(50)
    .get();
  res.json({ ok: true, data: snap.docs.map(serializeDoc) });
});

import { Router } from 'express';
import { z } from 'zod';
import {
  deleteAdminDoc,
  exportAdminReport,
  getAdminAuditLogs,
  getAdminCollection,
  getAdminIntegrationsStatus,
  getAdminInvoicePdf,
  getAdminInvoices,
  getAdminPackages,
  getAdminPayments,
  getAdminSettingsDoc,
  getAdminSettingsHistory,
  getAdminUsers,
  getAnalytics,
  getAdminChatThreads,
  patchAdminBookingStatus,
  patchAdminInquiry,
  patchAdminReview,
  patchApproveRequirements,
  patchUserActive,
  postAdminChatReply,
  postAdminInvoice,
  postAdminProject,
  postAssignDeveloper,
  postGenerateBookingMeet,
  postOrderRefund,
  postOrderReminder,
  postOrderShareToken,
  postRebuildSitemap,
  postResetSettingsDoc,
  postRestoreSettingsVersion,
  postRunSmartNotificationChecks,
  postSetFeaturedPackage,
  postUserRole,
  putAdminAvailability,
  putAdminInvoice,
  putAdminSettingsDoc,
  removeAdminInvoice,
  upsertAdminDoc,
} from '../controllers/adminController.js';
import { requireAdminRole, requireRole, verifyFirebaseToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();
router.use(verifyFirebaseToken, requireRole('admin'));

const OWNER_ONLY = requireAdminRole(['owner']);
const MANAGER_OR_OWNER = requireAdminRole(['owner', 'manager']);
const ANY_ADMIN = requireAdminRole(['owner', 'manager', 'support']);

const roleSchema = z.object({
  role: z.enum(['customer', 'developer', 'admin']),
  adminRole: z.enum(['owner', 'manager', 'support']).optional(),
});

const activeSchema = z.object({
  isActive: z.boolean(),
});

const assignDevSchema = z.object({
  developerId: z.string().min(1),
});

const bookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'cancelled', 'completed', 'no_show']),
});

const availabilitySchema = z.object({
  weekly: z.record(
    z.string(),
    z.object({
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
    })
  ),
  slotMinutes: z.number().int().min(15).max(120),
  blockedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
});

const reviewApprovalSchema = z.object({
  isApproved: z.boolean(),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(50).transform((s) => s.toUpperCase()),
  type: z.enum(['percent', 'flat']),
  value: z.number().int().positive(),
  maxUses: z.number().int().positive().nullable().optional(),
  usedCount: z.number().int().nonnegative().optional().default(0),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  offerType: z.enum(['coupon', 'festival', 'early_bird', 'limited_time', 'bulk']).optional().default('coupon'),
  title: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().default(true),
});

const serviceSchema = z.object({
  slug: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().min(5).max(1000),
  icon: z.string().trim().min(1).max(64),
  number: z.string().trim().max(10).optional().default('01'),
  isPopular: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const packageSchema = z.object({
  slug: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(150),
  subtitle: z.string().trim().max(150).optional().default(''),
  badge: z.string().trim().max(80).optional().default(''),
  invoiceDesc: z.string().trim().max(300).optional().default(''),
  footnote: z.string().trim().max(200).optional().default(''),
  pricePaise: z.number().int().positive(),
  originalPricePaise: z.number().int().nonnegative().nullable().optional(),
  deliveryDays: z.number().int().positive(),
  features: z.array(z.string().trim().min(1)).min(1),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(3000),
  sortOrder: z.number().int().default(0),
});

const portfolioSchema = z.object({
  slug: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(2).max(150),
  category: z.enum(['Websites', 'Web Apps', 'E-commerce', 'Mobile']),
  description: z.string().trim().min(10).max(2000),
  stack: z.array(z.string().trim().min(1)).min(1),
  imageUrl: z.string().optional().default(''),
  imagePublicId: z.string().optional().default(''),
  liveUrl: z.string().optional().default(''),
  githubUrl: z.string().optional().default(''),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

// Analytics & Reports
router.get('/analytics', ANY_ADMIN, getAnalytics);
router.get('/reports/export', MANAGER_OR_OWNER, exportAdminReport);

// Users & Roles
router.get('/users', ANY_ADMIN, getAdminUsers);
router.post('/users/:uid/role', OWNER_ONLY, validateBody(roleSchema), postUserRole);
router.patch('/users/:uid/active', MANAGER_OR_OWNER, validateBody(activeSchema), patchUserActive);

const createProjectSchema = z.object({
  title: z.string().trim().min(2, 'Project title is required').max(150),
  description: z.string().trim().max(2000).optional().default(''),
  customerName: z.string().trim().min(2, 'Customer name is required').max(150),
  customerEmail: z.string().trim().max(255).optional().default(''),
  customerPhone: z.string().trim().max(32).optional().default(''),
  customerCompany: z.string().trim().max(150).optional().default(''),
  customerId: z.string().trim().max(128).optional().nullable(),
  developerId: z.string().trim().max(128).optional().nullable(),
  orderCode: z.string().trim().max(80).optional().default(''),
  packageName: z.string().trim().max(120).optional().default('Custom Website'),
  stage: z
    .enum([
      'booking_confirmed',
      'requirements_approved',
      'development_started',
      'testing',
      'completed',
    ])
    .optional()
    .default('booking_confirmed'),
  progress: z.number().int().min(0).max(100).optional(),
  deliveryDays: z.number().int().min(1).max(365).optional().default(7),
  dueDate: z.string().trim().max(64).optional().nullable(),
  liveUrl: z.string().trim().max(500).optional().default(''),
  paymentStatus: z.enum(['paid', 'pending', 'partial']).optional().default('paid'),
});

// Projects
router.get('/projects', ANY_ADMIN, getAdminCollection('projects', 'startDate', 'desc'));
router.post('/projects', MANAGER_OR_OWNER, validateBody(createProjectSchema), postAdminProject);
router.post('/projects/:projectId/assign', MANAGER_OR_OWNER, validateBody(assignDevSchema), postAssignDeveloper);
router.patch('/projects/:projectId/approve', MANAGER_OR_OWNER, patchApproveRequirements);
router.delete('/projects/:projectId', MANAGER_OR_OWNER, deleteAdminDoc('projects'));

const invoiceItemSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).optional().default(''),
  badge: z.string().trim().max(40).optional().default(''),
  qty: z.number().int().min(1).max(500).optional().default(1),
  unitPriceRupees: z.number().nonnegative().optional(),
  unitPricePaise: z.number().nonnegative().optional(),
});

const invoicePayloadSchema = z.object({
  invoiceNumber: z.string().trim().max(40).optional().default(''),
  customerName: z.string().trim().min(2, 'Customer name is required').max(150),
  customerPhone: z.string().trim().min(5, 'Phone number is required').max(32),
  customerEmail: z.string().trim().max(255).optional().default(''),
  customerCompany: z.string().trim().max(150).optional().default(''),
  customerAddress: z.string().trim().max(250).optional().default(''),
  issuedAt: z.string().optional(),
  status: z.enum(['paid', 'pending', 'partial', 'cancelled']).optional().default('paid'),
  paymentMethod: z.string().trim().max(40).optional().default('UPI'),
  transactionId: z.string().trim().max(100).optional().default(''),
  items: z.array(invoiceItemSchema).min(1, 'Add at least one line item').max(30),
  discountType: z.enum(['flat', 'percent']).optional().default('flat'),
  discountValue: z.number().nonnegative().optional().default(0),
  taxPercent: z.number().min(0).max(50).optional().default(0),
  notes: z.union([z.string().max(1500), z.array(z.string().max(300))]).optional(),
});

// Orders, Payments & Refunds
router.get('/orders', ANY_ADMIN, getAdminCollection('orders', 'createdAt', 'desc'));
router.post('/orders/:orderCode/refund', OWNER_ONLY, postOrderRefund);
router.post('/orders/:orderCode/share-token', ANY_ADMIN, postOrderShareToken);
router.post('/orders/:orderCode/reminder', ANY_ADMIN, postOrderReminder);
router.get('/payments', ANY_ADMIN, getAdminPayments);

// Smart Notification Checks & Client Live Chat Inbox
router.post('/notifications/run-smart-checks', MANAGER_OR_OWNER, postRunSmartNotificationChecks);
router.get('/chat-threads', ANY_ADMIN, getAdminChatThreads);
router.post('/chat-threads/:threadId/reply', ANY_ADMIN, postAdminChatReply);

const inquiryPatchSchema = z.object({
  status: z.enum(['new', 'in_progress', 'replied', 'archived']).optional(),
  adminNote: z.string().max(1500).optional(),
});

// Custom Invoices CRUD & PDF
router.get('/invoices', ANY_ADMIN, getAdminInvoices);
router.post('/invoices', MANAGER_OR_OWNER, validateBody(invoicePayloadSchema), postAdminInvoice);
router.put('/invoices/:invoiceNumber', MANAGER_OR_OWNER, validateBody(invoicePayloadSchema.partial()), putAdminInvoice);
router.delete('/invoices/:invoiceNumber', MANAGER_OR_OWNER, removeAdminInvoice);
router.get('/invoices/:invoiceNumber/pdf', ANY_ADMIN, getAdminInvoicePdf);

// Contact Inquiries CRUD
router.get('/inquiries', ANY_ADMIN, getAdminCollection('contactMessages', 'createdAt', 'desc'));
router.patch('/inquiries/:id', ANY_ADMIN, validateBody(inquiryPatchSchema), patchAdminInquiry);
router.delete('/inquiries/:id', MANAGER_OR_OWNER, deleteAdminDoc('contactMessages'));

// Bookings & Availability
router.get('/bookings', ANY_ADMIN, getAdminCollection('bookings', 'slotStart', 'desc'));
router.patch('/bookings/:bookingId/status', ANY_ADMIN, validateBody(bookingStatusSchema), patchAdminBookingStatus);
router.post('/bookings/:bookingId/meet', ANY_ADMIN, postGenerateBookingMeet);
router.put('/settings/availability', MANAGER_OR_OWNER, validateBody(availabilitySchema), putAdminAvailability);

// Reviews
router.get('/reviews', ANY_ADMIN, getAdminCollection('reviews', 'createdAt', 'desc'));
router.patch('/reviews/:reviewId', MANAGER_OR_OWNER, validateBody(reviewApprovalSchema), patchAdminReview);

// Catalog & Coupons CRUD
router.get('/coupons', ANY_ADMIN, getAdminCollection('coupons', 'code', 'asc'));
router.post('/coupons', MANAGER_OR_OWNER, validateBody(couponSchema), upsertAdminDoc('coupons'));
router.put('/coupons/:id', MANAGER_OR_OWNER, validateBody(couponSchema), upsertAdminDoc('coupons'));
router.delete('/coupons/:id', MANAGER_OR_OWNER, deleteAdminDoc('coupons'));

router.post('/services', MANAGER_OR_OWNER, validateBody(serviceSchema), upsertAdminDoc('services'));
router.put('/services/:id', MANAGER_OR_OWNER, validateBody(serviceSchema), upsertAdminDoc('services'));
router.delete('/services/:id', MANAGER_OR_OWNER, deleteAdminDoc('services'));

router.get('/packages', ANY_ADMIN, getAdminPackages);
router.post('/packages', MANAGER_OR_OWNER, validateBody(packageSchema), upsertAdminDoc('packages'));
router.put('/packages/:id', MANAGER_OR_OWNER, validateBody(packageSchema), upsertAdminDoc('packages'));
router.post('/packages/:id/featured', MANAGER_OR_OWNER, postSetFeaturedPackage);
router.delete('/packages/:id', MANAGER_OR_OWNER, deleteAdminDoc('packages'));

router.post('/faqs', MANAGER_OR_OWNER, validateBody(faqSchema), upsertAdminDoc('faqs'));
router.put('/faqs/:id', MANAGER_OR_OWNER, validateBody(faqSchema), upsertAdminDoc('faqs'));
router.delete('/faqs/:id', MANAGER_OR_OWNER, deleteAdminDoc('faqs'));

router.post('/portfolio', MANAGER_OR_OWNER, validateBody(portfolioSchema), upsertAdminDoc('portfolio'));
router.put('/portfolio/:id', MANAGER_OR_OWNER, validateBody(portfolioSchema), upsertAdminDoc('portfolio'));
router.delete('/portfolio/:id', MANAGER_OR_OWNER, deleteAdminDoc('portfolio'));

// Settings Engine, Version History & Audit Log
router.get('/settings/:docId', MANAGER_OR_OWNER, getAdminSettingsDoc);
router.put('/settings/:docId', MANAGER_OR_OWNER, putAdminSettingsDoc);
router.post('/settings/:docId/reset', MANAGER_OR_OWNER, postResetSettingsDoc);
router.get('/settings/:docId/history', MANAGER_OR_OWNER, getAdminSettingsHistory);
router.post('/settings/:docId/restore/:historyId', MANAGER_OR_OWNER, postRestoreSettingsVersion);

router.get('/audit-logs', MANAGER_OR_OWNER, getAdminAuditLogs);
router.get('/integrations/status', OWNER_ONLY, getAdminIntegrationsStatus);

// Sitemap Rebuild (Vercel Deploy Hook)
router.post('/sitemap/rebuild', MANAGER_OR_OWNER, postRebuildSitemap);

export default router;

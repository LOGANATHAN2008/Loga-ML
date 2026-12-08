import { Router } from 'express';
import { z } from 'zod';
import {
  getOrderInvoicePdf,
  postCreateOrder,
  postOrderCancelRequest,
  postValidateCoupon,
  postVerifyPayment,
} from '../controllers/paymentController.js';
import { requireVerifiedEmail, verifyFirebaseToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const validateCouponSchema = z.object({
  code: z.string().trim().min(2).max(50),
  packageSlug: z.string().trim().min(1).max(120),
  addons: z.array(z.string().trim().max(40)).max(10).optional().default([]),
});

const requirementFileSchema = z.object({
  url: z.string().url().optional().default(''),
  publicId: z.string().min(1),
  name: z.string().min(1).max(255),
  bytes: z.number().nonnegative(),
  resourceType: z.string().optional().default('auto'),
  format: z.string().optional().default(''),
});

const createOrderSchema = z.object({
  packageSlug: z.string().trim().min(1).max(120),
  couponCode: z.string().trim().max(50).optional().default(''),
  addons: z.array(z.string().trim().max(40)).max(10).optional().default([]),
  requirements: z.object({
    businessName: z.string().trim().min(2).max(150),
    pagesNeeded: z.string().trim().min(1).max(200),
    contentReady: z.boolean(),
    colorPreferences: z.string().trim().max(200).optional().default(''),
    referenceUrls: z.string().trim().max(500).optional().default(''),
    notes: z.string().trim().max(3000).optional().default(''),
  }),
  requirementFiles: z.array(requirementFileSchema).max(5).optional().default([]),
  consentAccepted: z.literal(true, {
    errorMap: () => ({
      message: 'Please agree to the Terms of Service, Privacy Policy, and Refund Policy.',
    }),
  }),
  termsVersion: z.string().trim().max(20).optional().default('1.0'),
  privacyVersion: z.string().trim().max(20).optional().default('1.0'),
});

const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

const cancelRequestSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a brief cancellation reason').max(1000),
});

router.post('/coupons/validate', verifyFirebaseToken, validateBody(validateCouponSchema), postValidateCoupon);
router.post('/orders', verifyFirebaseToken, requireVerifiedEmail, validateBody(createOrderSchema), postCreateOrder);
router.post('/orders/:orderCode/cancel-request', verifyFirebaseToken, validateBody(cancelRequestSchema), postOrderCancelRequest);
router.post('/payments/verify', verifyFirebaseToken, validateBody(verifyPaymentSchema), postVerifyPayment);
router.get('/orders/:orderCode/invoice.pdf', verifyFirebaseToken, getOrderInvoicePdf);

export default router;

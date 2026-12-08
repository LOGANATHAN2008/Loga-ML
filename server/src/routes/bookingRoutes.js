import { Router } from 'express';
import { z } from 'zod';
import {
  getBooking,
  getSlots,
  postBooking,
  postCancelBooking,
} from '../controllers/bookingController.js';
import { verifyFirebaseToken } from '../middleware/auth.js';
import { bookingLimiter } from '../middleware/rateLimiters.js';
import { validateBody, validateQuery } from '../middleware/validate.js';

const router = Router();

const slotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
});

const createBookingSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\-\s]?)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian phone number'),
  company: z.string().trim().max(150).optional().default(''),
  websiteOrInstagram: z.string().trim().max(255).optional().default(''),
  websiteType: z.string().trim().min(2).max(150),
  description: z.string().trim().min(30, 'Description must be at least 30 characters').max(3000),
  features: z.array(z.string().trim().max(80)).max(20).optional().default([]),
  budgetRange: z.string().trim().min(2).max(64),
  referenceUrl: z.string().trim().max(500).optional().default(''),
  slotId: z.string().regex(/^\d{8}-\d{4}$/, 'Invalid slot format'),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Please agree to the Terms of Service and Privacy Policy.' }),
  }),
  termsVersion: z.string().trim().max(20).optional().default('1.0'),
  privacyVersion: z.string().trim().max(20).optional().default('1.0'),
});

const cancelSchema = z.object({
  reason: z.string().trim().max(500).optional().default(''),
});

router.get('/slots', validateQuery(slotsQuerySchema), getSlots);
router.post(
  '/bookings',
  bookingLimiter,
  verifyFirebaseToken,
  validateBody(createBookingSchema),
  postBooking
);
router.get('/bookings/:bookingId', verifyFirebaseToken, getBooking);
router.post(
  '/bookings/:bookingId/cancel',
  verifyFirebaseToken,
  validateBody(cancelSchema),
  postCancelBooking
);

export default router;

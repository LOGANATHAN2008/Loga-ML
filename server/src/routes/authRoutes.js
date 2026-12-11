import { Router } from 'express';
import { z } from 'zod';
import {
  deleteMyAccount,
  exportMyData,
  getCurrentUser,
  postAcceptLegal,
  postApplyReferral,
  postPwaInstalled,
  syncAuth,
} from '../controllers/authController.js';
import { verifyFirebaseToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const syncSchema = z.object({
  name: z.string().trim().max(150).optional(),
  phone: z.string().trim().max(32).optional(),
  company: z.string().trim().max(150).optional(),
  websiteOrInstagram: z.string().trim().max(255).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  referralCode: z.string().trim().max(32).optional(),
  termsVersion: z.string().trim().max(20).optional(),
  privacyVersion: z.string().trim().max(20).optional(),
});

const acceptLegalSchema = z.object({
  termsVersion: z.string().trim().min(1).max(20),
  privacyVersion: z.string().trim().min(1).max(20),
});

const deleteAccountSchema = z.object({
  confirmation: z.literal('DELETE'),
});

const referralSchema = z.object({
  referralCode: z.string().trim().min(3).max(32),
});

router.post('/sync', authLimiter, verifyFirebaseToken, validateBody(syncSchema), syncAuth);
router.post('/legal', authLimiter, verifyFirebaseToken, validateBody(acceptLegalSchema), postAcceptLegal);
router.post('/referral', authLimiter, verifyFirebaseToken, validateBody(referralSchema), postApplyReferral);
router.get('/export-data', verifyFirebaseToken, exportMyData);
router.delete('/account', verifyFirebaseToken, validateBody(deleteAccountSchema), deleteMyAccount);
router.post('/pwa-installed', authLimiter, verifyFirebaseToken, postPwaInstalled);
router.get('/me', verifyFirebaseToken, getCurrentUser);

export default router;

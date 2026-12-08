import { Router } from 'express';
import { z } from 'zod';
import {
  patchProjectStage,
  postRequestProjectRevision,
} from '../controllers/adminController.js';
import { requireRole, verifyFirebaseToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const stageSchema = z.object({
  stage: z
    .enum([
      'booking_confirmed',
      'requirements_approved',
      'development_started',
      'testing',
      'completed',
    ])
    .optional(),
  progress: z.number().int().min(0).max(100).optional(),
  message: z.string().trim().max(2000).optional().default(''),
  liveUrl: z.string().trim().max(500).optional(),
});

const revisionSchema = z.object({
  note: z.string().trim().min(5, 'Please describe the revision details').max(1500),
});

router.patch(
  '/:projectId/stage',
  verifyFirebaseToken,
  requireRole('developer', 'admin'),
  validateBody(stageSchema),
  patchProjectStage
);

router.post(
  '/:projectId/revision',
  verifyFirebaseToken,
  validateBody(revisionSchema),
  postRequestProjectRevision
);

export default router;

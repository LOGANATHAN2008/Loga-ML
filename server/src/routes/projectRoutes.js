import { Router } from 'express';
import { z } from 'zod';
import {
  getMyDeveloperActivities,
  getMyDeveloperProjects,
  patchProjectDetails,
  patchProjectStage,
  postDeveloperProject,
  postRequestProjectRevision,
} from '../controllers/adminController.js';
import { requireRole, verifyFirebaseToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const projectStageEnum = z.enum([
  'booking_confirmed',
  'requirements_approved',
  'development_started',
  'testing',
  'completed',
]);

const taskItemSchema = z.object({
  id: z.string().trim().max(64).optional(),
  title: z.string().trim().min(1).max(200),
  done: z.boolean().optional().default(false),
  createdAt: z.string().optional(),
});

const createProjectSchema = z.object({
  title: z.string().trim().min(2, 'Project name is required').max(150),
  description: z.string().trim().max(2000).optional().default(''),
  customerName: z.string().trim().min(2, 'Client name is required').max(150),
  customerEmail: z.string().trim().max(255).optional().default(''),
  customerPhone: z.string().trim().max(32).optional().default(''),
  customerCompany: z.string().trim().max(150).optional().default(''),
  customerId: z.string().trim().max(128).optional().nullable(),
  developerId: z.string().trim().max(128).optional().nullable(),
  orderCode: z.string().trim().max(80).optional().default(''),
  packageName: z.string().trim().max(120).optional().default('Custom Website'),
  stage: projectStageEnum.optional().default('booking_confirmed'),
  progress: z.number().int().min(0).max(100).optional(),
  deliveryDays: z.number().int().min(1).max(365).optional().default(7),
  dueDate: z.string().trim().max(64).optional().nullable(),
  liveUrl: z.string().trim().max(500).optional().default(''),
  paymentStatus: z.enum(['paid', 'pending', 'partial']).optional().default('paid'),
  tasks: z.array(taskItemSchema).max(50).optional(),
});

const updateProjectSchema = z.object({
  title: z.string().trim().min(2).max(150).optional(),
  description: z.string().trim().max(2000).optional(),
  customerName: z.string().trim().min(2).max(150).optional(),
  customerEmail: z.string().trim().max(255).optional(),
  customerPhone: z.string().trim().max(32).optional(),
  customerCompany: z.string().trim().max(150).optional(),
  packageName: z.string().trim().max(120).optional(),
  dueDate: z.string().trim().max(64).optional().nullable(),
  liveUrl: z.string().trim().max(500).optional(),
  stage: projectStageEnum.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  tasks: z.array(taskItemSchema).max(50).optional(),
  activityNote: z.string().trim().max(500).optional(),
});

const stageSchema = z.object({
  stage: projectStageEnum.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  message: z.string().trim().max(2000).optional().default(''),
  liveUrl: z.string().trim().max(500).optional(),
});

const revisionSchema = z.object({
  note: z.string().trim().min(5, 'Please describe the revision details').max(1500),
});

router.get(
  '/',
  verifyFirebaseToken,
  requireRole('developer', 'admin'),
  getMyDeveloperProjects
);

router.get(
  '/activities',
  verifyFirebaseToken,
  requireRole('developer', 'admin'),
  getMyDeveloperActivities
);

router.post(
  '/',
  verifyFirebaseToken,
  requireRole('developer', 'admin'),
  validateBody(createProjectSchema),
  postDeveloperProject
);

router.patch(
  '/:projectId',
  verifyFirebaseToken,
  requireRole('developer', 'admin'),
  validateBody(updateProjectSchema),
  patchProjectDetails
);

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

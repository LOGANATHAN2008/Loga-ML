import { Router } from 'express';
import { z } from 'zod';
import {
  deleteFile,
  getFileDownload,
  getRawFile,
  postDirectUpload,
  postDocumentLink,
  postUploadConfirm,
  postUploadSignature,
} from '../controllers/uploadController.js';
import { verifyFirebaseToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const purposeEnum = z.enum([
  'avatar',
  'portfolio',
  'package',
  'order_requirement',
  'project_deliverable',
  'project_asset',
]);

const signatureSchema = z.object({
  purpose: purposeEnum,
  targetId: z.string().trim().max(150).optional().default(''),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().max(150).optional().default(''),
  bytes: z.number().int().positive(),
});

const confirmSchema = z.object({
  purpose: purposeEnum,
  targetId: z.string().trim().max(150).optional().default(''),
  publicId: z.string().trim().min(1).max(400),
  url: z.string().url(),
  resourceType: z.string().trim().min(1).max(40),
  format: z.string().trim().max(32).optional().default(''),
  bytes: z.number().int().nonnegative(),
  fileName: z.string().trim().min(1).max(255),
});

const directUploadSchema = z.object({
  purpose: purposeEnum,
  targetId: z.string().trim().min(1).max(150),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().max(150).optional().default('application/octet-stream'),
  contentBase64: z.string().min(1),
});

const documentLinkSchema = z.object({
  projectId: z.string().trim().min(1).max(150),
  title: z.string().trim().min(1, 'Document title is required').max(150),
  url: z.string().trim().url('Please enter a valid URL').max(1000),
  kind: z.enum(['document_link', 'deliverable', 'asset']).optional().default('document_link'),
});

router.post('/uploads/signature', verifyFirebaseToken, validateBody(signatureSchema), postUploadSignature);
router.post('/uploads/confirm', verifyFirebaseToken, validateBody(confirmSchema), postUploadConfirm);
router.post('/uploads/direct', verifyFirebaseToken, validateBody(directUploadSchema), postDirectUpload);
router.post('/uploads/link', verifyFirebaseToken, validateBody(documentLinkSchema), postDocumentLink);
router.get('/files/:projectId/:fileId/download', verifyFirebaseToken, getFileDownload);
router.get('/files/:projectId/:fileId/raw', getRawFile);
router.delete('/files/:projectId/:fileId', verifyFirebaseToken, deleteFile);

export default router;

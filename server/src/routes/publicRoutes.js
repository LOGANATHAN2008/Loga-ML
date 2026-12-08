import { Router } from 'express';
import { z } from 'zod';
import { getSampleInvoicePdf } from '../controllers/paymentController.js';
import {
  getFaqs,
  getPackage,
  getPackages,
  getPortfolio,
  getPortfolioItem,
  getPublicChatMessages,
  getPublicSettings,
  getReviews,
  getService,
  getServices,
  getSharedCustomInvoicePdf,
  getSharedOrderInvoicePdf,
  postPublicChatMessage,
  submitContact,
} from '../controllers/publicController.js';
import { optionalFirebaseToken } from '../middleware/auth.js';
import { contactLimiter } from '../middleware/rateLimiters.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(150),
  email: z.string().trim().email('Please enter a valid email address').max(255),
  phone: z.string().trim().min(7, 'Please enter a valid phone number').max(32),
  message: z.string().trim().min(10, 'Please include at least 10 characters').max(3000),
  website: z.string().max(255).optional().default(''),
});

router.get('/settings/public', getPublicSettings);
router.get('/invoices/:invoiceNumber/pdf', getSharedCustomInvoicePdf);
router.get('/orders/:orderCode/shared-invoice.pdf', getSharedOrderInvoicePdf);
router.get('/services', getServices);
router.get('/services/:slug', getService);
router.get('/packages', getPackages);
router.get('/packages/:slug', getPackage);
router.get('/faqs', getFaqs);
router.get('/portfolio', getPortfolio);
router.get('/portfolio/:slug', getPortfolioItem);
router.get('/reviews', getReviews);
router.get('/sample-invoice.pdf', getSampleInvoicePdf);
router.post('/contact', contactLimiter, validateBody(contactSchema), submitContact);
router.post('/chat/messages', optionalFirebaseToken, postPublicChatMessage);
router.get('/chat/messages/:threadId', getPublicChatMessages);

export default router;

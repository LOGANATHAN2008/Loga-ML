import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  siteUrl: (process.env.SITE_URL || 'https://book.loganathanm.in').replace(/\/$/, ''),
  clientOrigin:
    process.env.CLIENT_ORIGIN || 'https://book.loganathanm.in,http://localhost:5173',
  vercelDeployHookUrl: process.env.VERCEL_DEPLOY_HOOK_URL || '',
  useEmulators: process.env.USE_EMULATORS === 'true',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || 'booking-website-2be00',
  firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT || '',
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  admin: {
    name: process.env.ADMIN_NAME || 'Loganathan M',
    email: process.env.ADMIN_EMAIL || 'support@loganathanm.in',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
    templateBooking: process.env.EMAILJS_TEMPLATE_BOOKING || '',
    templateOrder: process.env.EMAILJS_TEMPLATE_ORDER || '',
    templateStatus: process.env.EMAILJS_TEMPLATE_STATUS || '',
  },
  mail: {
    from:
      process.env.MAIL_FROM ||
      `Loga ML <${process.env.SMTP_USER || process.env.ADMIN_EMAIL || 'support@loganathanm.in'}>`,
    resendApiKey: process.env.RESEND_API_KEY || '',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT || 587),
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN || '',
  },
};

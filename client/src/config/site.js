import { SITE_URL } from './routes.config';

export const SITE = {
  brand: 'Loga ML',
  owner: 'Loganathan M',
  tagline: 'Premium websites for growing businesses',
  siteUrl: SITE_URL,
  website: 'https://loganathanm.in',
  email: 'support@loganathanm.in',
  whatsapp: '917010123479',
  instagram: 'https://www.instagram.com/loganathanm.in',
  linkedin: 'https://www.linkedin.com/in/loganathanm-in',
  location: 'Bengaluru, Karnataka, India',
  education: 'BCA (AI), Dayananda Sagar University',
  stats: { projects: '10+', certifications: '7' },
  legal: {
    termsVersion: '1.0',
    privacyVersion: '1.0',
    cookieVersion: '1.0',
    refundVersion: '1.0',
    lastUpdated: '2026-12-08',
    lastUpdatedLabel: '08 Dec 2026',
    effectiveDate: '2026-12-08',
    revisions: {
      basic: 2,
      standard: 3,
      premium: 5,
      'e-commerce': 5,
    },
    supportDays: {
      basic: 7,
      standard: 14,
      premium: 30,
      'e-commerce': 30,
    },
    refundRates: {
      beforeRequirementsApproved: '100% (minus Razorpay gateway fee, if any)',
      afterApprovalBeforeDevelopment: '80%',
      duringDevelopment: '50%',
      duringTestingOrAfterDelivery: 'No refund',
      cancelledByUs: '100%',
    },
  },
};

export function getWhatsAppUrl(
  message = `Hi ${SITE.owner}, I visited ${SITE.brand} and would like to discuss a website project.`
) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

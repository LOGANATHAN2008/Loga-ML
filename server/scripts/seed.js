import { db, FieldValue } from '../src/config/firebase.js';
import {
  CATALOG_VERSION,
  FAQ_2_ANSWER,
  PACKAGES_SEED,
} from '../src/data/catalogDefaults.js';

const SERVICES_SEED = [
  {
    slug: 'website-development',
    number: '01',
    title: 'Website Development',
    description: 'Modern, responsive and professional business websites.',
    icon: 'Monitor',
    isPopular: true,
    sortOrder: 1,
  },
  {
    slug: 'ui-ux-design',
    number: '02',
    title: 'UI/UX Design',
    description: 'Beautiful website layouts, Figma designs and user experiences.',
    icon: 'Palette',
    isPopular: false,
    sortOrder: 2,
  },
  {
    slug: 'e-commerce-development',
    number: '03',
    title: 'E-commerce Development',
    description: 'Online stores, product management and shopping cart systems.',
    icon: 'ShoppingCart',
    isPopular: false,
    sortOrder: 3,
  },
  {
    slug: 'booking-website',
    number: '04',
    title: 'Booking Website',
    description: 'Appointment booking, calendar and reservation systems.',
    icon: 'CalendarCheck',
    isPopular: false,
    sortOrder: 4,
  },
  {
    slug: 'web-application',
    number: '05',
    title: 'Web Application',
    description: 'Custom web applications, dashboards and business portals.',
    icon: 'Code',
    isPopular: false,
    sortOrder: 5,
  },
  {
    slug: 'responsive-design',
    number: '06',
    title: 'Responsive Design',
    description: 'Mobile, tablet and desktop optimized websites.',
    icon: 'Smartphone',
    isPopular: false,
    sortOrder: 6,
  },
  {
    slug: 'seo-optimization',
    number: '07',
    title: 'SEO Optimization',
    description: 'Search engine optimization and website performance improvements.',
    icon: 'Search',
    isPopular: false,
    sortOrder: 7,
  },
  {
    slug: 'website-maintenance',
    number: '08',
    title: 'Website Maintenance',
    description: 'Website updates, bug fixing, security and technical support.',
    icon: 'Wrench',
    isPopular: false,
    sortOrder: 8,
  },
  {
    slug: 'domain-and-hosting',
    number: '09',
    title: 'Domain & Hosting',
    description: 'Domain setup, hosting configuration and deployment assistance.',
    icon: 'Server',
    isPopular: false,
    sortOrder: 9,
  },
  {
    slug: 'api-and-automation',
    number: '10',
    title: 'API & Automation',
    description: 'API integration, email automation and business workflows.',
    icon: 'Workflow',
    isPopular: false,
    sortOrder: 10,
  },
];

const AVAILABILITY_SEED = {
  weekly: {
    1: { start: '10:00', end: '18:00' },
    2: { start: '10:00', end: '18:00' },
    3: { start: '10:00', end: '18:00' },
    4: { start: '10:00', end: '18:00' },
    5: { start: '10:00', end: '18:00' },
    6: { start: '10:00', end: '18:00' },
  },
  slotMinutes: 30,
  blockedDates: [],
};

const FAQS_SEED = [
  {
    id: 'faq-1',
    question: 'How does the free consultation work?',
    answer:
      'Pick an available 30-minute IST slot on the booking page and share your project goals. You will receive a Google Meet link and calendar invite to discuss scope, timeline, and package recommendations.',
    sortOrder: 1,
  },
  {
    id: 'faq-2',
    question: 'How long does it take to build my website?',
    answer: FAQ_2_ANSWER,
    sortOrder: 2,
  },
  {
    id: 'faq-3',
    question: 'How do payments and invoices work?',
    answer:
      'Payments are processed securely in INR via Razorpay (UPI, cards, net banking). Once payment is captured, a PDF invoice is generated automatically in your customer dashboard.',
    sortOrder: 3,
  },
  {
    id: 'faq-4',
    question: 'Can I track my project progress in real time?',
    answer:
      'Yes. Your dashboard provides a live 5-stage progress tracker (Booking Confirmed, Requirements Approved, Development Started, Testing, Completed), developer notes, downloadable deliverables, and direct project chat.',
    sortOrder: 4,
  },
  {
    id: 'faq-5',
    question: 'Do you help with domain, hosting, and deployment?',
    answer:
      'Yes. We assist with domain DNS configuration, SSL certificates, and production deployment so your site goes live smoothly.',
    sortOrder: 5,
  },
  {
    id: 'faq-6',
    question: 'What happens after my website is delivered?',
    answer:
      'You receive full deliverables and post-launch support. Ongoing updates, bug fixes, and feature additions are also available under our Website Maintenance service.',
    sortOrder: 6,
  },
];

const PORTFOLIO_SEED = [
  {
    id: 'exampro-dsu',
    slug: 'exampro-dsu',
    title: 'ExamPro DSU',
    category: 'Web Apps',
    description:
      'A digital assessment system built for structured exam scheduling, automated grading, and student performance dashboards with real-time cloud synchronization.',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Firebase', 'Cloudinary'],
    imageUrl: '',
    imagePublicId: '',
    liveUrl: 'https://dsu.loganathanm.in',
    githubUrl: 'https://github.com/LOGANATHAN2008',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'learning-platform',
    slug: 'learning-platform',
    title: 'Interactive Learning Platform',
    category: 'Web Apps',
    description:
      'A modern e-learning web portal featuring modular course tracks, structured lessons, learner progress monitoring, and dynamic resource delivery.',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Firebase', 'Cloudinary'],
    imageUrl: '',
    imagePublicId: '',
    liveUrl: 'https://learn.loganathanm.in',
    githubUrl: 'https://github.com/LOGANATHAN2008',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'linguaflow-app',
    slug: 'linguaflow-app',
    title: 'LinguaFlow Vocabulary App',
    category: 'Mobile',
    description:
      'A touch-friendly vocabulary and communication practice app engineered with gamified learning modules, daily streaks, and instant feedback.',
    stack: ['JavaScript', 'Responsive UI', 'Firebase', 'Tailwind CSS'],
    imageUrl: '',
    imagePublicId: '',
    liveUrl: 'https://ling.loganathanm.in',
    githubUrl: 'https://github.com/LOGANATHAN2008',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'loganathan-portfolio',
    slug: 'loganathan-portfolio',
    title: 'Developer Portfolio & Project Hub',
    category: 'Websites',
    description:
      'Flagship personal website showcasing AI experiments, healthcare web utilities, and production deployments with high Lighthouse scores.',
    stack: ['React', 'Tailwind CSS', 'Vercel', 'SEO'],
    imageUrl: '',
    imagePublicId: '',
    liveUrl: 'https://loganathanm.in',
    githubUrl: 'https://github.com/LOGANATHAN2008',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'luxecart-commerce',
    slug: 'luxecart-commerce',
    title: 'LuxeCart Commerce Blueprint',
    category: 'E-commerce',
    description:
      'Conversion-focused storefront architecture featuring product filtering, persistent cart, coupon discounts, and verified INR Razorpay payment capture.',
    stack: ['React 18', 'Express', 'Firestore', 'Razorpay', 'Cloudinary'],
    imageUrl: '',
    imagePublicId: '',
    liveUrl: '',
    githubUrl: 'https://github.com/LOGANATHAN2008',
    isActive: true,
    sortOrder: 5,
  },
];

const COUPONS_SEED = [
  {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    maxUses: 100,
    usedCount: 0,
    expiresAt: null,
    isActive: true,
  },
  {
    code: 'FLAT500',
    type: 'flat',
    value: 50000, // ₹500 in integer paise
    maxUses: 50,
    usedCount: 0,
    expiresAt: null,
    isActive: true,
  },
];

async function runSeed() {
  const batch = db.batch();

  for (const service of SERVICES_SEED) {
    const { slug, ...data } = service;
    batch.set(
      db.doc(`services/${slug}`),
      { ...data, isActive: true },
      { merge: true }
    );
  }

  for (const pkg of PACKAGES_SEED) {
    const { slug, ...data } = pkg;
    batch.set(db.doc(`packages/${slug}`), data, { merge: true });
  }

  batch.set(db.doc('settings/availability'), AVAILABILITY_SEED, { merge: true });
  batch.set(
    db.doc('settings/catalogMeta'),
    { version: CATALOG_VERSION, updatedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );

  for (const faq of FAQS_SEED) {
    const { id, ...data } = faq;
    batch.set(db.doc(`faqs/${id}`), data, { merge: true });
  }

  for (const item of PORTFOLIO_SEED) {
    const { id, ...data } = item;
    batch.set(db.doc(`portfolio/${id}`), data, { merge: true });
  }

  for (const coupon of COUPONS_SEED) {
    const { code, ...data } = coupon;
    batch.set(
      db.doc(`coupons/${code}`),
      { ...data, createdAt: FieldValue.serverTimestamp() },
      { merge: true }
    );
  }

  await batch.commit();
  console.log(
    '[seed] Seeded Firestore: 10 services, 4 packages, settings/availability, 6 FAQs, 5 portfolio items, and 2 coupons (WELCOME10, FLAT500).'
  );
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});

import { SITE } from '../config/site';

export const PORTFOLIO_CATEGORIES = ['All', 'Templates', 'Websites', 'Web Apps', 'E-commerce', 'Mobile'];

export const PORTFOLIO_PROJECTS = [
  {
    id: 'hotel-01',
    slug: 'hotel-01',
    templateId: 'hotel-01',
    isActive: true,
    title: 'Aurelia Grand Hotel & Spa',
    category: 'Templates',
    tagline: 'Luxury Dark Gold Hotel Template (hotel-01)',
    description:
      'Production-quality boutique hotel showcase featuring sticky navbar, heritage storytelling, amenities grid, filterable gallery lightbox, suite pricing packages, and concierge inquiry preview.',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Luxury Dark Gold', 'Responsive'],
    highlights: [
      'Complete 10-section responsive hospitality website template (hotel-01)',
      'Interactive category gallery filters and lightbox viewer',
      'Package buttons automatically pre-fill the reservation inquiry form',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85',
    liveUrl: '/templates/hotel-01/index.html',
    githubUrl: SITE.github,
    accent: 'from-amber-100 via-yellow-50 to-white',
  },
  {
    id: 'exampro-dsu',
    slug: 'exampro-dsu',
    isActive: true,
    title: 'ExamPro DSU',
    category: 'Web Apps',
    tagline: 'Online Examination & Assessment Platform',
    description:
      'A digital assessment system built for structured exam scheduling, automated grading, and student performance dashboards with real-time cloud synchronization.',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Firebase', 'Cloudinary'],
    highlights: [
      'Timed exam rooms with automated evaluation',
      'Student & faculty performance analytics',
      'Cloud media storage and secure submission logs',
    ],
    liveUrl: 'https://dsu.loganathanm.in',
    githubUrl: SITE.github,
    accent: 'from-blue-100 via-blue-50 to-white',
  },
  {
    id: 'learning-platform',
    slug: 'learning-platform',
    isActive: true,
    title: 'Interactive Learning Platform',
    category: 'Web Apps',
    tagline: 'Course Management & Progress Portal',
    description:
      'A modern e-learning web portal featuring modular course tracks, structured lessons, learner progress monitoring, and dynamic resource delivery.',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Firebase', 'Cloudinary'],
    highlights: [
      'Structured course catalog and lesson viewer',
      'Real-time learner progress milestones',
      'Responsive dashboard across desktop and mobile',
    ],
    liveUrl: 'https://learn.loganathanm.in',
    githubUrl: SITE.github,
    accent: 'from-sky-100 via-blue-50 to-white',
  },
  {
    id: 'language-learning-app',
    slug: 'language-learning-app',
    isActive: true,
    title: 'LinguaFlow Vocabulary App',
    category: 'Mobile',
    tagline: 'Gamified Mobile-First Language Tool',
    description:
      'A touch-friendly vocabulary and communication practice app engineered with gamified learning modules, daily streaks, and instant feedback.',
    stack: ['JavaScript', 'Responsive UI', 'Firebase', 'Tailwind CSS'],
    highlights: [
      'Mobile-first gesture & tap-optimized interface',
      'Interactive quiz rounds and vocabulary decks',
      'Cloud-synced learner streaks and scores',
    ],
    liveUrl: 'https://ling.loganathanm.in',
    githubUrl: SITE.github,
    accent: 'from-indigo-100 via-blue-50 to-white',
  },
  {
    id: 'loganathan-portfolio',
    slug: 'loganathan-portfolio',
    isActive: true,
    title: 'Developer Portfolio & Project Hub',
    category: 'Websites',
    tagline: 'Personal Brand & AI Systems Showcase',
    description:
      'Flagship personal website showcasing AI experiments, healthcare web utilities, and production deployments with dark-mode typography and high Lighthouse scores.',
    stack: ['React', 'Tailwind CSS', 'Vercel', 'SEO'],
    highlights: [
      'Fast static delivery with clean responsive grid',
      'Unified hub linking live AI & web subdomains',
      'Accessible keyboard navigation and contact flow',
    ],
    liveUrl: SITE.website,
    githubUrl: SITE.github,
    accent: 'from-blue-100 via-sky-50 to-white',
  },
  {
    id: 'razorpay-commerce-blueprint',
    slug: 'razorpay-commerce-blueprint',
    isActive: true,
    title: 'LuxeCart Commerce Blueprint',
    category: 'E-commerce',
    tagline: 'Full-Stack Storefront with Razorpay Checkout',
    description:
      'A conversion-focused storefront architecture featuring product filtering, persistent cart state, coupon discounts, and verified INR Razorpay payment capture.',
    stack: ['React 18', 'Node.js', 'MySQL 8', 'Razorpay', 'Tailwind CSS'],
    highlights: [
      'Server-verified Razorpay order and webhook flow',
      'Automatic PDF invoice generation in INR',
      'Admin inventory and order fulfillment controls',
    ],
    liveUrl: null,
    githubUrl: SITE.github,
    accent: 'from-sky-100 via-indigo-50 to-white',
  },
  {
    id: 'healthcare-booking-portal',
    slug: 'healthcare-booking-portal',
    isActive: true,
    title: 'CareSync Consultation Portal',
    category: 'Websites',
    tagline: 'Appointment Scheduling & Patient Portal',
    description:
      'A clean healthcare service website and slot-booking experience built for local clinics to eliminate phone back-and-forth with automated calendar invites.',
    stack: ['React', 'Express', 'MySQL', 'Google Calendar API'],
    highlights: [
      'IST slot availability with conflict protection',
      'Automated Google Meet consultation invites',
      'Mobile-ready patient intake workflow',
    ],
    liveUrl: null,
    githubUrl: SITE.github,
    accent: 'from-indigo-100 via-sky-50 to-white',
  },
];

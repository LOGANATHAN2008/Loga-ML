export const PUBLIC_SETTING_DOC_IDS = new Set([
  'site',
  'theme',
  'home',
  'navigation',
  'seo',
  'booking',
  'features',
  'announcement',
  'legal',
  'i18n',
  'projectStages',
  'offers',
  'festivals',
]);

export const PRIVATE_SETTING_DOC_IDS = new Set([
  'payments',
  'invoice',
  'emails',
  'notifications',
  'integrations',
]);

export const OWNER_ONLY_SETTING_DOCS = new Set(['payments', 'integrations']);

export const ALL_SETTING_DOC_IDS = new Set([
  ...PUBLIC_SETTING_DOC_IDS,
  ...PRIVATE_SETTING_DOC_IDS,
]);

export const SETTINGS_DEFAULTS = {
  site: {
    brand: 'Loga ML',
    owner: 'Loganathan M',
    tagline: 'Premium websites for growing businesses',
    logoSubtitle: 'WEB DEVELOPER',
    education: 'BCA (AI), Dayananda Sagar University',
    logoLight: '',
    logoDark: '',
    favicon: '/favicon.svg',
    ogImage: '',
    siteUrl: 'https://book.loganathanm.in',
    contact: {
      email: 'support@loganathanm.in',
      phone: '+91 70101 23479',
      whatsapp: '917010123479',
      address: 'Bengaluru, Karnataka, India',
      mapUrl: '',
    },
    socials: {
      website: 'https://loganathanm.in',
      instagram: 'https://www.instagram.com/loganathanm.in',
      linkedin: 'https://www.linkedin.com/in/loganathanm-in',
      github: 'https://github.com/LOGANATHAN2008',
      youtube: '',
      x: '',
    },
    businessHours: 'Mon–Sat, 10:00 AM – 6:00 PM IST',
    timezone: 'Asia/Kolkata',
  },

  theme: {
    preset: 'white-blue',
    colors: {
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      surface2: '#EFF6FF',
      primary: '#2563EB',
      primaryLight: '#3B82F6',
      primaryDark: '#1D4ED8',
      text: '#0F172A',
      muted: '#475569',
      success: '#16A34A',
      danger: '#DC2626',
      border: '#BFDBFE',
    },
    gradients: {
      button: 'linear-gradient(135deg, #3B82F6, #2563EB 55%, #1D4ED8)',
      accent: 'linear-gradient(90deg, #2563EB, #1D9BF0, #1D4ED8)',
    },
    fonts: {
      heading: 'Sora',
      body: 'Inter',
      tamil: 'Noto Sans Tamil',
    },
    radius: {
      card: '18px',
      button: '12px',
      input: '12px',
    },
    shadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    glowStrength: 'normal',
    darkModeDefault: false,
    allowThemeToggle: false,
    animations: {
      enabled: true,
      speed: 'normal',
    },
  },

  home: {
    sections: [
      {
        id: 'hero',
        type: 'hero',
        enabled: true,
        order: 1,
        data: {
          badge: 'Loga ML by Loganathan M',
          headline: 'Premium Websites Engineered for',
          highlightedWord: 'Growing Businesses',
          subtitle:
            'From high-converting business websites and consultation booking portals to full Razorpay e-commerce stores — crafted with transparent pricing, live 5-stage tracking, and dedicated support.',
          primaryLabel: 'Book Free Consultation',
          primaryLink: '/book',
          secondaryLabel: 'View Packages',
          secondaryLink: '/packages',
          backgroundType: 'gradient',
          backgroundUrl: '',
          stats: [
            { label: 'Projects Delivered', value: '10+' },
            { label: 'Verified Certifications', value: '7' },
            { label: 'Packages From', value: '₹599' },
            { label: 'Live Tracking', value: '5 Stages' },
          ],
        },
      },
      {
        id: 'services',
        type: 'services',
        enabled: true,
        order: 2,
        data: {
          eyebrow: 'Services',
          title: 'Everything You Need to Launch & Scale',
          subtitle:
            'Tailored design, development, SEO, and automation solutions built to convert visitors into paying customers.',
          count: 6,
          columns: 3,
          showViewAll: true,
        },
      },
      {
        id: 'whyChooseUs',
        type: 'whyChooseUs',
        enabled: true,
        order: 3,
        data: {
          eyebrow: 'Why Loga ML',
          title: 'Built With Precision & Accountability',
          subtitle:
            'Every engagement combines senior engineering standards with clear milestones and honest communication.',
        },
      },
      {
        id: 'packages',
        type: 'packages',
        enabled: true,
        order: 4,
        data: {
          eyebrow: 'Pricing',
          title: 'Transparent Website Packages',
          subtitle:
            'Fixed INR pricing with clear delivery timelines. Pick a tier or book a free consultation for custom requirements.',
          highlightSlug: 'standard',
        },
      },
      {
        id: 'process',
        type: 'process',
        enabled: true,
        order: 5,
        data: {
          eyebrow: 'Process',
          title: 'Five Transparent Stages From Idea to Launch',
          subtitle:
            'Our workflow mirrors your live project tracker so you always know what is happening next.',
        },
      },
      {
        id: 'portfolio',
        type: 'portfolio',
        enabled: true,
        order: 6,
        data: {
          eyebrow: 'Portfolio',
          title: 'Selected Web Apps & Live Platforms',
          subtitle:
            'Real production builds delivered across assessment portals, learning platforms, and modern business sites.',
          count: 3,
        },
      },
      {
        id: 'testimonials',
        type: 'testimonials',
        enabled: true,
        order: 7,
        data: {
          eyebrow: 'Testimonials',
          title: 'Trusted by Clients & Founders',
          subtitle:
            'Verified project reviews submitted directly inside our client dashboard after delivery.',
          autoplay: true,
        },
      },
      {
        id: 'faq',
        type: 'faq',
        enabled: true,
        order: 8,
        data: {
          eyebrow: 'FAQ',
          title: 'Common Questions Answered',
          subtitle:
            'Quick answers about consultation calls, delivery timelines, and Razorpay billing.',
          count: 4,
        },
      },
      {
        id: 'cta',
        type: 'cta',
        enabled: true,
        order: 9,
        data: {
          headline: 'Ready to Launch Your Website?',
          text: 'Schedule a free 30-minute Google Meet consultation to discuss your vision, or choose a package and start tracking your build today.',
          buttonLabel: 'Book Free Consultation',
          buttonLink: '/book',
          secondaryLabel: 'Send a Message',
          secondaryLink: '/contact',
        },
      },
    ],
  },

  navigation: {
    navbar: {
      links: [
        { label: 'Home', to: '/', end: true, external: false, newTab: false },
        {
          label: 'Services',
          to: '/services',
          matchPrefixes: ['/services', '/book'],
          external: false,
          newTab: false,
          children: [
            {
              label: 'All 10 Web Services',
              desc: 'Development, UI/UX, SEO & Automation',
              to: '/services',
            },
            {
              label: 'Additional Services',
              desc: 'Extra pages ₹199, Domain & Hosting ₹299',
              to: '/packages#additional-services',
            },
            { label: 'Book Free Call', desc: '30-min Google Meet strategy call', to: '/book' },
          ],
        },
        {
          label: 'Packages',
          to: '/packages',
          matchPrefixes: ['/packages', '/checkout'],
          external: false,
          newTab: false,
          children: [
            {
              label: 'Compare All Packages',
              desc: 'Side-by-side features & Sample PDF',
              to: '/packages',
            },
            { label: 'Basic – Starter Website', desc: '₹599 one-time • 5 days', to: '/packages/basic' },
            {
              label: 'Standard – Business Website',
              desc: '₹1,999 one-time • Most Popular',
              to: '/packages/standard',
            },
            {
              label: 'Premium – Advanced Website',
              desc: '₹3,999 one-time • Admin & DB',
              to: '/packages/premium',
            },
            {
              label: 'E-commerce – Online Store',
              desc: '₹5,999 one-time • Razorpay Store',
              to: '/packages/e-commerce',
            },
          ],
        },
        {
          label: 'Portfolio',
          to: '/portfolio',
          matchPrefixes: ['/portfolio', '/templates', '/testimonials'],
          external: false,
          newTab: false,
          children: [
            { label: 'Website Templates', desc: 'Interactive live demo sites (Hotel & more)', to: '/templates' },
            { label: 'Live Case Studies', desc: 'ExamPro DSU, LinguaFlow & more', to: '/portfolio' },
            {
              label: 'Client Testimonials',
              desc: 'Verified reviews from clients',
              to: '/testimonials',
            },
          ],
        },
        {
          label: 'About',
          to: '/about',
          matchPrefixes: ['/about', '/faq'],
          external: false,
          newTab: false,
          children: [
            { label: 'About Loganathan M', desc: 'Skills, story & credentials', to: '/about' },
            { label: 'FAQs', desc: 'Common project & billing answers', to: '/faq' },
          ],
        },
        { label: 'Contact', to: '/contact', external: false, newTab: false },
      ],
      ctaLabel: 'Book Free Call',
      ctaLink: '/book',
      sticky: true,
    },
    footer: {
      columns: [
        {
          title: 'Explore',
          links: [
            { label: 'Services', to: '/services' },
            { label: 'Packages', to: '/packages' },
            { label: 'Website Templates', to: '/templates' },
            { label: 'Portfolio', to: '/portfolio' },
            { label: 'Testimonials', to: '/testimonials' },
            { label: 'About', to: '/about' },
          ],
        },
        {
          title: 'Client Portal',
          links: [
            { label: 'Book Free Consultation', to: '/book' },
            { label: 'FAQs', to: '/faq' },
            { label: 'Contact Us', to: '/contact' },
            { label: 'Client Login', to: '/login' },
            { label: 'Create Account', to: '/register' },
          ],
        },
      ],
      bottomText: '© {year} {brand} by {owner}. All rights reserved.',
      showSocials: true,
      showLegalColumn: true,
    },
    floatingWhatsapp: {
      enabled: true,
      message: 'Hi Loganathan M, I visited Loga ML and would like to discuss a website project.',
      position: 'bottom-right',
    },
  },

  seo: {
    defaultTitle: 'Loga ML — Premium Websites by Loganathan M',
    titleTemplate: '{title} | Loga ML',
    defaultDescription:
      'Custom responsive websites, free consultations, transparent INR pricing, and live project tracking by Loga ML.',
    keywords: ['web development', 'website design', 'react developer india', 'loga ml'],
    ogImage: '',
    robotsIndex: true,
    googleVerification: '',
    analyticsId: '',
    perPage: {},
  },

  booking: {
    enabled: true,
    weekly: {
      1: { open: true, start: '10:00', end: '18:00' },
      2: { open: true, start: '10:00', end: '18:00' },
      3: { open: true, start: '10:00', end: '18:00' },
      4: { open: true, start: '10:00', end: '18:00' },
      5: { open: true, start: '10:00', end: '18:00' },
      6: { open: true, start: '10:00', end: '18:00' },
      0: { open: false, start: '10:00', end: '14:00' },
    },
    slotMinutes: 30,
    bufferMinutes: 0,
    minNoticeHours: 2,
    maxDaysAhead: 30,
    blockedDates: [],
    websiteTypes: [
      'Website Development',
      'UI/UX Design',
      'E-commerce Development',
      'Booking Website',
      'Web Application',
      'Responsive Design',
      'SEO Optimization',
      'Website Maintenance',
      'Domain & Hosting',
      'API & Automation',
    ],
    featureOptions: [
      'Contact Form',
      'WhatsApp Integration',
      'Admin Dashboard',
      'Razorpay Payments',
      'Booking System',
      'SEO Setup',
      'Custom Animations',
      'User Login',
    ],
    budgetRanges: ['₹599 – ₹1,999', '₹1,999 – ₹3,999', '₹3,999 – ₹5,999', '₹6,000+ (Custom)'],
    formFields: {
      company: { label: 'Business / Brand Name', required: false, visible: true },
      websiteOrInstagram: { label: 'Existing Website / Instagram', required: false, visible: true },
      referenceUrl: { label: 'Reference Website Link', required: false, visible: true },
    },
    successMessage: 'Your consultation slot is confirmed! Check your email or dashboard for the Google Meet link.',
  },

  features: {
    liveChat: true,
    whatsappButton: true,
    darkMode: false,
    multiLanguage: false,
    languages: ['en', 'ta'],
    coupons: true,
    referrals: true,
    reviews: true,
    testimonials: true,
    searchServices: true,
    cookieBanner: true,
    announcementBar: true,
    maintenanceMode: {
      enabled: false,
      title: 'We Are Upgrading Our Website',
      message: 'We are performing scheduled maintenance and will be back online shortly.',
      eta: '',
      startsAt: '',
      endsAt: '',
      allowAdmins: true,
      showContact: true,
    },
  },

  announcement: {
    enabled: true,
    emoji: '✨',
    text: 'Website Packages starting from ₹599 • Apply WELCOME10 for 10% off!',
    buttonText: 'Explore →',
    link: '/packages',
    bgColor: '#1D4ED8',
    textColor: '#FFFFFF',
    fontSize: '12px',
    speedSeconds: 38,
    direction: 'left',
    separator: '✦',
    items: [
      {
        id: 'primary-promo',
        emoji: '✨',
        text: 'Website Packages starting from ₹599 • Apply WELCOME10 for 10% off!',
        cta: 'Explore →',
        to: '/packages',
      },
      {
        id: 'whatsapp',
        emoji: '📲',
        text: 'Chat directly on WhatsApp',
        cta: 'Chat now →',
        to: '{{whatsapp}}',
      },
      {
        id: 'linkedin',
        emoji: '💼',
        text: 'Follow {{owner}} on LinkedIn',
        cta: 'Follow →',
        to: '{{linkedin}}',
      },
      {
        id: 'consult',
        emoji: '📅',
        text: 'Book a FREE 30-min Google Meet Consultation',
        cta: 'Book now →',
        to: '/book',
      },
      {
        id: 'chatbot',
        emoji: '⚡',
        text: '24/7 Support & Live 5-Stage Project Tracking included',
        cta: 'Explore Services →',
        to: '/services',
      },
    ],
    startsAt: '',
    endsAt: '',
    dismissible: false,
  },

  offers: {
    festivalOffer: {
      enabled: false,
      title: 'Limited-Time Offer',
      badgeText: 'SAVE BIG',
      discountPercent: 0,
      autoApply: false,
      couponCode: '',
      startsAt: '',
      endsAt: '',
      appliesToSlugs: [],
    },
    earlyBird: {
      enabled: false,
      title: 'Early-Bird Launch Bonus',
      discountPercent: 10,
      maxSlotsLeft: 5,
      endsAt: '',
    },
    bulkDiscount: {
      enabled: false,
      minSites: 2,
      discountPercent: 15,
      label: 'Order 2+ websites & unlock 15% bulk discount',
    },
    comparisonRows: [
      { feature: 'Best For', values: { basic: 'Starter Website', standard: 'Business Website', premium: 'Advanced Website', 'e-commerce': 'Online Store' } },
      { feature: 'Included Pages', values: { basic: 'Up to 3 pages', standard: 'Up to 5 pages', premium: 'Up to 8 pages', 'e-commerce': 'Storefront + Admin' } },
      { feature: 'Delivery Timeline', values: { basic: '5 days', standard: '7 days', premium: '12 days', 'e-commerce': '18 days' } },
      { feature: 'UI Design Level', values: { basic: 'Basic UI design', standard: 'Premium UI design', premium: 'Custom + Animations', 'e-commerce': 'Custom Storefront' } },
      { feature: 'Responsive Design (Mobile + Desktop)', values: { basic: true, standard: true, premium: true, 'e-commerce': true } },
      { feature: 'Contact Form & WhatsApp', values: { basic: true, standard: true, premium: true, 'e-commerce': true } },
      { feature: 'SEO Setup', values: { basic: false, standard: 'Basic SEO', premium: 'SEO Optimization', 'e-commerce': true } },
      { feature: 'Admin Dashboard & Database', values: { basic: false, standard: false, premium: true, 'e-commerce': true } },
      { feature: 'Cart, Orders & Razorpay Payments', values: { basic: false, standard: false, premium: false, 'e-commerce': true } },
    ],
  },

  festivals: {
    autoSchedule: true,
    activeFestivalId: '',
    previewFestivalId: '',
    showWelcomePopup: true,
    enableAnimations: true,
    animationSpeed: 'normal',
    customFestivals: [],
    schedules: {},
  },

  legal: {
    version: '1.0',
    lastUpdated: '2026-12-08',
    revisionsPerPackage: {
      basic: 2,
      standard: 3,
      premium: 5,
      'e-commerce': 5,
    },
    supportDaysPerPackage: {
      basic: 7,
      standard: 14,
      premium: 30,
      'e-commerce': 30,
    },
    refundRules: [
      { stage: 'Before requirements approved', eligibility: '100% (minus gateway fee, if any)' },
      { stage: 'After approval, before development', eligibility: '80%' },
      { stage: 'During active development', eligibility: '50%' },
      { stage: 'During testing or after delivery', eligibility: 'No refund' },
    ],
    pages: {},
  },

  i18n: {
    overrides: {
      en: {},
      ta: {},
    },
  },

  projectStages: {
    stages: [
      { key: 'booking_confirmed', label: 'Booking Confirmed', progress: 0, color: '#2563EB', icon: 'Calendar' },
      { key: 'requirements_approved', label: 'Requirements Approved', progress: 25, color: '#0EA5E9', icon: 'CheckCircle2' },
      { key: 'development_started', label: 'Development Started', progress: 50, color: '#4F46E5', icon: 'Code' },
      { key: 'testing', label: 'Testing', progress: 80, color: '#D97706', icon: 'ShieldCheck' },
      { key: 'completed', label: 'Completed', progress: 100, color: '#16A34A', icon: 'Sparkles' },
    ],
  },

  // Private admin-only settings defaults
  payments: {
    mode: 'test',
    currency: 'INR',
    gstEnabled: false,
    gstNumber: '',
    gstPercent: 18,
    priceIncludesTax: true,
    minOrderPaise: 100,
  },

  invoice: {
    prefix: 'LOGAML-',
    nextNumber: 1,
    accentPrimary: '#2563EB',
    accentDark: '#0B2869',
    showLogo: true,
    footerNote: 'Verified Razorpay tax/payment receipt generated by Loga ML.',
    notes: [
      'Project starts once requirements are approved.',
      'Includes post-delivery support per selected package.',
      'Track progress anytime from your dashboard.',
    ],
    terms: ['Digital service order — governed by Refund & Terms policy at book.loganathanm.in.'],
    signatureName: 'Loganathan M',
    signatureTitle: 'Founder, Loga ML',
    signatureImage: '',
    showWatermarkOnSample: true,
  },

  emails: {
    senderName: 'Loga ML',
    replyTo: 'support@loganathanm.in',
    adminRecipients: ['support@loganathanm.in'],
    templates: {
      bookingConfirmed: {
        enabled: true,
        subject: 'Booking Confirmed ({{bookingId}}) — Loga ML',
        heading: 'Your Consultation Is Confirmed!',
        body: 'Hi {{customerName}}, your slot for {{slotIst}} is confirmed. Google Meet link: {{meetLink}}',
        buttonText: 'View My Consultations',
      },
      bookingAdmin: {
        enabled: true,
        subject: 'New Consultation Booking ({{bookingId}}) — {{customerName}}',
        heading: 'New Client Booking',
        body: '{{customerName}} booked a consultation for {{slotIst}} ({{websiteType}}).',
        buttonText: 'Open Admin Console',
      },
      bookingCancelled: {
        enabled: true,
        subject: 'Booking Cancelled ({{bookingId}}) — Loga ML',
        heading: 'Consultation Cancelled',
        body: 'Hi {{customerName}}, booking {{bookingId}} was cancelled. Reason: {{reason}}',
        buttonText: 'Book New Time Slot',
      },
      orderConfirmed: {
        enabled: true,
        subject: 'Order & Payment Confirmed ({{orderCode}}) — Loga ML',
        heading: 'Order Confirmed',
        body: 'Thank you {{customerName}}! Your payment of {{amount}} for {{packageName}} is confirmed.',
        buttonText: 'Open Client Dashboard',
      },
      paymentReceived: {
        enabled: true,
        subject: 'Payment Receipt ({{orderCode}}) — Loga ML',
        heading: 'Payment Received',
        body: 'We received {{amount}} via Razorpay (Payment ID: {{paymentId}}).',
        buttonText: 'Download Invoice PDF',
      },
      projectStageChanged: {
        enabled: true,
        subject: 'Project Update: {{projectStage}} — Loga ML',
        heading: 'Project Milestone Updated',
        body: 'Hi {{customerName}}, your project has moved to {{projectStage}}.',
        buttonText: 'Track Project',
      },
      projectCompleted: {
        enabled: true,
        subject: 'Project Completed — Loga ML',
        heading: 'Your Project Is Ready!',
        body: 'Hi {{customerName}}, all milestones are complete. View deliverables in your dashboard.',
        buttonText: 'Open Deliverables',
      },
      refundProcessed: {
        enabled: true,
        subject: 'Refund Processed ({{orderCode}}) — Loga ML',
        heading: 'Refund Initiated',
        body: 'Your refund for order {{orderCode}} has been processed via Razorpay.',
        buttonText: 'View Orders',
      },
      welcome: {
        enabled: true,
        subject: 'Welcome to Loga ML!',
        heading: 'Welcome aboard, {{customerName}}',
        body: 'Thanks for creating your Loga ML client account.',
        buttonText: 'Explore Services',
      },
    },
  },

  notifications: {
    enabled: true,
    soundAlert: true,
    browserPush: true,
    emailEnabled: true,
    events: {
      newOrder: { inApp: true, email: true, whatsapp: false },
      paymentReceived: { inApp: true, email: true, whatsapp: false },
      paymentFailed: { inApp: true, email: true, whatsapp: false },
      newBooking: { inApp: true, email: true, whatsapp: false },
      newContact: { inApp: true, email: true, whatsapp: false },
      deadlineReminder: { inApp: true, email: true, whatsapp: false },
      pendingPaymentReminder: { inApp: true, email: true, whatsapp: false },
      customerReply: { inApp: true, email: false, whatsapp: false },
      dailySummary: { inApp: true, email: true, whatsapp: false },
      lowSalesAlert: { inApp: true, email: true, whatsapp: false },
      refundRequest: { inApp: true, email: true, whatsapp: false },
      newReview: { inApp: true, email: false, whatsapp: false },
      projectOverdue: { inApp: true, email: false, whatsapp: false },
    },
  },

  integrations: {
    emailjs: { serviceId: '', templateBooking: '', templateOrder: '' },
    cloudinary: { cloudName: '', folderRoot: 'logaml' },
    googleCalendarId: 'primary',
    whatsappEnabled: true,
    deployHookConfigured: false,
  },
};

export function deepMergeDefaults(defaults, override) {
  if (Array.isArray(defaults)) {
    return Array.isArray(override) ? override : defaults;
  }
  if (defaults && typeof defaults === 'object') {
    const out = { ...defaults };
    if (override && typeof override === 'object' && !Array.isArray(override)) {
      for (const [k, v] of Object.entries(override)) {
        if (v === undefined) continue;
        out[k] = k in defaults ? deepMergeDefaults(defaults[k], v) : v;
      }
    }
    return out;
  }
  return override !== undefined ? override : defaults;
}

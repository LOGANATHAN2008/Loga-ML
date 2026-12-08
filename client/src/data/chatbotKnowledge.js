import { getWhatsAppUrl, SITE } from '../config/site';
import { getSampleInvoicePdfUrl } from '../services/api';

export const QUICK_REPLIES = [
  'Packages & Pricing',
  'Add-ons',
  'Book Free Call',
  '10 Services',
  'Coupons',
  'Portfolio',
  'Payments',
  'WhatsApp',
];

const KNOWLEDGE_RULES = [
  {
    id: 'greeting',
    patterns: [
      /\b(hi|hello|hey|hii|hai|hlw|vanakkam|namaste|good morning|good afternoon|good evening)\b/i,
    ],
    reply: `Vanakkam! 👋 Welcome to **${SITE.brand}** by **${SITE.owner}**.\n\nI'm your 24/7 assistant. Ask me anything about website packages, pricing, booking a free Google Meet call, delivery timelines, or project tracking!`,
    actions: [
      { label: 'View Packages', to: '/packages' },
      { label: 'Book Free Call', to: '/book' },
    ],
  },
  {
    id: 'coupon',
    patterns: [/\b(coupon|coupons|discount|offer|offers|promo|code|welcome10|flat500)\b/i],
    reply:
      'We currently have two active promo codes you can apply at checkout:\n\n• **WELCOME10** — 10% off your package\n• **FLAT500** — ₹500 instant flat discount\n\nPick any package and enter the code on the checkout page!',
    actions: [{ label: 'Choose a Package', to: '/packages' }],
  },
  {
    id: 'basic_pkg',
    patterns: [/\bbasic\b/i, /\bstarter\b/i, /\b599\b/],
    reply:
      '**Basic – Starter Website — ₹599** one-time (5 days delivery)\n*Budget Starter Package*\n\nIncludes:\n• Portfolio website (up to 3 pages)\n• Mobile responsive design\n• Contact form & WhatsApp integration\n• Basic UI design\n• 5 days delivery\n\n*Starting price • Domain and hosting extra*',
    actions: [
      { label: 'View Basic Details', to: '/packages/basic' },
      { label: 'Buy Basic', to: '/checkout/basic' },
    ],
  },
  {
    id: 'standard_pkg',
    patterns: [/\bstandard\b/i, /\bpopular\b/i, /\b1999\b/, /\b1,999\b/],
    reply:
      '**Standard – Business Website — ₹1,999** ⭐ *Most Popular* (7 days delivery)\n\nIncludes:\n• Business website (up to 5 pages)\n• Premium UI design\n• Contact form & WhatsApp\n• Basic SEO\n• 7 days delivery',
    actions: [
      { label: 'View Standard Details', to: '/packages/standard' },
      { label: 'Buy Standard', to: '/checkout/standard' },
    ],
  },
  {
    id: 'premium_pkg',
    patterns: [/\bpremium\b/i, /\b3999\b/, /\b3,999\b/, /\badvanced\b/i, /\badmin dashboard\b/i],
    reply:
      '**Premium – Advanced Website — ₹3,999** (12 days delivery)\n\nIncludes:\n• Custom website (up to 8 pages)\n• Admin dashboard & database integration\n• Premium animations & SEO optimization\n• 12 days delivery',
    actions: [
      { label: 'View Premium Details', to: '/packages/premium' },
      { label: 'Buy Premium', to: '/checkout/premium' },
    ],
  },
  {
    id: 'ecommerce_pkg',
    patterns: [/\b(e-?commerce|store|shop|cart|online store|5999|5,999)\b/i],
    reply:
      '**E-commerce – Online Store — ₹5,999** (18 days delivery)\n\nIncludes:\n• Complete online store & product management\n• Shopping cart & Razorpay payment integration\n• Order management & admin dashboard\n• 18 days delivery',
    actions: [
      { label: 'View E-commerce Details', to: '/packages/e-commerce' },
      { label: 'Buy E-commerce', to: '/checkout/e-commerce' },
    ],
  },
  {
    id: 'additional_services',
    patterns: [
      /\b(additional|add-?on|addons|extra page|domain|hosting|logo|revision|maintenance|199|299|499)\b/i,
    ],
    reply:
      '**Additional Services Pricing:**\n\n• **Extra page:** ₹199\n• **Domain setup:** ₹299\n• **Hosting setup:** ₹299\n• **Logo design:** ₹299\n• **Extra revision:** ₹199\n• **Maintenance:** ₹499/month\n\nYou can add any of these directly during checkout or request them anytime!',
    actions: [{ label: 'View Packages & Add-ons', to: '/packages#additional-services' }],
  },
  {
    id: 'pricing',
    patterns: [
      /\b(price|pricing|package|packages|cost|rate|rates|plan|plans|budget|evlo|amount|charge|fees)\b/i,
    ],
    reply:
      'Here are our fixed INR website packages:\n\n• **Basic – Starter Website:** ₹599 (Up to 3 pages, 5 days)\n• **Standard – Business Website (Popular):** ₹1,999 (Up to 5 pages, 7 days)\n• **Premium – Advanced Website:** ₹3,999 (Up to 8 pages + DB + Admin, 12 days)\n• **E-commerce – Online Store:** ₹5,999 (Cart + Razorpay + Admin, 18 days)\n\nPlus add-ons from **₹199** & promo codes **WELCOME10** / **FLAT500**!',
    actions: [
      { label: 'Compare All Packages', to: '/packages' },
      { label: 'Book Free Call', to: '/book' },
    ],
  },
  {
    id: 'booking',
    patterns: [
      /\b(book|booking|meeting|call|consult|consultation|slot|slots|meet|google meet|appointment|schedule|eppadi|time|ist)\b/i,
    ],
    reply:
      'You can book a **free 30-minute Google Meet consultation** in 3 easy steps:\n\n1. Enter your contact details\n2. Tell us your project type & features\n3. Pick any open IST slot (Mon–Sat, 10:00 AM – 6:00 PM IST)\n\nYou get a confirmation code + Meet link right away, and can cancel/reschedule up to 2 hours before the call.',
    actions: [{ label: 'Book Free Consultation', to: '/book' }],
  },
  {
    id: 'services',
    patterns: [
      /\b(service|services|build|design|ui|ux|figma|seo|hosting|domain|maintenance|api|automation|app|webapp|website)\b/i,
    ],
    reply:
      'We offer **10 specialized services**:\n01. Website Development\n02. UI/UX Design\n03. E-commerce Development\n04. Booking Website\n05. Web Application\n06. Responsive Design\n07. SEO Optimization\n08. Website Maintenance\n09. Domain & Hosting\n10. API & Automation',
    actions: [{ label: 'Browse & Search Services', to: '/services' }],
  },
  {
    id: 'timeline',
    patterns: [/\b(delivery|days|long|timeline|deadline|duration|fast|when|finish|complete)\b/i],
    reply:
      'Delivery starts once requirements are approved:\n\n• **Basic:** 5 days\n• **Standard:** 7 days\n• **Premium:** 12 days\n• **E-commerce:** 18 days\n\nYou can watch every milestone live inside your dashboard!',
    actions: [{ label: 'View Packages', to: '/packages' }],
  },
  {
    id: 'tracking',
    patterns: [/\b(track|tracking|progress|stage|stages|dashboard|status|deliverable|files|login)\b/i],
    reply:
      'Every project includes **real-time 5-stage tracking** in your dashboard:\n\n1. Booking Confirmed\n2. Requirements Approved\n3. Development Started\n4. Testing\n5. Completed\n\nYou also get live progress %, developer notes, private file downloads, and direct chat.',
    actions: [{ label: 'Sign In / Dashboard', to: '/login' }],
  },
  {
    id: 'payment',
    patterns: [/\b(pay|payment|payments|razorpay|upi|card|invoice|pdf|bill|refund|gst)\b|\bsample\s*(invoice|pdf|bill)\b/i],
    reply:
      'Payments are handled safely in INR via **Razorpay** (UPI, Debit/Credit Cards, Net Banking). Every paid order automatically generates a downloadable **PDF Invoice**.\n\nYou can also preview or download a **Sample Invoice (PDF)** right below!',
    actions: [
      {
        label: 'Sample Invoice (PDF)',
        external: getSampleInvoicePdfUrl({ packageSlug: 'standard' }),
        kind: 'pdf',
      },
      { label: 'View Packages', to: '/packages' },
    ],
  },
  {
    id: 'portfolio',
    patterns: [/\b(portfolio|project|projects|work|works|demo|sample|loganathan|about|who|bengaluru|bangalore|dsu)\b/i],
    reply:
      `**${SITE.brand}** is led by **${SITE.owner}** (${SITE.education}, ${SITE.location}) with **${SITE.stats.projects}** live projects and **${SITE.stats.certifications}** certifications.\n\nFeatured builds include **ExamPro DSU**, **Interactive Learning Platform**, **LinguaFlow**, and custom commerce/booking portals.`,
    actions: [
      { label: 'Explore Portfolio', to: '/portfolio' },
      { label: 'About Loganathan M', to: '/about' },
    ],
  },
  {
    id: 'contact_whatsapp',
    patterns: [/\b(whatsapp|phone|number|email|mail|contact|human|owner|agent|talk|support|help|chat)\b/i],
    reply: `You can reach **${SITE.owner}** directly anytime:\n\n• **Email:** ${SITE.email}\n• **WhatsApp:** Instant direct chat\n• **Location:** ${SITE.location}\n\nTap below to message directly on WhatsApp or open the Contact page.`,
    actions: [
      { label: 'Chat on WhatsApp', external: getWhatsAppUrl() },
      { label: 'Contact Form', to: '/contact' },
    ],
  },
];

export function getChatbotReply(userText) {
  const input = (userText || '').trim();
  if (!input) {
    return {
      text: 'Please type a question or pick one of the quick options below!',
      actions: [],
    };
  }

  for (const rule of KNOWLEDGE_RULES) {
    if (rule.patterns.some((regex) => regex.test(input))) {
      return {
        text: rule.reply,
        actions: rule.actions || [],
      };
    }
  }

  return {
    text: `Thanks for asking about "${input}"! I can help 24/7 with **packages, pricing, coupons, booking a free call, services, and live tracking**.\n\nFor custom requests, you can send this exact question directly to **${SITE.owner}** on WhatsApp or book a free Google Meet call:`,
    actions: [
      {
        label: 'Send to WhatsApp',
        external: getWhatsAppUrl(`Hi ${SITE.owner}, I have a question from ${SITE.brand}: ${input}`),
      },
      { label: 'Book Free Call', to: '/book' },
    ],
  };
}

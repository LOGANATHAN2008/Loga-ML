export const CATALOG_VERSION = 2;

export const PACKAGES_SEED = [
  {
    slug: 'basic',
    name: 'Basic',
    subtitle: 'Starter Website',
    badge: 'Budget Starter Package',
    invoiceDesc: 'Portfolio website (up to 3 pages), contact form & WhatsApp',
    pricePaise: 59900, // ₹599
    deliveryDays: 5,
    footnote: 'Starting price • Domain and hosting extra',
    features: [
      'Portfolio website',
      'Up to 3 pages',
      'Mobile responsive design',
      'Contact form',
      'WhatsApp integration',
      'Basic UI design',
      '5 days delivery',
    ],
    isFeatured: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: 'standard',
    name: 'Standard',
    subtitle: 'Business Website',
    badge: 'Most Popular',
    invoiceDesc: 'Responsive business website, contact form, basic SEO',
    pricePaise: 199900, // ₹1,999
    deliveryDays: 7,
    footnote: '',
    features: [
      'Business website',
      'Up to 5 pages',
      'Premium UI design',
      'Contact form & WhatsApp',
      'Basic SEO',
      '7 days delivery',
    ],
    isFeatured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: 'premium',
    name: 'Premium',
    subtitle: 'Advanced Website',
    badge: '',
    invoiceDesc: 'Custom website, admin dashboard, database & animations',
    pricePaise: 399900, // ₹3,999
    deliveryDays: 12,
    footnote: '',
    features: [
      'Custom website',
      'Up to 8 pages',
      'Admin dashboard',
      'Database integration',
      'Premium animations',
      'SEO optimization',
      '12 days delivery',
    ],
    isFeatured: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: 'e-commerce',
    name: 'E-commerce',
    subtitle: 'Online Store',
    badge: '',
    invoiceDesc: 'Online store, cart, Razorpay payments & order dashboard',
    pricePaise: 599900, // ₹5,999
    deliveryDays: 18,
    footnote: '',
    features: [
      'Complete online store',
      'Product management',
      'Shopping cart',
      'Razorpay payment integration',
      'Order management',
      'Admin dashboard',
      '18 days delivery',
    ],
    isFeatured: false,
    isActive: true,
    sortOrder: 4,
  },
];

export const FAQ_2_ANSWER =
  'Delivery timelines depend on the package: Basic takes 5 days, Standard takes 7 days, Premium takes 12 days, and E-commerce takes 18 days once requirements are approved.';

export const ADDITIONAL_SERVICES_CATALOG = {
  'extra-page': {
    id: 'extra-page',
    name: 'Extra page',
    invoiceDesc: 'Additional responsive custom page layout',
    pricePaise: 19900,
    priceLabel: '₹199',
    billing: 'one-time',
  },
  'domain-setup': {
    id: 'domain-setup',
    name: 'Domain setup',
    invoiceDesc: 'Domain connection, DNS & SSL configuration',
    pricePaise: 29900,
    priceLabel: '₹299',
    billing: 'one-time',
  },
  'hosting-setup': {
    id: 'hosting-setup',
    name: 'Hosting setup',
    invoiceDesc: 'Cloud deployment & live production hosting setup',
    pricePaise: 29900,
    priceLabel: '₹299',
    billing: 'one-time',
  },
  'logo-design': {
    id: 'logo-design',
    name: 'Logo design',
    invoiceDesc: 'Custom logo in PNG / SVG formats',
    pricePaise: 29900,
    priceLabel: '₹299',
    billing: 'one-time',
  },
  'extra-revision': {
    id: 'extra-revision',
    name: 'Extra revision',
    invoiceDesc: 'Additional layout & styling refinement round',
    pricePaise: 19900,
    priceLabel: '₹199',
    billing: 'one-time',
  },
  maintenance: {
    id: 'maintenance',
    name: 'Maintenance',
    invoiceDesc: 'Monthly updates, monitoring & backups',
    pricePaise: 49900,
    priceLabel: '₹499/month',
    billing: 'monthly',
  },
};

export function resolveAddonItems(addonIds = []) {
  const uniqueIds = [...new Set((Array.isArray(addonIds) ? addonIds : []).filter(Boolean))];
  const items = uniqueIds
    .map((id) => ADDITIONAL_SERVICES_CATALOG[id])
    .filter(Boolean);
  const addonsTotalPaise = items.reduce((sum, item) => sum + item.pricePaise, 0);
  return { items, addonsTotalPaise };
}

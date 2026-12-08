import { SITE } from '../../config/site';

const { revisions, supportDays } = SITE.legal;

const termsOfService = {
  title: 'Terms of Service',
  slug: 'terms-of-service',
  summary: `Rules and terms governing website design, consultation booking, payments, ownership, and platform usage with ${SITE.brand}.`,
  lastUpdated: SITE.legal.lastUpdated,
  lastUpdatedLabel: SITE.legal.lastUpdatedLabel,
  effectiveDate: SITE.legal.effectiveDate,
  version: SITE.legal.termsVersion,
  quickSummary: [
    'Book a free 30-minute consultation, select a fixed INR package, and pay securely via Razorpay when online checkout is active.',
    'Delivery timelines count from the date final project requirements and content are approved — not from payment timestamp.',
    'Upon full payment, you own the custom website created for your brand; our underlying reusable tools remain ours.',
    'All projects must comply with Indian law and include a clear post-delivery review window.',
  ],
  sections: [
    {
      id: 'acceptance-of-terms',
      heading: 'Acceptance of Terms',
      body: [
        {
          rich: [
            `By accessing ${SITE.siteUrl}, creating an account, booking a consultation, or placing an order with ${SITE.brand}, you agree to be legally bound by these Terms of Service and our `,
            { label: 'Privacy Policy', to: '/privacy-policy' },
            '. You confirm you are at least 18 years old or acting with explicit guardian authorization.',
          ],
        },
      ],
    },
    {
      id: 'our-services',
      heading: 'Our Services and Packages',
      body: [
        `${SITE.brand} provides 10 core digital capabilities — Website Development, UI/UX Design, E-commerce Development, Booking Websites, Web Applications, Responsive Design, SEO Optimization, Website Maintenance, Domain & Hosting Setup, and API & Automation — alongside fixed website packages and optional add-on services.`,
        {
          rich: [
            'Exact features, page limits, delivery days, and pricing displayed on ',
            { label: 'Packages', to: '/packages' },
            ' at the time of purchase govern your order.',
          ],
        },
      ],
    },
    {
      id: 'accounts-responsibility',
      heading: 'User Accounts',
      body: [
        'You agree to provide accurate name, email, and contact information when registering. You are responsible for keeping your password and Google sign-in credentials confidential and for all activity under your account.',
        'We reserve the right to suspend or disable accounts involved in spam, abusive behavior, unauthorized access attempts, or violation of these terms.',
      ],
    },
    {
      id: 'consultations-bookings',
      heading: 'Consultations and Bookings',
      body: [
        'Strategy consultations are offered free of charge for 30-minute IST slots via Google Meet. Please attend scheduled calls promptly.',
        'You may cancel or reschedule up to 2 hours prior to the booked time from your client dashboard. Repeated no-shows may result in temporary booking restrictions.',
      ],
    },
    {
      id: 'orders-and-payment',
      heading: 'Orders, Pricing and Payment',
      body: [
        'All displayed prices are in Indian Rupees (INR). Packages are payable 100% upfront unless a written milestone agreement states otherwise. When online payment gateway checkout is shown as "Coming Soon", orders may be confirmed manually via consultation or WhatsApp.',
        'An order is confirmed only after verified payment capture. PDF payment invoices are generated inside your dashboard. Promo coupons apply one per order, hold no cash value, and cannot be stacked.',
      ],
    },
    {
      id: 'project-process-timeline',
      heading: 'Project Process and Timeline',
      body: [
        'Projects progress through 5 visible dashboard milestones: Booking Confirmed → Requirements Approved → Development Started → Testing → Completed.',
        'Estimated delivery days (Basic: 5 days, Standard: 7 days, Premium: 12 days, E-commerce: 18 days) begin only after Requirements Approved — not from checkout date. Delays in client feedback, copy, logos, or approvals extend the delivery date proportionally.',
      ],
    },
    {
      id: 'customer-responsibilities',
      heading: 'Customer Responsibilities',
      body: [
        'You must supply accurate business text, images, logos, domain access, and design feedback promptly. You confirm that you hold legal rights or licenses to all materials uploaded or shared with us.',
        'If queries or approval requests remain unanswered for more than 7 consecutive days, the project may be placed on pause and rescheduled into our active queue upon resumption.',
      ],
    },
    {
      id: 'revisions',
      heading: 'Revisions and Scope Changes',
      body: [
        'Each website tier includes the following structured revision rounds during development/testing:',
        {
          list: [
            `Basic – Starter Website: up to ${revisions.basic} revision rounds`,
            `Standard – Business Website: up to ${revisions.standard} revision rounds`,
            `Premium – Advanced Website: up to ${revisions.premium} revision rounds`,
            `E-commerce – Online Store: up to ${revisions['e-commerce']} revision rounds`,
          ],
        },
        'Additional revision rounds (₹199/revision) or entirely new pages, features, and integrations outside the originally agreed scope will be quoted transparently as add-ons.',
      ],
    },
    {
      id: 'delivery-acceptance',
      heading: 'Delivery and Acceptance',
      body: [
        'Final projects are delivered via live preview/production URL and downloadable project files in your client dashboard. You have 7 calendar days from completion notice to report bugs or defects.',
        'If no defects are reported within 7 days after completion, or once deployed live to your custom domain, the project is deemed accepted.',
      ],
    },
    {
      id: 'ownership-ip',
      heading: 'Ownership and Intellectual Property',
      body: [
        'Upon receipt of full payment, you own all rights to the final custom website layout and business content assembled specifically for your order.',
        `${SITE.brand} retains intellectual property rights to reusable boilerplates, component libraries, automation scripts, and developer utilities. Third-party open-source packages, icons, fonts, or stock media remain subject to their respective licenses.`,
        `Unless you instruct us otherwise in writing prior to launch, we may showcase screenshots and non-confidential case summaries in the ${SITE.brand} portfolio.`,
      ],
    },
    {
      id: 'domain-hosting-third-party',
      heading: 'Domain, Hosting and Third-Party Services',
      body: [
        'Domain registration renewals, paid hosting upgrades, SMS/email quotas, and third-party SaaS subscriptions remain the customer’s ongoing responsibility unless explicitly included in a maintenance agreement. We are not liable for downtime or policy changes caused by external registrars, cloud hosts, or payment gateways.',
      ],
    },
    {
      id: 'support-and-maintenance',
      heading: 'Post-Delivery Support and Maintenance',
      body: [
        'Complimentary post-delivery bug-fix support is included after completion as follows:',
        {
          list: [
            `Basic package: ${supportDays.basic} days free post-delivery support`,
            `Standard package: ${supportDays.standard} days free post-delivery support`,
            `Premium package: ${supportDays.premium} days free post-delivery support`,
            `E-commerce package: ${supportDays['e-commerce']} days free post-delivery support`,
          ],
        },
        'Complimentary support covers bug fixes for originally delivered features only. Ongoing edits, backups, and feature updates are available via our Monthly Maintenance plan (₹499/month).',
      ],
    },
    {
      id: 'prohibited-use',
      heading: 'Prohibited Use',
      body: [
        'You agree not to use our services or platform for:',
        {
          list: [
            'Unlawful, fraudulent, phishing, deceptive, defamatory, adult/pornographic, unlicensed gambling, or hate-promoting websites.',
            'Copyright, trademark, or intellectual property infringement.',
            'Attempting to reverse-engineer, scrape, overload, or exploit our APIs, Firebase rules, or dashboard.',
          ],
        },
        'We reserve the right to refuse or immediately terminate any prohibited project (handled under our Refund Policy).',
      ],
    },
    {
      id: 'refunds-cancellations',
      heading: 'Refunds and Cancellations',
      body: [
        {
          rich: [
            'All order cancellations and refund eligibility are governed strictly by our ',
            { label: 'Refund & Cancellation Policy', to: '/refund-policy' },
            '.',
          ],
        },
      ],
    },
    {
      id: 'limitation-of-liability',
      heading: 'Limitation of Liability',
      body: [
        'Services are provided on an "as is" and "as available" basis to the maximum extent permitted under Indian law. In no event shall we be liable for indirect, incidental, or consequential damages, including lost revenue, profits, or data.',
        'Our total aggregate liability for any claim arising out of an order shall not exceed the actual amount paid by you for that specific order.',
      ],
    },
    {
      id: 'indemnity',
      heading: 'Indemnification',
      body: [
        'You agree to indemnify and hold harmless Loganathan M and Loga ML from any third-party claims, legal costs, or damages resulting from text, brand assets, trademarks, or media you instructed us to publish.',
      ],
    },
    {
      id: 'termination',
      heading: 'Termination',
      body: [
        'Either party may terminate an active engagement by written email notice. Completed work and third-party expenses already incurred up to the termination timestamp remain payable as outlined in our Refund Policy.',
      ],
    },
    {
      id: 'governing-law-disputes',
      heading: 'Governing Law and Disputes',
      body: [
        'These Terms are governed by the laws of India, including the Indian Contract Act, 1872 and Information Technology Act, 2000.',
        `Both parties will first attempt good-faith amicable resolution via email (${SITE.email}) within 15 days. Unresolved disputes shall be subject to the exclusive jurisdiction of competent courts in Bengaluru, Karnataka, India.`,
      ],
    },
    {
      id: 'changes-to-terms',
      heading: 'Changes to These Terms',
      body: [
        'We may revise these Terms of Service as our platform grows. Continued usage after posting an updated version constitutes acceptance; material changes trigger an acceptance prompt after sign-in.',
      ],
    },
    {
      id: 'terms-contact',
      heading: 'Contact Information',
      body: [
        {
          list: [
            `Owner / Studio: ${SITE.owner} — ${SITE.brand}`,
            `Location: ${SITE.location}`,
            { rich: ['Email: ', { label: SITE.email, external: `mailto:${SITE.email}` }] },
            { rich: ['Contact Page: ', { label: 'Open Contact Form', to: '/contact' }] },
          ],
        },
      ],
    },
  ],
};

export default termsOfService;

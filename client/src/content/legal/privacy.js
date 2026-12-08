import { SITE } from '../../config/site';

const privacyPolicy = {
  title: 'Privacy Policy',
  slug: 'privacy-policy',
  summary: `How ${SITE.brand} by ${SITE.owner} collects, uses, protects, and respects your personal data under India's Digital Personal Data Protection Act, 2023 and IT Act, 2000.`,
  lastUpdated: SITE.legal.lastUpdated,
  lastUpdatedLabel: SITE.legal.lastUpdatedLabel,
  effectiveDate: SITE.legal.effectiveDate,
  version: SITE.legal.privacyVersion,
  quickSummary: [
    'We collect only the details needed to book consultations, build and deliver your website, and process Razorpay payments.',
    'We never sell, rent, or trade your personal information to third parties.',
    'Card numbers, UPI PINs, and banking credentials go directly to Razorpay — we never see or store them.',
    'You can download a copy of your data or permanently delete your account anytime from Profile Settings.',
  ],
  sections: [
    {
      id: 'who-we-are',
      heading: 'Who We Are',
      body: [
        `${SITE.brand} is an independent custom website development and digital services platform operated by ${SITE.owner}, based in ${SITE.location} (${SITE.siteUrl}).`,
        {
          rich: [
            'This Privacy Policy explains how we handle personal data in accordance with the ',
            { bold: 'Digital Personal Data Protection Act, 2023 (DPDP Act)' },
            ' and applicable provisions of the ',
            { bold: 'Information Technology Act, 2000' },
            ' and its rules. For privacy questions, reach us at ',
            { label: SITE.email, external: `mailto:${SITE.email}` },
            '.',
          ],
        },
      ],
    },
    {
      id: 'information-we-collect',
      heading: 'Information We Collect',
      body: [
        'We only collect personal data you voluntarily provide or technical data generated while keeping the platform secure:',
        {
          list: [
            {
              rich: [
                { bold: 'Account information: ' },
                'Full name, email address, phone/WhatsApp number, and profile photo via Firebase Authentication (including Google Sign-In).',
              ],
            },
            {
              rich: [
                { bold: 'Consultation booking details: ' },
                'Company or brand name, existing website or Instagram handle, project type, project description, requested features, budget range, reference URLs, and selected IST meeting slot.',
              ],
            },
            {
              rich: [
                { bold: 'Orders & project requirements: ' },
                'Selected website package, optional add-ons, brief/notes, uploaded documents/logos/images, coupon codes, and referral codes.',
              ],
            },
            {
              rich: [
                { bold: 'Payments & billing: ' },
                'Razorpay order IDs, payment IDs, transaction status, and INR amounts. We never receive, view, or store your debit/credit card numbers, CVV, UPI PIN, or net-banking credentials.',
              ],
            },
            {
              rich: [
                { bold: 'Communication records: ' },
                'Contact form inquiries, in-dashboard project chat messages, file uploads, and submitted project reviews.',
              ],
            },
            {
              rich: [
                { bold: 'Technical data: ' },
                'Device and browser type, IP address (for security rate-limiting), basic request logs, and essential local storage/cookies (see our ',
                { label: 'Cookie Policy', to: '/cookie-policy' },
                ').',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'how-we-use-information',
      heading: 'How We Use Your Information',
      body: [
        'We process your personal information strictly for legitimate service purposes:',
        {
          list: [
            'Create, authenticate, and manage your client, developer, or admin account.',
            'Schedule 30-minute consultation calls and generate Google Meet links and calendar invites.',
            'Process website package orders, apply promo coupons, verify Razorpay payments, and generate PDF invoices.',
            'Design, build, test, and deliver your custom website and share private deliverables.',
            'Send transactional alerts (booking confirmations, cancellation notices, payment receipts, and project milestone updates).',
            'Respond to support inquiries, detect spam/fraud, keep the platform secure, and comply with Indian tax and legal obligations.',
          ],
        },
      ],
    },
    {
      id: 'legal-basis-and-consent',
      heading: 'Legal Basis and Consent',
      body: [
        'Under the Digital Personal Data Protection Act, 2023, we process your personal data based on:',
        {
          list: [
            'Clear affirmative consent provided when creating an account, booking a consultation, submitting a contact inquiry, or completing checkout.',
            'Performance of the website development or consultation agreement you enter with us.',
            'Legitimate uses permitted by Indian law, such as preventing fraud, maintaining security, and fulfilling tax/accounting duties.',
          ],
        },
        'You may withdraw consent at any time via Profile Settings or by emailing us. Withdrawing consent will stop future processing, though it may prevent us from continuing an active website build or portal access.',
      ],
    },
    {
      id: 'third-party-services',
      heading: 'Third-Party Services We Use',
      body: [
        'We rely on trusted infrastructure providers strictly to deliver core features. Each provider processes data under its own privacy terms:',
        {
          table: {
            head: ['Service', 'Purpose', 'Data Shared'],
            rows: [
              [
                { label: 'Firebase Auth & Cloud Firestore (Google)', external: 'https://firebase.google.com/support/privacy' },
                'Login authentication, session tokens & cloud database',
                'Account profile, bookings, orders, project milestones & messages',
              ],
              [
                { label: 'Cloudinary', external: 'https://cloudinary.com/privacy' },
                'Media, avatar & private deliverable file hosting',
                'Uploaded requirement briefs, avatars & project deliverables',
              ],
              [
                { label: 'Razorpay', external: 'https://razorpay.com/privacy/' },
                'Secure INR checkout & payment verification',
                'Customer name, email, phone & order amount',
              ],
              [
                { label: 'EmailJS', external: 'https://www.emailjs.com/legal/privacy-policy/' },
                'Transactional booking & inquiry email dispatch',
                'Name, email & booking/inquiry confirmation details',
              ],
              [
                { label: 'Google Calendar & Google Meet', external: 'https://policies.google.com/privacy' },
                'Consultation scheduling & video meetings',
                'Name, email & scheduled IST meeting time',
              ],
              [
                { label: 'Vercel', external: 'https://vercel.com/legal/privacy-policy' },
                'Web app & serverless API hosting',
                'Technical HTTP logs & IP address for security',
              ],
              [
                { label: 'WhatsApp (Meta)', external: 'https://www.whatsapp.com/legal/privacy-policy' },
                'Optional direct project support & updates',
                'Phone number & messages you choose to send',
              ],
            ],
          },
        },
      ],
    },
    {
      id: 'data-sharing',
      heading: 'Data Sharing and Disclosure',
      body: [
        'We do not sell, rent, or monetize your personal details.',
        'Your project information is visible only to authorized administrators, the developer assigned specifically to build your project, and the essential service providers listed in Section 5 above, or when strictly required by law enforcement or a court order in India.',
      ],
    },
    {
      id: 'data-storage-security',
      heading: 'Data Storage and Security',
      body: [
        'Your data is hosted on Google Cloud (Firebase) and Cloudinary infrastructure, which may involve encrypted storage in regions outside India in compliance with applicable safeguards.',
        'Security measures we enforce include HTTPS/TLS encryption in transit, role-based access control (customer, developer, admin) enforced by Firebase custom claims and Firestore Security Rules, HMAC SHA-256 payment signature verification, and expiring signed URLs for private project downloads.',
        'While we apply strong technical safeguards, no internet system can guarantee 100% absolute security.',
      ],
    },
    {
      id: 'data-retention',
      heading: 'Data Retention',
      body: [
        {
          list: [
            'Account profiles remain active until you request deletion or delete your account.',
            'Orders, Razorpay payment references, and tax/payment invoices are retained as mandated by Indian tax and accounting laws (up to 8 years).',
            'Consultation bookings from visitors who do not proceed to a paid project are automatically cleaned up or anonymized after 12 months.',
            'Project deliverables and uploaded files are retained for 6 months after final project delivery (we notify clients to download backups) and deleted thereafter.',
          ],
        },
      ],
    },
    {
      id: 'your-rights',
      heading: 'Your Rights Under Indian Law',
      body: [
        'Under the Digital Personal Data Protection Act, 2023, you have the right to:',
        {
          list: [
            'Access a summary of personal data we hold about you.',
            'Request correction or updating of inaccurate profile details.',
            'Request erasure / deletion of your personal data (subject to statutory tax invoice retention).',
            'Withdraw consent previously granted.',
            'Nominate another individual to exercise rights on your behalf in the event of death or incapacity.',
            'Raise a grievance with our Grievance Officer.',
          ],
        },
        {
          rich: [
            'You can immediately exercise these rights from ',
            { label: 'Profile Settings → Privacy', to: '/dashboard/profile#privacy-controls' },
            ' to download your JSON data export or permanently delete your account (keeping only minimum invoice records required by tax law). You can also email ',
            { label: SITE.email, external: `mailto:${SITE.email}` },
            '. We respond within 30 days.',
          ],
        },
      ],
    },
    {
      id: 'children-privacy',
      heading: "Children's Privacy",
      body: [
        `Our services are intended for adults (18 years and older) and registered businesses. We do not knowingly collect personal data directly from minors under 18 without verifiable parent or legal guardian consent.`,
      ],
    },
    {
      id: 'marketing-communications',
      heading: 'Marketing and Transactional Emails',
      body: [
        'We primarily send transactional notifications essential to your consultations, payments, and active projects. We only send promotional emails if you explicitly opt in, and you can opt out at any time by replying or emailing us.',
      ],
    },
    {
      id: 'policy-changes',
      heading: 'Changes to This Policy',
      body: [
        'We may update this Privacy Policy periodically as features evolve. Whenever updated, the "Last updated" date and version number at the top change automatically. Significant legal updates are highlighted via a prompt after you sign in.',
      ],
    },
    {
      id: 'grievance-contact',
      heading: 'Grievance Officer and Contact',
      body: [
        'In compliance with the IT Act, 2000 and DPDP Act, 2023, inquiries or grievances regarding personal data should be addressed to:',
        {
          list: [
            `Grievance Officer: ${SITE.owner}`,
            `Platform: ${SITE.brand}`,
            `Address: ${SITE.location}`,
            { rich: ['Email: ', { label: SITE.email, external: `mailto:${SITE.email}` }] },
            'Response timeline: Within 30 calendar days of receipt.',
          ],
        },
      ],
    },
  ],
};

export default privacyPolicy;

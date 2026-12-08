import { SITE } from '../../config/site';

const { refundRates } = SITE.legal;

const refundPolicy = {
  title: 'Refund & Cancellation Policy',
  slug: 'refund-policy',
  summary: `Transparent project cancellation rules, digital delivery timelines, and Razorpay refund timelines for ${SITE.brand}.`,
  lastUpdated: SITE.legal.lastUpdated,
  lastUpdatedLabel: SITE.legal.lastUpdatedLabel,
  effectiveDate: SITE.legal.effectiveDate,
  version: SITE.legal.refundVersion,
  quickSummary: [
    'Receive a 100% refund (minus gateway processing fee, if any) if cancelled before project requirements are approved.',
    'Partial refunds apply before development starts (80%) or mid-development (50%); no refunds after testing/delivery.',
    'Approved refunds are processed within 3 working days and credited by Razorpay to your original payment method in 5–7 working days.',
    'All offerings are digital web services — no physical products are shipped.',
  ],
  sections: [
    {
      id: 'cancellation-refund-schedule',
      heading: 'Order Cancellation & Refund Schedule',
      body: [
        'Because custom design and coding require dedicated engineering hours once a build starts, refunds depend on the live project milestone shown in your client dashboard:',
        {
          table: {
            head: ['When you cancel', 'Refund Eligibility'],
            rows: [
              ['Before requirements are approved', refundRates.beforeRequirementsApproved],
              ['After approval, before development starts', refundRates.afterApprovalBeforeDevelopment],
              ['During active development', refundRates.duringDevelopment],
              ['During testing or after delivery', refundRates.duringTestingOrAfterDelivery],
              ['If we cancel or are unable to deliver', refundRates.cancelledByUs],
            ],
          },
        },
      ],
    },
    {
      id: 'how-to-request-refund',
      heading: 'How to Request Cancellation or Refund',
      body: [
        'You can initiate a cancellation request through either of these channels:',
        {
          list: [
            {
              rich: [
                'Open ',
                { label: 'Client Dashboard → Orders', to: '/dashboard/orders' },
                ' and click ',
                { bold: 'Request cancellation' },
                ' on your order.',
              ],
            },
            {
              rich: [
                'Or email ',
                { label: SITE.email, external: `mailto:${SITE.email}` },
                ' from your registered email with your ',
                { bold: 'Order Code' },
                ' (e.g. LOGAML-...) and cancellation reason.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'refund-processing-timeline',
      heading: 'Refund Approval and Processing Time',
      body: [
        'Valid cancellation requests are reviewed and approved within 3 working days based on your live project stage at the time of request.',
        'Once approved and triggered via Razorpay, funds are automatically returned to the original payment method (UPI, debit/credit card, or net banking) within 5–7 working days, subject to your issuing bank’s settlement window.',
      ],
    },
    {
      id: 'non-refundable-items',
      heading: 'Non-Refundable Costs',
      body: [
        'The following expenses cannot be refunded once incurred or completed:',
        {
          list: [
            'Custom domain name registrations purchased on your behalf.',
            'Third-party paid software licenses, premium plugins, or stock assets already procured for your build.',
            'Additional Services add-ons (such as Logo design, Domain setup, Hosting setup, or Extra pages) that have already been delivered.',
          ],
        },
      ],
    },
    {
      id: 'consultation-cancellations',
      heading: 'Consultation Cancellations',
      body: [
        {
          rich: [
            '30-minute strategy consultations booked via ',
            { label: 'Book Free Call', to: '/book' },
            ' are completely free. You may cancel or reschedule up to 2 hours prior to the scheduled IST slot from ',
            { label: 'My Consultations', to: '/dashboard/bookings' },
            '.',
          ],
        },
      ],
    },
    {
      id: 'digital-delivery-policy',
      heading: 'Digital Delivery Policy (Shipping Policy)',
      body: [
        `${SITE.brand} delivers purely digital services — custom website codebases, UI designs, cloud deployments, and downloadable source/deliverable files. No physical goods are shipped.`,
        'Delivery occurs digitally through your Client Dashboard and email within the package timeline (Basic: 5 days, Standard: 7 days, Premium: 12 days, E-commerce: 18 days) measured from Requirements Approval.',
      ],
    },
    {
      id: 'refund-contact',
      heading: 'Contact for Billing & Refunds',
      body: [
        {
          list: [
            `Owner: ${SITE.owner} (${SITE.brand})`,
            `Location: ${SITE.location}`,
            { rich: ['Email: ', { label: SITE.email, external: `mailto:${SITE.email}` }] },
            { rich: ['Support Page: ', { label: 'Contact Us', to: '/contact' }] },
          ],
        },
      ],
    },
  ],
};

export default refundPolicy;

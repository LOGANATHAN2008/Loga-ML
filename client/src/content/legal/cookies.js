import { SITE } from '../../config/site';

const cookiePolicy = {
  title: 'Cookie Policy',
  slug: 'cookie-policy',
  summary: `How ${SITE.brand} uses browser cookies, IndexedDB, and local storage — and how you control optional preferences and analytics.`,
  lastUpdated: SITE.legal.lastUpdated,
  lastUpdatedLabel: SITE.legal.lastUpdatedLabel,
  effectiveDate: SITE.legal.effectiveDate,
  version: SITE.legal.cookieVersion,
  quickSummary: [
    'We only use essential storage by default to keep you signed in securely and run checkout/bookings.',
    'Optional analytics scripts are disabled unless you click "Accept all" or turn them ON in Cookie Settings.',
    'You can change or withdraw your cookie preferences anytime using the "Cookie Settings" button in our footer.',
  ],
  sections: [
    {
      id: 'what-are-cookies',
      heading: 'What Are Cookies and Local Storage?',
      body: [
        'Cookies are small text files stored by your web browser, while Local Storage and IndexedDB are secure browser storage areas used by modern web apps to keep sessions active, remember preferences, and improve performance without sending redundant network requests.',
      ],
    },
    {
      id: 'cookies-we-use',
      heading: 'Cookies and Storage We Use',
      body: [
        'Below is a transparent inventory of browser storage and third-party cookies used across our site:',
        {
          table: {
            head: ['Name / Provider', 'Category', 'Purpose', 'Duration'],
            rows: [
              [
                'Firebase Auth (IndexedDB / localStorage)',
                'Essential',
                'Keeps your account securely authenticated across page reloads',
                'Until sign out',
              ],
              [
                'lml_cookie_consent (localStorage)',
                'Essential',
                'Stores your cookie consent decision & version',
                '12 months',
              ],
              [
                'loga_ml_pending_booking_v1 (sessionStorage)',
                'Essential',
                'Temporarily holds consultation details while redirecting to Client Login',
                '30 mins / Tab session',
              ],
              [
                'lml_theme (localStorage)',
                'Preferences',
                'Remembers visual display preferences when toggled',
                'Persistent',
              ],
              [
                'lml_lang (localStorage)',
                'Preferences',
                'Remembers preferred language setting (English / Tamil)',
                'Persistent',
              ],
              [
                'loga_ml_chatbot_v1 (localStorage)',
                'Preferences',
                'Keeps your 24/7 support chat transcript locally on your device',
                'Until Reset clicked',
              ],
              [
                'Razorpay',
                'Essential (checkout only)',
                'Fraud prevention & secure payment session handling during checkout',
                'Session',
              ],
              [
                'Google (Sign-In & Meet/Calendar)',
                'Essential (when used)',
                'OAuth login authentication and opening scheduled consultation links',
                'Per Google policy',
              ],
              [
                'Analytics (only if enabled)',
                'Analytics',
                'Helps understand aggregated page visits & popular packages',
                'Up to 13 months',
              ],
            ],
          },
        },
      ],
    },
    {
      id: 'cookie-categories',
      heading: 'Categories Explained',
      body: [
        {
          list: [
            {
              rich: [
                { bold: 'Essential: ' },
                'Strictly necessary for signing in, booking consultations, protecting API routes, and storing your consent choice. These cannot be disabled.',
              ],
            },
            {
              rich: [
                { bold: 'Preferences: ' },
                'Remembers convenience settings such as language, display mode, or local chatbot history.',
              ],
            },
            {
              rich: [
                { bold: 'Analytics: ' },
                'Off by default. Helps us improve layout and speed only if you grant explicit permission.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'managing-cookies',
      heading: 'Managing Your Cookie Preferences',
      body: [
        {
          rich: [
            'You can update your choices at any time by clicking ',
            { action: 'cookieSettings', label: 'Open Cookie Settings' },
            ' (also available in the website footer).',
          ],
        },
        'You can also block or delete cookies inside your browser settings:',
        {
          list: [
            { rich: [{ label: 'Google Chrome cookie settings', external: 'https://support.google.com/chrome/answer/95647' }] },
            { rich: [{ label: 'Mozilla Firefox cookie settings', external: 'https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer' }] },
            { rich: [{ label: 'Apple Safari cookie settings', external: 'https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac' }] },
            { rich: [{ label: 'Microsoft Edge cookie settings', external: 'https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09' }] },
          ],
        },
        'Please note that blocking all browser cookies/local storage may prevent login, consultation booking, and checkout from working properly.',
      ],
    },
    {
      id: 'third-party-cookies',
      heading: 'Third-Party Cookies',
      body: [
        {
          rich: [
            'External providers we integrate—such as ',
            { label: 'Razorpay', external: 'https://razorpay.com/privacy/' },
            ' and ',
            { label: 'Google', external: 'https://policies.google.com/technologies/cookies' },
            '—may set their own cookies when you use Google Sign-In or complete checkout, governed by their respective privacy policies.',
          ],
        },
      ],
    },
    {
      id: 'cookie-updates-contact',
      heading: 'Updates and Contact',
      body: [
        {
          rich: [
            'If our cookie version changes or 12 months pass, our banner will ask you to confirm your preferences again. Questions? Email ',
            { label: SITE.email, external: `mailto:${SITE.email}` },
            '.',
          ],
        },
      ],
    },
  ],
};

export default cookiePolicy;

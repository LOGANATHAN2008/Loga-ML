import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { clientsClaim } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';

clientsClaim();
cleanupOutdatedCaches();

// Precache built app shell + offline.html + PWA icons injected by vite-plugin-pwa
precacheAndRoute(self.__WB_MANIFEST || []);

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

const NEVER_CACHE_HOSTS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebase.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'fcm.googleapis.com',
  'firebasestorage.googleapis.com',
  'checkout.razorpay.com',
  'api.razorpay.com',
  'calendar.google.com',
  'meet.google.com',
  'accounts.google.com',
  'oauth2.googleapis.com',
  'api.emailjs.com',
];

function isNeverCacheHost(hostname) {
  if (NEVER_CACHE_HOSTS.includes(hostname)) return true;
  if (hostname === 'razorpay.com' || hostname.endsWith('.razorpay.com')) return true;
  if (hostname === 'emailjs.com' || hostname.endsWith('.emailjs.com')) return true;
  if (
    hostname.endsWith('.googleapis.com') &&
    hostname !== 'fonts.googleapis.com'
  ) {
    return true;
  }
  return false;
}

function shouldNeverCache(request, url) {
  if (request.method !== 'GET') return true;
  if (request.headers.has('authorization')) return true;
  if (url.origin === self.location.origin) {
    if (
      url.pathname.startsWith('/api/') ||
      url.pathname === '/api' ||
      url.pathname.startsWith('/__/')
    ) {
      return true;
    }
    if (url.pathname.startsWith('/admin')) {
      return true;
    }
  }
  return isNeverCacheHost(url.hostname);
}

// 1. Cloudinary media: StaleWhileRevalidate, max 80 entries, 30 days
registerRoute(
  ({ request, url }) =>
    !shouldNeverCache(request, url) && url.hostname === 'res.cloudinary.com',
  new StaleWhileRevalidate({
    cacheName: 'lml-cloudinary-images',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 30 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// 2. Google Fonts: CacheFirst, 1 year
registerRoute(
  ({ request, url }) =>
    !shouldNeverCache(request, url) &&
    (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'),
  new CacheFirst({
    cacheName: 'lml-google-fonts',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 40,
        maxAgeSeconds: 365 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  })
);

// 3. Page navigations: NetworkFirst (3s timeout) -> offline.html fallback
// Sensitive / transactional routes (/admin, /checkout, /book) bypass runtime cache completely.
const pagesNetworkFirst = new NetworkFirst({
  cacheName: 'lml-pages',
  networkTimeoutSeconds: 3,
  plugins: [
    new CacheableResponsePlugin({ statuses: [200] }),
    new ExpirationPlugin({
      maxEntries: 30,
      maxAgeSeconds: 7 * 24 * 60 * 60,
      purgeOnQuotaError: true,
    }),
  ],
});

const navigationHandler = async (params) => {
  const { request, url } = params;
  const isTransactional =
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/checkout') ||
    url.pathname === '/book';

  if (isTransactional) {
    try {
      const networkResp = await fetch(request);
      if (networkResp) return networkResp;
    } catch {
      // Fall through to offline fallback below
    }
    return (await matchPrecache('/offline.html')) || Response.error();
  }

  try {
    const response = await pagesNetworkFirst.handle(params);
    if (response) return response;
  } catch {
    // Fall through to offline fallback below
  }
  return (await matchPrecache('/offline.html')) || Response.error();
};

registerRoute(
  new NavigationRoute(navigationHandler, {
    denylist: [
      /^\/api(?:\/|$)/,
      /^\/__\//,
      /^\/sw\.js$/,
      /^\/manifest\.webmanifest$/,
      /^\/manifest\.json$/,
      /^\/sitemap/,
      /^\/robots\.txt$/,
      /^\/icons\//,
      /^\/templates\/.+/,
      /^\/videos\//,
    ],
  })
);

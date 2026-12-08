import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DISALLOW_ROBOTS_PATHS,
  PUBLIC_ROUTES,
  SITE_URL,
} from '../src/config/routes.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');
const publicDir = path.join(clientRoot, 'public');

const MAX_URLS_PER_FILE = 50000;

function readEnvFallback() {
  const candidates = [
    path.join(clientRoot, '.env'),
    path.resolve(clientRoot, '../server/.env'),
  ];
  const parsed = {};
  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && !(key in parsed)) parsed[key] = val;
    }
  }
  return parsed;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toIsoDate(raw) {
  if (!raw || typeof raw !== 'string') return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const ts = new Date(raw);
  if (Number.isNaN(ts.getTime())) return '';
  return ts.toISOString().slice(0, 10);
}

function buildCanonicalUrl(routePath) {
  const base = SITE_URL.replace(/\/+$/, '');
  const cleanPath = String(routePath || '/').split('#')[0].split('?')[0].trim();
  if (!cleanPath || cleanPath === '/') {
    return `${base}/`;
  }
  const normalized = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  return `${base}${normalized.replace(/\/+$/, '')}`;
}

async function fetchFirestorePublicCollection(collectionName, { projectId, apiKey }) {
  if (!projectId || projectId === 'demo-project') {
    return [];
  }

  const docs = [];
  let pageToken = '';

  do {
    const params = new URLSearchParams({ pageSize: '300' });
    if (apiKey && !apiKey.startsWith('demo')) params.set('key', apiKey);
    if (pageToken) params.set('pageToken', pageToken);

    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/${encodeURIComponent(collectionName)}?${params}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Firestore REST ${collectionName} returned HTTP ${res.status}`);
    }
    const data = await res.json();
    if (Array.isArray(data.documents)) {
      docs.push(...data.documents);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return docs;
}

function mapFirestoreDocsToUrls(documents, basePrefix) {
  const results = [];
  for (const doc of documents) {
    const fields = doc.fields || {};
    const isActive = fields.isActive?.booleanValue === true;
    if (!isActive) continue;

    const docId = doc.name ? doc.name.split('/').pop() : '';
    const rawSlug = fields.slug?.stringValue || docId;
    const cleanSlug = sanitizeSlug(rawSlug);
    if (!cleanSlug) continue;

    const lastmodRaw = fields.updatedAt?.timestampValue || doc.updateTime || '';
    const lastmod = toIsoDate(lastmodRaw);

    results.push({
      loc: buildCanonicalUrl(`${basePrefix}/${cleanSlug}`),
      lastmod,
    });
  }
  return results;
}

function renderUrlsetXml(entries) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const entry of entries) {
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    if (entry.lastmod) {
      lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    }
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

function renderSitemapIndexXml(filenames) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];
  for (const name of filenames) {
    lines.push('  <sitemap>');
    lines.push(`    <loc>${escapeXml(buildCanonicalUrl(`/${name}`))}</loc>`);
    lines.push('  </sitemap>');
  }
  lines.push('</sitemapindex>');
  return `${lines.join('\n')}\n`;
}

async function generate() {
  const envFallback = readEnvFallback();
  const projectId =
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    envFallback.VITE_FIREBASE_PROJECT_ID ||
    envFallback.FIREBASE_PROJECT_ID ||
    'booking-website-2be00';
  const apiKey =
    process.env.VITE_FIREBASE_API_KEY || envFallback.VITE_FIREBASE_API_KEY || '';
  const useEmulators =
    (process.env.VITE_USE_EMULATORS || envFallback.VITE_USE_EMULATORS) === 'true';

  const dedupedMap = new Map();

  // 1. Static indexable routes from routes.config.js
  for (const route of PUBLIC_ROUTES) {
    if (!route.indexable) continue;
    const loc = buildCanonicalUrl(route.path);
    if (!dedupedMap.has(loc)) {
      dedupedMap.set(loc, {
        loc,
        lastmod: toIsoDate(route.lastmod || ''),
      });
    }
  }

  // 2. Dynamic active docs from Firestore REST API (non-blocking on failure)
  if (useEmulators) {
    console.warn('[sitemap] VITE_USE_EMULATORS=true — writing static indexable URLs only.');
  } else {
    try {
      const [serviceDocs, packageDocs, portfolioDocs] = await Promise.all([
        fetchFirestorePublicCollection('services', { projectId, apiKey }),
        fetchFirestorePublicCollection('packages', { projectId, apiKey }),
        fetchFirestorePublicCollection('portfolio', { projectId, apiKey }),
      ]);

      const dynamicEntries = [
        ...mapFirestoreDocsToUrls(serviceDocs, '/services'),
        ...mapFirestoreDocsToUrls(packageDocs, '/packages'),
        ...mapFirestoreDocsToUrls(portfolioDocs, '/portfolio'),
      ];

      for (const entry of dynamicEntries) {
        if (!dedupedMap.has(entry.loc)) {
          dedupedMap.set(entry.loc, entry);
        }
      }
    } catch (err) {
      console.warn(
        `[sitemap] Warning: dynamic Firestore fetch skipped (${err.message}). Writing static URLs only.`
      );
    }
  }

  const allUrls = Array.from(dedupedMap.values());
  fs.mkdirSync(publicDir, { recursive: true });

  if (allUrls.length <= MAX_URLS_PER_FILE) {
    const xml = renderUrlsetXml(allUrls);
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  } else {
    const partNames = [];
    for (let i = 0; i < allUrls.length; i += MAX_URLS_PER_FILE) {
      const partIdx = Math.floor(i / MAX_URLS_PER_FILE) + 1;
      const partName = `sitemap-${partIdx}.xml`;
      partNames.push(partName);
      fs.writeFileSync(
        path.join(publicDir, partName),
        renderUrlsetXml(allUrls.slice(i, i + MAX_URLS_PER_FILE)),
        'utf8'
      );
    }
    fs.writeFileSync(path.join(publicDir, 'sitemap-index.xml'), renderSitemapIndexXml(partNames), 'utf8');
    fs.writeFileSync(
      path.join(publicDir, 'sitemap.xml'),
      renderSitemapIndexXml(partNames),
      'utf8'
    );
  }

  const robotsLines = [
    'User-agent: *',
    'Allow: /',
    ...DISALLOW_ROBOTS_PATHS.map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${buildCanonicalUrl('/sitemap.xml')}`,
    '',
  ];
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsLines.join('\n'), 'utf8');

  console.log(`✔ sitemap.xml written — ${allUrls.length} URLs`);
  console.log(`✔ robots.txt written (${buildCanonicalUrl('/sitemap.xml')})`);
}

generate().catch((err) => {
  console.warn('[sitemap] Fallback due to unexpected error:', err.message);
});

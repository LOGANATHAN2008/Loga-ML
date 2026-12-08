import { AggregateField, db, FieldValue } from '../config/firebase.js';
import { notifyAdmins } from './notificationService.js';
import {
  CATALOG_VERSION,
  FAQ_2_ANSWER,
  PACKAGES_SEED,
} from '../data/catalogDefaults.js';
import { AppError } from '../utils/errors.js';
import { parseCursorPagination, runPaginatedQuery, serializeDoc } from '../utils/firestore.js';

const PUBLIC_CACHE_TTL_MS = 60 * 1000;
const publicCache = new Map();
const missingCompositeIndexes = new Set();

export function clearPublicCatalogCache(prefix = null) {
  if (!prefix) {
    publicCache.clear();
    return;
  }
  for (const key of publicCache.keys()) {
    if (key.startsWith(prefix)) {
      publicCache.delete(key);
    }
  }
}

function getCached(key) {
  const entry = publicCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > PUBLIC_CACHE_TTL_MS) {
    publicCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  publicCache.set(key, { value, at: Date.now() });
}

let catalogSyncPromise = null;

/**
 * Ensures Firestore package catalog & timeline FAQ match the latest CATALOG_VERSION
 * once per server process without clobbering future Admin edits.
 */
export async function ensureLatestPricingCatalog() {
  if (catalogSyncPromise) return catalogSyncPromise;

  catalogSyncPromise = (async () => {
    const metaRef = db.doc('settings/catalogMeta');
    const metaSnap = await metaRef.get();
    if (metaSnap.exists && Number(metaSnap.data()?.version || 0) >= CATALOG_VERSION) {
      return;
    }

    const batch = db.batch();
    for (const pkg of PACKAGES_SEED) {
      const { slug, ...data } = pkg;
      batch.set(db.doc(`packages/${slug}`), data, { merge: true });
    }
    batch.set(db.doc('faqs/faq-2'), { answer: FAQ_2_ANSWER }, { merge: true });
    batch.set(
      metaRef,
      { version: CATALOG_VERSION, updatedAt: FieldValue.serverTimestamp() },
      { merge: true }
    );
    await batch.commit();
    console.info(`[catalog] Synced Firestore packages to catalog v${CATALOG_VERSION}.`);
  })().catch((err) => {
    catalogSyncPromise = null;
    console.warn('[catalog] Pricing sync skipped/failed:', err.message);
  });

  return catalogSyncPromise;
}

function isMissingIndexError(err) {
  return (
    err?.code === 9 ||
    err?.code === 'FAILED_PRECONDITION' ||
    /requires an index|FAILED_PRECONDITION/i.test(err?.message || '')
  );
}

export async function listServices(queryParams) {
  const canCache = !queryParams?.cursor;
  const cacheKey = `services:${queryParams?.limit || 20}`;
  if (canCache) {
    const hit = getCached(cacheKey);
    if (hit) return hit;
  }

  const col = db.collection('services');
  let result;
  if (!missingCompositeIndexes.has('services')) {
    try {
      const q = col.where('isActive', '==', true).orderBy('sortOrder', 'asc');
      result = await runPaginatedQuery(q, col, queryParams);
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      missingCompositeIndexes.add('services');
    }
  }
  if (!result) {
    const { limit } = parseCursorPagination(queryParams);
    const snap = await col.orderBy('sortOrder', 'asc').get();
    const items = snap.docs
      .map(serializeDoc)
      .filter((item) => item.isActive !== false)
      .slice(0, limit);
    result = { items, pagination: { limit, hasMore: false, nextCursor: null } };
  }
  if (canCache) setCached(cacheKey, result);
  return result;
}

export async function getServiceBySlug(slug) {
  const cacheKey = `service:${slug}`;
  const hit = getCached(cacheKey);
  if (hit) return hit;

  const snap = await db.doc(`services/${slug}`).get();
  if (!snap.exists || snap.data()?.isActive === false) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }
  const item = serializeDoc(snap);
  setCached(cacheKey, item);
  return item;
}

export async function listPackagesAdmin() {
  await ensureLatestPricingCatalog();
  const snap = await db.collection('packages').orderBy('sortOrder', 'asc').get();
  return snap.docs.map(serializeDoc);
}

export async function listPackages(queryParams) {
  const canCache = !queryParams?.cursor;
  const cacheKey = `packages:${queryParams?.limit || 20}`;
  if (canCache) {
    const hit = getCached(cacheKey);
    if (hit) return hit;
  }

  await ensureLatestPricingCatalog();
  const col = db.collection('packages');
  let result;
  if (!missingCompositeIndexes.has('packages')) {
    try {
      const q = col.where('isActive', '==', true).orderBy('sortOrder', 'asc');
      result = await runPaginatedQuery(q, col, queryParams);
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      missingCompositeIndexes.add('packages');
    }
  }
  if (!result) {
    const { limit } = parseCursorPagination(queryParams);
    const snap = await col.orderBy('sortOrder', 'asc').get();
    const items = snap.docs
      .map(serializeDoc)
      .filter((item) => item.isActive !== false)
      .slice(0, limit);
    result = { items, pagination: { limit, hasMore: false, nextCursor: null } };
  }
  if (canCache) setCached(cacheKey, result);
  return result;
}

export async function getPackageBySlug(slug) {
  const cacheKey = `package:${slug}`;
  const hit = getCached(cacheKey);
  if (hit) return hit;

  await ensureLatestPricingCatalog();
  const snap = await db.doc(`packages/${slug}`).get();
  if (!snap.exists || snap.data()?.isActive === false) {
    throw new AppError('Package not found', 404, 'PACKAGE_NOT_FOUND');
  }
  const item = serializeDoc(snap);
  setCached(cacheKey, item);
  return item;
}

export async function listFaqs(queryParams) {
  const canCache = !queryParams?.cursor;
  const cacheKey = `faqs:${queryParams?.limit || 20}`;
  if (canCache) {
    const hit = getCached(cacheKey);
    if (hit) return hit;
  }

  await ensureLatestPricingCatalog();
  const col = db.collection('faqs');
  const q = col.orderBy('sortOrder', 'asc');
  const result = await runPaginatedQuery(q, col, queryParams);
  if (canCache) setCached(cacheKey, result);
  return result;
}

export async function listPortfolio(queryParams) {
  const canCache = !queryParams?.cursor;
  const cacheKey = `portfolio:${queryParams?.category || 'All'}:${queryParams?.limit || 20}`;
  if (canCache) {
    const hit = getCached(cacheKey);
    if (hit) return hit;
  }

  const col = db.collection('portfolio');
  let result;
  if (!missingCompositeIndexes.has('portfolio')) {
    try {
      let q = col;
      if (queryParams.category && queryParams.category !== 'All') {
        q = q.where('category', '==', queryParams.category);
      }
      q = q.orderBy('sortOrder', 'asc');
      const res = await runPaginatedQuery(q, col, queryParams);
      result = {
        ...res,
        items: res.items
          .filter((item) => item.isActive !== false)
          .map((item) => ({ ...item, slug: item.slug || item.id })),
      };
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      missingCompositeIndexes.add('portfolio');
    }
  }
  if (!result) {
    const { limit } = parseCursorPagination(queryParams);
    const snap = await col.orderBy('sortOrder', 'asc').get();
    const items = snap.docs
      .map(serializeDoc)
      .filter(
        (item) =>
          item.isActive !== false &&
          (!queryParams.category ||
            queryParams.category === 'All' ||
            item.category === queryParams.category)
      )
      .map((item) => ({ ...item, slug: item.slug || item.id }))
      .slice(0, limit);
    result = { items, pagination: { limit, hasMore: false, nextCursor: null } };
  }
  if (canCache) setCached(cacheKey, result);
  return result;
}

export async function getPortfolioBySlug(slug) {
  const cacheKey = `portfolio-item:${slug}`;
  const hit = getCached(cacheKey);
  if (hit) return hit;

  const byIdSnap = await db.doc(`portfolio/${slug}`).get();
  if (byIdSnap.exists && byIdSnap.data()?.isActive !== false) {
    const docData = serializeDoc(byIdSnap);
    const out = { ...docData, slug: docData.slug || docData.id };
    setCached(cacheKey, out);
    return out;
  }
  const bySlugQuery = await db.collection('portfolio').where('slug', '==', slug).limit(1).get();
  if (!bySlugQuery.empty) {
    const snap = bySlugQuery.docs[0];
    if (snap.data()?.isActive !== false) {
      const docData = serializeDoc(snap);
      const out = { ...docData, slug: docData.slug || docData.id };
      setCached(cacheKey, out);
      return out;
    }
  }
  throw new AppError('Portfolio item not found', 404, 'PORTFOLIO_NOT_FOUND');
}

export async function listApprovedReviews(queryParams) {
  const canCache = !queryParams?.cursor;
  const cacheKey = `reviews:${queryParams?.limit || 12}`;
  if (canCache) {
    const hit = getCached(cacheKey);
    if (hit) return hit;
  }

  const col = db.collection('reviews');
  const baseApproved = col.where('isApproved', '==', true);
  const ordered = baseApproved.orderBy('createdAt', 'desc');
  let result;

  if (!missingCompositeIndexes.has('reviews')) {
    try {
      const [paginated, aggSnap] = await Promise.all([
        runPaginatedQuery(ordered, col, queryParams),
        baseApproved
          .aggregate({
            total: AggregateField.count(),
            averageRating: AggregateField.average('rating'),
          })
          .get(),
      ]);

      const aggData = aggSnap.data();
      const total = Number(aggData.total || 0);
      const averageRating = aggData.averageRating
        ? Math.round(Number(aggData.averageRating) * 10) / 10
        : 0;

      result = {
        items: paginated.items,
        summary: { total, averageRating },
        pagination: paginated.pagination,
      };
    } catch (err) {
      if (!isMissingIndexError(err)) throw err;
      missingCompositeIndexes.add('reviews');
    }
  }

  if (!result) {
    const { limit } = parseCursorPagination(queryParams);
    const snap = await baseApproved.get();
    const allApproved = snap.docs
      .map(serializeDoc)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const total = allApproved.length;
    const averageRating =
      total > 0
        ? Math.round(
            (allApproved.reduce((sum, r) => sum + Number(r.rating || 0), 0) / total) * 10
          ) / 10
        : 0;

    result = {
      items: allApproved.slice(0, limit),
      summary: { total, averageRating },
      pagination: { limit, hasMore: total > limit, nextCursor: null },
    };
  }

  if (canCache) setCached(cacheKey, result);
  return result;
}

export async function saveContactMessage({ name, email, phone, message }) {
  const ref = db.collection('contactMessages').doc();
  await ref.set({
    name,
    email,
    phone,
    message,
    status: 'new',
    adminNote: '',
    createdAt: FieldValue.serverTimestamp(),
  });

  notifyAdmins({
    type: 'new_contact',
    title: `New Inquiry: ${name}`,
    body: `${phone} • ${email} — ${String(message).slice(0, 90)}`,
    link: '/admin?tab=inquiries',
  }).catch((err) => {
    console.warn('[contact] Admin notification failed:', err.message);
  });

  return { id: ref.id };
}

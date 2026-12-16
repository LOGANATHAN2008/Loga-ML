import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit as fsLimit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  DEFAULT_FAQS,
  DEFAULT_PACKAGES,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
} from '../data/catalogDefaults';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const CATALOG_CACHE_KEY = 'lml_catalog_cache_v1';
const CATALOG_CHANNEL_NAME = 'lml_catalog_sync_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

const memoryCache = new Map();
const inflightRequests = new Map();
let persistedCacheLoaded = false;

function ensurePersistedCacheLoaded() {
  if (persistedCacheLoaded || typeof window === 'undefined') return;
  persistedCacheLoaded = true;
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [key, entry] of Object.entries(parsed)) {
        if (entry && typeof entry === 'object' && 'data' in entry) {
          memoryCache.set(key, entry);
        }
      }
    }
  } catch {
    // ignore storage read errors
  }
}

function savePersistedCache() {
  if (typeof window === 'undefined') return;
  try {
    const out = {};
    for (const [key, entry] of memoryCache.entries()) {
      out[key] = entry;
    }
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(out));
  } catch {
    // ignore storage quota errors
  }
}

function getCacheEntry(key) {
  ensurePersistedCacheLoaded();
  return memoryCache.get(key) || null;
}

function setCacheEntry(key, value) {
  ensurePersistedCacheLoaded();
  memoryCache.set(key, { ...value, savedAt: Date.now() });
  savePersistedCache();
}

export function invalidatePublicCatalogCache(targetKey = null) {
  ensurePersistedCacheLoaded();
  if (targetKey) {
    memoryCache.delete(targetKey);
  } else {
    memoryCache.clear();
  }
  savePersistedCache();
  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CATALOG_CHANNEL_NAME);
      ch.postMessage({ targetKey: targetKey || 'all', at: Date.now() });
      ch.close();
    } catch {
      // ignore broadcast errors
    }
  }
}

export function subscribeCatalogChanges(onInvalidate) {
  if (typeof window === 'undefined') return () => {};
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      ch = new BroadcastChannel(CATALOG_CHANNEL_NAME);
      ch.onmessage = (e) => {
        const key = e?.data?.targetKey;
        if (key === 'all') memoryCache.clear();
        else if (key) memoryCache.delete(key);
        onInvalidate?.(key);
      };
    } catch {
      // ignore
    }
  }
  const onStorage = (e) => {
    if (e.key === CATALOG_CACHE_KEY) {
      persistedCacheLoaded = false;
      memoryCache.clear();
      ensurePersistedCacheLoaded();
      onInvalidate?.('all');
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    if (ch) ch.close();
    window.removeEventListener('storage', onStorage);
  };
}

function isFresh(entry) {
  return Boolean(entry && Date.now() - (entry.savedAt || 0) < CACHE_TTL_MS);
}

function normalizeFsDoc(snap) {
  const data = snap.data() || {};
  const normalized = {};
  for (const [k, v] of Object.entries(data)) {
    normalized[k] = v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v;
  }
  return { id: snap.id, ...normalized };
}

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { token, headers = {}, timeoutMs, ...options } = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const effectiveTimeout = timeoutMs ?? (method === 'GET' ? 6000 : 20000);
  const controller = new AbortController();
  const timer =
    typeof window !== 'undefined' && !options.signal
      ? window.setTimeout(() => controller.abort(), effectiveTimeout)
      : null;

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: options.signal || controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...options,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.ok === false) {
      const errInfo = payload?.error || {};
      throw new ApiError(
        errInfo.message || `Request failed (${response.status})`,
        response.status,
        errInfo.code || 'REQUEST_FAILED',
        errInfo.details || null
      );
    }

    return payload;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out.', 408, 'TIMEOUT');
    }
    throw err;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

async function dedupeInflight(key, fetcher) {
  if (inflightRequests.has(key)) return inflightRequests.get(key);
  const p = Promise.resolve()
    .then(fetcher)
    .finally(() => {
      inflightRequests.delete(key);
    });
  inflightRequests.set(key, p);
  return p;
}

async function fetchCollectionWithFallback(cacheKey, apiPath, fsCollectionName, fallbackItems, opts = {}) {
  const { orderByField = 'sortOrder', orderDir = 'asc', activeOnly = true } = opts;

  return dedupeInflight(cacheKey, async () => {
    try {
      const res = await request(apiPath, { timeoutMs: 4500 });
      const items = Array.isArray(res?.data) ? res.data : fallbackItems;
      setCacheEntry(cacheKey, { data: items });
      return { ok: true, data: items, pagination: res?.pagination || { hasMore: false } };
    } catch {
      try {
        const snap = await getDocs(
          query(collection(db, fsCollectionName), orderBy(orderByField, orderDir), fsLimit(50))
        );
        let items = snap.docs.map(normalizeFsDoc);
        if (activeOnly) {
          items = items.filter((item) => item.isActive !== false);
        }
        if (items.length > 0) {
          setCacheEntry(cacheKey, { data: items });
          return { ok: true, data: items, pagination: { hasMore: false } };
        }
      } catch {
        // Fall through cleanly to cached/default data
      }
      const cached = getCacheEntry(cacheKey)?.data;
      const items = Array.isArray(cached) && cached.length > 0 ? cached : fallbackItems;
      return { ok: true, data: items, pagination: { hasMore: false } };
    }
  });
}

// Instant synchronous catalog readers for 0ms first paint
export function getInitialServices(limit = 50) {
  const cached = getCacheEntry('services')?.data;
  const list = Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_SERVICES;
  return list.slice(0, limit);
}

export function getInitialPackages(limit = 20) {
  const cached = getCacheEntry('packages')?.data;
  const list = Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_PACKAGES;
  return list.slice(0, limit);
}

export function getInitialFaqs(limit = 50) {
  const cached = getCacheEntry('faqs')?.data;
  const list = Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_FAQS;
  return list.slice(0, limit);
}

export function getInitialPortfolio(limit = 30) {
  const cached = getCacheEntry('portfolio')?.data;
  if (Array.isArray(cached) && cached.length > 0) {
    const bySlug = new Map(cached.map((item) => [item.slug || item.id, item]));
    DEFAULT_PORTFOLIO.forEach((item) => {
      const key = item.slug || item.id;
      if (item.isActive !== false && !bySlug.has(key)) {
        bySlug.set(key, item);
      }
    });
    return Array.from(bySlug.values()).slice(0, limit);
  }
  return DEFAULT_PORTFOLIO.slice(0, limit);
}

export function getInitialReviews() {
  const cached = getCacheEntry('reviews');
  return {
    items: Array.isArray(cached?.data) ? cached.data : [],
    summary: cached?.summary || { total: 0, averageRating: 0 },
    hasCached: Boolean(cached),
  };
}

export function getInitialServiceBySlug(slug) {
  if (!slug) return null;
  const list = getInitialServices(50);
  return list.find((s) => (s.slug || s.id) === slug) || null;
}

export function getInitialPackageBySlug(slug) {
  if (!slug) return null;
  const list = getInitialPackages(20);
  return list.find((p) => (p.slug || p.id) === slug) || null;
}

export function getInitialPortfolioBySlug(slug) {
  if (!slug) return null;
  const list = getInitialPortfolio(30);
  return list.find((p) => (p.slug || p.id) === slug) || null;
}

// Public API (fast SWR cache + Firestore fallback + background sync)
export async function fetchServices({ limit = 20, cursor = '' } = {}) {
  if (cursor) {
    return request(`/services?${new URLSearchParams({ limit: String(limit), cursor })}`);
  }
  const cached = getCacheEntry('services');
  if (isFresh(cached) && Array.isArray(cached.data)) {
    return { ok: true, data: cached.data.slice(0, limit), pagination: { hasMore: cached.data.length > limit } };
  }
  const res = await fetchCollectionWithFallback(
    'services',
    '/services?limit=50',
    'services',
    DEFAULT_SERVICES
  );
  return { ...res, data: res.data.slice(0, limit) };
}

export async function fetchServiceBySlug(slug) {
  const cachedItem = getInitialServiceBySlug(slug);
  const cachedEntry = getCacheEntry('services');
  if (isFresh(cachedEntry) && cachedItem) {
    return { ok: true, data: cachedItem };
  }
  try {
    const res = await request(`/services/${encodeURIComponent(slug)}`, { timeoutMs: 4500 });
    return res;
  } catch (err) {
    try {
      const snap = await getDoc(doc(db, 'services', slug));
      if (snap.exists() && snap.data()?.isActive !== false) {
        return { ok: true, data: normalizeFsDoc(snap) };
      }
    } catch {
      // ignore Firestore fallback failure
    }
    if (cachedItem) return { ok: true, data: cachedItem };
    const defaultFallback = DEFAULT_PORTFOLIO.find(
      (p) => (p.slug || p.id) === slug && p.isActive !== false
    );
    if (defaultFallback) return { ok: true, data: defaultFallback };
    throw err;
  }
}

export async function fetchPackages({ limit = 20, cursor = '' } = {}) {
  if (cursor) {
    return request(`/packages?${new URLSearchParams({ limit: String(limit), cursor })}`);
  }
  const cached = getCacheEntry('packages');
  if (isFresh(cached) && Array.isArray(cached.data)) {
    return { ok: true, data: cached.data.slice(0, limit), pagination: { hasMore: cached.data.length > limit } };
  }
  const res = await fetchCollectionWithFallback(
    'packages',
    '/packages?limit=20',
    'packages',
    DEFAULT_PACKAGES
  );
  return { ...res, data: res.data.slice(0, limit) };
}

export async function fetchPackageBySlug(slug) {
  const cachedItem = getInitialPackageBySlug(slug);
  const cachedEntry = getCacheEntry('packages');
  if (isFresh(cachedEntry) && cachedItem) {
    return { ok: true, data: cachedItem };
  }
  try {
    const res = await request(`/packages/${encodeURIComponent(slug)}`, { timeoutMs: 4500 });
    return res;
  } catch (err) {
    try {
      const snap = await getDoc(doc(db, 'packages', slug));
      if (snap.exists() && snap.data()?.isActive !== false) {
        return { ok: true, data: normalizeFsDoc(snap) };
      }
    } catch {
      // ignore Firestore fallback failure
    }
    if (cachedItem) return { ok: true, data: cachedItem };
    const defaultFallback = DEFAULT_PORTFOLIO.find(
      (p) => (p.slug || p.id) === slug && p.isActive !== false
    );
    if (defaultFallback) return { ok: true, data: defaultFallback };
    throw err;
  }
}

export async function fetchFaqs({ limit = 20, cursor = '' } = {}) {
  if (cursor) {
    return request(`/faqs?${new URLSearchParams({ limit: String(limit), cursor })}`);
  }
  const cached = getCacheEntry('faqs');
  if (isFresh(cached) && Array.isArray(cached.data)) {
    return { ok: true, data: cached.data.slice(0, limit), pagination: { hasMore: cached.data.length > limit } };
  }
  const res = await fetchCollectionWithFallback(
    'faqs',
    '/faqs?limit=50',
    'faqs',
    DEFAULT_FAQS,
    { activeOnly: false }
  );
  return { ...res, data: res.data.slice(0, limit) };
}

export async function fetchPortfolio({ limit = 20, cursor = '', category = '' } = {}) {
  if (cursor || (category && category !== 'All')) {
    const q = new URLSearchParams({ limit: String(limit) });
    if (cursor) q.set('cursor', cursor);
    if (category && category !== 'All') q.set('category', category);
    return request(`/portfolio?${q}`);
  }
  const cached = getCacheEntry('portfolio');
  if (isFresh(cached) && Array.isArray(cached.data)) {
    return { ok: true, data: cached.data.slice(0, limit), pagination: { hasMore: cached.data.length > limit } };
  }
  const res = await fetchCollectionWithFallback(
    'portfolio',
    '/portfolio?limit=30',
    'portfolio',
    DEFAULT_PORTFOLIO
  );
  return { ...res, data: res.data.slice(0, limit) };
}

export async function fetchPortfolioBySlug(slug) {
  const cachedItem = getInitialPortfolioBySlug(slug);
  const cachedEntry = getCacheEntry('portfolio');
  if (isFresh(cachedEntry) && cachedItem) {
    return { ok: true, data: cachedItem };
  }
  try {
    const res = await request(`/portfolio/${encodeURIComponent(slug)}`, { timeoutMs: 4500 });
    return res;
  } catch (err) {
    try {
      const snap = await getDoc(doc(db, 'portfolio', slug));
      if (snap.exists() && snap.data()?.isActive !== false) {
        return { ok: true, data: normalizeFsDoc(snap) };
      }
    } catch {
      // ignore
    }
    if (cachedItem) return { ok: true, data: cachedItem };
    const defaultFallback = DEFAULT_PORTFOLIO.find(
      (p) => (p.slug || p.id) === slug && p.isActive !== false
    );
    if (defaultFallback) return { ok: true, data: defaultFallback };
    throw err;
  }
}

export async function fetchReviews({ limit = 12, cursor = '' } = {}) {
  if (cursor) {
    return request(`/reviews?${new URLSearchParams({ limit: String(limit), cursor })}`);
  }
  const cached = getCacheEntry('reviews');
  if (isFresh(cached) && Array.isArray(cached.data)) {
    return {
      ok: true,
      data: cached.data.slice(0, limit),
      summary: cached.summary || { total: 0, averageRating: 0 },
      pagination: { hasMore: cached.data.length > limit },
    };
  }

  return dedupeInflight('reviews', async () => {
    try {
      const res = await request(`/reviews?limit=${Math.max(limit, 24)}`, { timeoutMs: 4500 });
      const items = Array.isArray(res?.data) ? res.data : [];
      const summary = res?.summary || { total: 0, averageRating: 0 };
      setCacheEntry('reviews', { data: items, summary });
      return { ok: true, data: items.slice(0, limit), summary, pagination: { hasMore: items.length > limit } };
    } catch {
      try {
        const snap = await getDocs(
          query(collection(db, 'reviews'), where('isApproved', '==', true), fsLimit(24))
        );
        const items = snap.docs
          .map(normalizeFsDoc)
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        const total = items.length;
        const averageRating =
          total > 0
            ? Math.round((items.reduce((s, r) => s + Number(r.rating || 0), 0) / total) * 10) / 10
            : 0;
        const summary = { total, averageRating };
        setCacheEntry('reviews', { data: items, summary });
        return { ok: true, data: items.slice(0, limit), summary, pagination: { hasMore: false } };
      } catch {
        return {
          ok: true,
          data: (cached?.data || []).slice(0, limit),
          summary: cached?.summary || { total: 0, averageRating: 0 },
          pagination: { hasMore: false },
        };
      }
    }
  });
}

export async function submitContactMessage(data) {
  try {
    return await request('/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  } catch (err) {
    // Only fall back to direct Firestore write on server/network unavailability (not validation errors)
    if (err?.status >= 400 && err?.status < 500 && err?.status !== 408) {
      throw err;
    }
    if (data?.website && data.website.trim().length > 0) {
      return { ok: true };
    }
    const created = await addDoc(collection(db, 'contactMessages'), {
      name: String(data?.name || '').trim(),
      email: String(data?.email || '').trim(),
      phone: String(data?.phone || '').trim(),
      message: String(data?.message || '').trim(),
      status: 'new',
      adminNote: '',
      createdAt: serverTimestamp(),
    });
    return { ok: true, data: { id: created.id } };
  }
}

// Auth
export function syncAuthUser(payload, token) {
  return request('/auth/sync', {
    method: 'POST',
    token,
    body: JSON.stringify(payload || {}),
  });
}

export function applyReferralCodeApi(referralCode, token) {
  return request('/auth/referral', {
    method: 'POST',
    token,
    body: JSON.stringify({ referralCode }),
  });
}

// Slots & Bookings
export function fetchAvailableSlots(date) {
  return request(`/slots?date=${encodeURIComponent(date)}`);
}

export function createBooking(payload, token = null) {
  return request('/bookings', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchBooking(bookingId, token = null) {
  return request(`/bookings/${encodeURIComponent(bookingId)}`, { token });
}

export function cancelBooking(bookingId, reason, token) {
  return request(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
    method: 'POST',
    token,
    body: JSON.stringify({ reason }),
  });
}

// Coupons, Orders & Payments
export function validateCoupon(payload, token) {
  return request('/coupons/validate', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function createOrder(payload, token) {
  return request('/orders', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function verifyPayment(payload, token) {
  return request('/payments/verify', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function getSampleInvoicePdfUrl({ packageSlug = 'standard', download = false } = {}) {
  const q = new URLSearchParams({ package: packageSlug });
  if (download) q.set('download', '1');
  return `${API_BASE}/sample-invoice.pdf?${q}`;
}

export async function downloadSampleInvoicePdf({ packageSlug = 'standard' } = {}) {
  const response = await fetch(getSampleInvoicePdfUrl({ packageSlug, download: true }));
  if (!response.ok) {
    throw new Error('Unable to download sample invoice PDF.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `LogaML-Sample-Invoice-${packageSlug}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadInvoicePdf(orderCode, token) {
  const response = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderCode)}/invoice.pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error('Unable to download invoice PDF.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `LogaML-Invoice-${orderCode}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Cloudinary Signed Uploads, Direct Fallback & Private File Access
export function requestUploadSignature(payload, token) {
  return request('/uploads/signature', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function confirmSignedUpload(payload, token) {
  return request('/uploads/confirm', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function uploadDirectFile(payload, token) {
  return request('/uploads/direct', {
    method: 'POST',
    token,
    timeoutMs: 30000,
    body: JSON.stringify(payload),
  });
}

export function attachProjectDocumentLink(payload, token) {
  return request('/uploads/link', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function getPrivateFileDownloadUrl(projectId, fileId, token) {
  return request(`/files/${encodeURIComponent(projectId)}/${encodeURIComponent(fileId)}/download`, {
    token,
  });
}

export function deleteProjectFile(projectId, fileId, token) {
  return request(`/files/${encodeURIComponent(projectId)}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    token,
  });
}

// Project Management & Stage Updates (Developer / Admin)
export function fetchDeveloperProjects(scope = 'assigned', token) {
  const q = new URLSearchParams({ scope });
  return request(`/projects?${q}`, { token });
}

export function fetchDeveloperActivities(scope = 'assigned', limit = 20, token) {
  const q = new URLSearchParams({ scope, limit: String(limit) });
  return request(`/projects/activities?${q}`, { token });
}

export function createDeveloperProject(payload, token) {
  return request('/projects', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function updateProjectDetails(projectId, payload, token) {
  return request(`/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function updateProjectStage(projectId, payload, token) {
  return request(`/projects/${encodeURIComponent(projectId)}/stage`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

// Admin API
export function fetchAdminAnalytics(token) {
  return request('/admin/analytics', { token });
}

export function fetchAdminUsers(params, token) {
  const q = new URLSearchParams(params || {});
  return request(`/admin/users?${q}`, { token });
}

export function toggleUserActive(uid, isActive, token) {
  return request(`/admin/users/${encodeURIComponent(uid)}/active`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isActive }),
  });
}

export function fetchAdminCollection(resource, params, token) {
  const q = new URLSearchParams(params || {});
  return request(`/admin/${resource}?${q}`, { token });
}

export function createAdminProject(payload, token) {
  return request('/admin/projects', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteAdminProject(projectId, token) {
  return request(`/admin/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    token,
  });
}

export function assignProjectDeveloper(projectId, developerId, token) {
  return request(`/admin/projects/${encodeURIComponent(projectId)}/assign`, {
    method: 'POST',
    token,
    body: JSON.stringify({ developerId }),
  });
}

export function approveProjectRequirements(projectId, message, token) {
  return request(`/admin/projects/${encodeURIComponent(projectId)}/approve`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ message }),
  });
}

export async function updateAdminReview(reviewId, isApproved, token) {
  const res = await request(`/admin/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isApproved }),
  });
  invalidatePublicCatalogCache('reviews');
  return res;
}

export function updateAdminBookingStatus(bookingId, status, token) {
  return request(`/admin/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
}

export function saveAdminAvailability(payload, token) {
  return request('/admin/settings/availability', {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export async function upsertAdminItem(resource, payload, token, id = null) {
  const path = id ? `/admin/${resource}/${encodeURIComponent(id)}` : `/admin/${resource}`;
  const res = await request(path, {
    method: id ? 'PUT' : 'POST',
    token,
    body: JSON.stringify(payload),
  });
  if (['services', 'packages', 'faqs', 'portfolio'].includes(resource)) {
    invalidatePublicCatalogCache(resource);
  }
  return res;
}

export async function deleteAdminItem(resource, id, token) {
  const res = await request(`/admin/${resource}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
  if (['services', 'packages', 'faqs', 'portfolio'].includes(resource)) {
    invalidatePublicCatalogCache(resource);
  }
  return res;
}

export function refundAdminOrder(orderCode, token) {
  return request(`/admin/orders/${encodeURIComponent(orderCode)}/refund`, {
    method: 'POST',
    token,
  });
}

export function rebuildAdminSitemap(token) {
  return request('/admin/sitemap/rebuild', {
    method: 'POST',
    token,
  });
}

export function updateUserRole(uid, payload, token) {
  const body = typeof payload === 'string' ? { role: payload } : payload;
  return request(`/admin/users/${encodeURIComponent(uid)}/role`, {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
}

export function fetchAdminSettingsDoc(docId, token) {
  return request(`/admin/settings/${encodeURIComponent(docId)}`, { token });
}

export function saveAdminSettingsDoc(docId, payload, token) {
  return request(`/admin/settings/${encodeURIComponent(docId)}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export function resetAdminSettingsDoc(docId, token) {
  return request(`/admin/settings/${encodeURIComponent(docId)}/reset`, {
    method: 'POST',
    token,
  });
}

export function fetchAdminSettingsHistory(docId, token) {
  return request(`/admin/settings/${encodeURIComponent(docId)}/history`, { token });
}

export function restoreAdminSettingsVersion(docId, historyId, token) {
  return request(
    `/admin/settings/${encodeURIComponent(docId)}/restore/${encodeURIComponent(historyId)}`,
    {
      method: 'POST',
      token,
    }
  );
}

export function fetchAdminAuditLogs(params, token) {
  const q = new URLSearchParams(params || {});
  return request(`/admin/audit-logs?${q}`, { token });
}

export function fetchAdminIntegrationsStatus(token) {
  return request('/admin/integrations/status', { token });
}

export function acceptLegalTermsApi(payload, token) {
  return request('/auth/legal', {
    method: 'POST',
    token,
    body: JSON.stringify(payload || {}),
  });
}

export function exportMyData(token) {
  return request('/auth/export-data', {
    token,
  });
}

export function deleteMyAccount(confirmation, token) {
  return request('/auth/account', {
    method: 'DELETE',
    token,
    body: JSON.stringify({ confirmation }),
  });
}

export function requestOrderCancellation(orderCode, reason, token) {
  return request(`/orders/${encodeURIComponent(orderCode)}/cancel-request`, {
    method: 'POST',
    token,
    body: JSON.stringify({ reason }),
  });
}

// Admin Custom Invoices & Order Share PDFs
export function fetchAdminInvoices(params, token) {
  const q = new URLSearchParams(params || {});
  return request(`/admin/invoices?${q}`, { token });
}

export function createAdminInvoice(payload, token) {
  return request('/admin/invoices', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function updateAdminInvoice(invoiceNumber, payload, token) {
  return request(`/admin/invoices/${encodeURIComponent(invoiceNumber)}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteAdminInvoice(invoiceNumber, token) {
  return request(`/admin/invoices/${encodeURIComponent(invoiceNumber)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchAdminInquiries(params, token) {
  const q = new URLSearchParams(params || {});
  return request(`/admin/inquiries?${q}`, { token });
}

export function updateAdminInquiry(inquiryId, payload, token) {
  return request(`/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteAdminInquiry(inquiryId, token) {
  return request(`/admin/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchAdminPackages(token) {
  return request('/admin/packages', { token });
}

export async function setFeaturedPackageApi(slug, token) {
  const res = await request(`/admin/packages/${encodeURIComponent(slug)}/featured`, {
    method: 'POST',
    token,
  });
  invalidatePublicCatalogCache('packages');
  return res;
}

export function fetchAdminPayments(token) {
  return request('/admin/payments', { token });
}

export function sendOrderReminderApi(orderCode, payload, token) {
  return request(`/admin/orders/${encodeURIComponent(orderCode)}/reminder`, {
    method: 'POST',
    token,
    body: JSON.stringify(payload || {}),
  });
}

export function runSmartNotificationChecksApi(token) {
  return request('/admin/notifications/run-smart-checks', {
    method: 'POST',
    token,
  });
}

export function fetchAdminChatThreads(token) {
  return request('/admin/chat-threads', { token });
}

export function replyAdminChatThreadApi(threadId, payload, token) {
  return request(`/admin/chat-threads/${encodeURIComponent(threadId)}/reply`, {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function sendPublicChatMessage(payload, token = null) {
  return request('/chat/messages', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchPublicChatMessages(threadId) {
  return request(`/chat/messages/${encodeURIComponent(threadId)}`);
}

export function requestProjectRevisionApi(projectId, note, token) {
  return request(`/projects/${encodeURIComponent(projectId)}/revision`, {
    method: 'POST',
    token,
    body: JSON.stringify({ note }),
  });
}

export function generateBookingMeetApi(bookingId, meetLink, token) {
  return request(`/admin/bookings/${encodeURIComponent(bookingId)}/meet`, {
    method: 'POST',
    token,
    body: JSON.stringify({ meetLink: meetLink || '' }),
  });
}

export function ensureOrderShareToken(orderCode, token) {
  return request(`/admin/orders/${encodeURIComponent(orderCode)}/share-token`, {
    method: 'POST',
    token,
  });
}

function resolveAbsoluteApiBase() {
  if (/^https?:\/\//i.test(API_BASE)) return API_BASE;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${API_BASE.startsWith('/') ? '' : '/'}${API_BASE}`;
}

export function getPublicInvoicePdfUrl(invoiceNumber, shareToken, inline = false) {
  const q = new URLSearchParams({ token: shareToken || '' });
  if (inline) q.set('inline', '1');
  return `${resolveAbsoluteApiBase()}/invoices/${encodeURIComponent(invoiceNumber)}/pdf?${q}`;
}

export function getPublicOrderInvoicePdfUrl(orderCode, shareToken, inline = false) {
  const q = new URLSearchParams({ token: shareToken || '' });
  if (inline) q.set('inline', '1');
  return `${resolveAbsoluteApiBase()}/orders/${encodeURIComponent(orderCode)}/shared-invoice.pdf?${q}`;
}

export async function fetchAdminInvoicePdfBlob(invoiceNumber, token) {
  const response = await fetch(
    `${API_BASE}/admin/invoices/${encodeURIComponent(invoiceNumber)}/pdf`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    throw new Error('Unable to generate invoice PDF.');
  }
  return response.blob();
}

export async function fetchOrderInvoicePdfBlob(orderCode, token) {
  const response = await fetch(
    `${API_BASE}/orders/${encodeURIComponent(orderCode)}/invoice.pdf`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.ok) {
    throw new Error('Unable to generate order invoice PDF.');
  }
  return response.blob();
}

export async function downloadAdminInvoicePdf(invoiceNumber, token, { inline = false } = {}) {
  const blob = await fetchAdminInvoicePdfBlob(invoiceNumber, token);
  const url = URL.createObjectURL(blob);
  if (inline) {
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return blob;
  }
  const link = document.createElement('a');
  link.href = url;
  link.download = `LogaML-Invoice-${invoiceNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return blob;
}

export function recordPwaInstallApi(token) {
  return request('/auth/pwa-installed', {
    method: 'POST',
    token,
  });
}

import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { db, FieldValue } from '../config/firebase.js';
import {
  ALL_SETTING_DOC_IDS,
  OWNER_ONLY_SETTING_DOCS,
  PUBLIC_SETTING_DOC_IDS,
  SETTINGS_DEFAULTS,
  deepMergeDefaults,
} from '../data/settingsDefaults.js';
import { AppError } from '../utils/errors.js';
import { serializeDoc } from '../utils/firestore.js';
import { recordAuditLog } from './auditService.js';

let publicSettingsCache = null;
let publicSettingsCachedAt = 0;
const PUBLIC_SETTINGS_TTL_MS = 15 * 1000;

export function clearPublicSettingsCache() {
  publicSettingsCache = null;
  publicSettingsCachedAt = 0;
}

export async function getAllPublicSettings() {
  if (publicSettingsCache && Date.now() - publicSettingsCachedAt < PUBLIC_SETTINGS_TTL_MS) {
    return publicSettingsCache;
  }

  const ids = Array.from(PUBLIC_SETTING_DOC_IDS);
  const refs = ids.map((id) => db.doc(`settings/${id}`));
  const snaps = await db.getAll(...refs);
  const mergedAll = {};

  ids.forEach((docId, idx) => {
    const snap = snaps[idx];
    const stored = snap?.exists ? serializeDoc(snap) : {};
    mergedAll[docId] = deepMergeDefaults(SETTINGS_DEFAULTS[docId] || {}, stored);
  });

  publicSettingsCache = mergedAll;
  publicSettingsCachedAt = Date.now();
  return mergedAll;
}

function assertValidDocId(docId) {
  if (!ALL_SETTING_DOC_IDS.has(docId)) {
    throw new AppError(`Unknown settings document: ${docId}`, 404, 'SETTINGS_NOT_FOUND');
  }
}

export async function getSettingsDoc(docId, user) {
  assertValidDocId(docId);
  if (OWNER_ONLY_SETTING_DOCS.has(docId) && user?.adminRole !== 'owner') {
    throw new AppError('Only owner admins can view these settings.', 403, 'FORBIDDEN_ADMIN_ROLE');
  }

  const snap = await db.doc(`settings/${docId}`).get();
  const stored = snap.exists ? serializeDoc(snap) : {};
  const defaults = SETTINGS_DEFAULTS[docId] || {};
  return deepMergeDefaults(defaults, stored);
}

export async function saveSettingsDoc({ docId, payload, actor, ip = '' }) {
  assertValidDocId(docId);

  if (OWNER_ONLY_SETTING_DOCS.has(docId) && actor?.adminRole !== 'owner') {
    throw new AppError('Only owner admins can update these settings.', 403, 'FORBIDDEN_ADMIN_ROLE');
  }

  const docRef = db.doc(`settings/${docId}`);
  const prevSnap = await docRef.get();
  const defaults = SETTINGS_DEFAULTS[docId] || {};
  const beforeData = prevSnap.exists
    ? deepMergeDefaults(defaults, serializeDoc(prevSnap))
    : defaults;

  const mergedNext = deepMergeDefaults(defaults, payload);
  const { id: _id, updatedAt: _u, updatedBy: _ub, ...cleanPayload } = mergedNext;

  const batch = db.batch();
  batch.set(docRef, {
    ...cleanPayload,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actor?.uid || 'system',
  });

  const historyRef = docRef.collection('history').doc();
  batch.set(historyRef, {
    before: beforeData,
    after: cleanPayload,
    changedBy: actor?.uid || 'system',
    changedByName: actor?.name || actor?.email || 'Admin',
    changedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
  clearPublicSettingsCache();

  await recordAuditLog({
    actor,
    action: 'settings.update',
    target: 'settings',
    targetId: docId,
    details: { keys: Object.keys(cleanPayload) },
    ip,
  });

  return deepMergeDefaults(defaults, serializeDoc(await docRef.get()));
}

export async function resetSettingsDoc({ docId, actor, ip = '' }) {
  assertValidDocId(docId);

  if (OWNER_ONLY_SETTING_DOCS.has(docId) && actor?.adminRole !== 'owner') {
    throw new AppError('Only owner admins can reset these settings.', 403, 'FORBIDDEN_ADMIN_ROLE');
  }

  const defaults = SETTINGS_DEFAULTS[docId];
  if (!defaults) {
    throw new AppError(`No default schema defined for ${docId}.`, 400, 'MISSING_DEFAULTS');
  }

  const docRef = db.doc(`settings/${docId}`);
  const prevSnap = await docRef.get();
  const beforeData = prevSnap.exists ? serializeDoc(prevSnap) : defaults;

  const batch = db.batch();
  batch.set(docRef, {
    ...defaults,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actor?.uid || 'system',
  });

  const historyRef = docRef.collection('history').doc();
  batch.set(historyRef, {
    before: beforeData,
    after: defaults,
    changedBy: actor?.uid || 'system',
    changedByName: actor?.name || actor?.email || 'Admin',
    changedAt: FieldValue.serverTimestamp(),
    note: 'Reset to default',
  });

  await batch.commit();
  clearPublicSettingsCache();

  await recordAuditLog({
    actor,
    action: 'settings.reset',
    target: 'settings',
    targetId: docId,
    ip,
  });

  return deepMergeDefaults(defaults, serializeDoc(await docRef.get()));
}

export async function listSettingsHistory(docId, user) {
  assertValidDocId(docId);
  if (OWNER_ONLY_SETTING_DOCS.has(docId) && user?.adminRole !== 'owner') {
    throw new AppError('Only owner admins can view this history.', 403, 'FORBIDDEN_ADMIN_ROLE');
  }

  const snap = await db
    .collection(`settings/${docId}/history`)
    .orderBy('changedAt', 'desc')
    .limit(30)
    .get();

  return snap.docs.map(serializeDoc);
}

export async function restoreSettingsVersion({ docId, historyId, actor, ip = '' }) {
  assertValidDocId(docId);
  if (OWNER_ONLY_SETTING_DOCS.has(docId) && actor?.adminRole !== 'owner') {
    throw new AppError('Only owner admins can restore this settings version.', 403, 'FORBIDDEN_ADMIN_ROLE');
  }

  const docRef = db.doc(`settings/${docId}`);
  const historyRef = docRef.collection('history').doc(historyId);
  const [currSnap, targetSnap] = await Promise.all([docRef.get(), historyRef.get()]);

  if (!targetSnap.exists) {
    throw new AppError('Settings history version not found.', 404, 'HISTORY_NOT_FOUND');
  }

  const versionData = targetSnap.data();
  const restoredPayload = versionData.after || versionData.before || SETTINGS_DEFAULTS[docId];
  const { id: _id, updatedAt: _u, updatedBy: _ub, ...cleanPayload } = restoredPayload || {};

  const batch = db.batch();
  batch.set(docRef, {
    ...cleanPayload,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actor?.uid || 'system',
  });

  const newHistoryRef = docRef.collection('history').doc();
  batch.set(newHistoryRef, {
    before: currSnap.exists ? serializeDoc(currSnap) : SETTINGS_DEFAULTS[docId],
    after: cleanPayload,
    changedBy: actor?.uid || 'system',
    changedByName: actor?.name || actor?.email || 'Admin',
    changedAt: FieldValue.serverTimestamp(),
    note: `Restored version ${historyId}`,
  });

  await batch.commit();
  clearPublicSettingsCache();

  await recordAuditLog({
    actor,
    action: 'settings.restore',
    target: 'settings',
    targetId: docId,
    details: { historyId },
    ip,
  });

  const defaults = SETTINGS_DEFAULTS[docId] || {};
  return deepMergeDefaults(defaults, serializeDoc(await docRef.get()));
}

export function getIntegrationsStatus() {
  return {
    razorpay: {
      configured: Boolean(env.razorpay.keyId && env.razorpay.keySecret),
      webhookConfigured: Boolean(env.razorpay.webhookSecret),
      keyIdPrefix: env.razorpay.keyId ? `${env.razorpay.keyId.slice(0, 8)}...` : '',
    },
    cloudinary: {
      configured: isCloudinaryConfigured(),
      cloudName: env.cloudinary.cloudName || '',
      folderRoot: 'logaml',
    },
    email: {
      smtpConfigured: Boolean(env.mail.smtpUser && env.mail.smtpPass && env.mail.smtpHost),
      resendConfigured: Boolean(env.mail.resendApiKey),
      emailjsConfigured: Boolean(
        env.emailjs.serviceId && env.emailjs.publicKey && env.emailjs.privateKey
      ),
    },
    googleCalendar: {
      configured: Boolean(
        env.google.clientId && env.google.clientSecret && env.google.refreshToken
      ),
    },
    deployHook: {
      configured: Boolean(env.vercelDeployHookUrl),
    },
    siteUrl: env.siteUrl,
  };
}

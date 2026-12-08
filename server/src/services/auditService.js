import { db, FieldValue } from '../config/firebase.js';
import { runPaginatedQuery, serializeDoc } from '../utils/firestore.js';

export async function recordAuditLog({
  actor,
  action,
  target,
  targetId = '',
  details = null,
  ip = '',
}) {
  try {
    await db.collection('auditLogs').add({
      actorId: actor?.uid || 'system',
      actorName: actor?.name || actor?.email || 'System',
      actorRole: actor?.adminRole || actor?.role || 'system',
      action,
      target,
      targetId: String(targetId || ''),
      details,
      ip: String(ip || ''),
      at: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.warn('[audit] Failed to record audit log:', err.message);
  }
}

export async function listAuditLogs(queryParams = {}) {
  const col = db.collection('auditLogs');
  try {
    let q = col;
    if (queryParams.action) {
      q = q.where('action', '==', queryParams.action);
    }
    if (queryParams.actorId) {
      q = q.where('actorId', '==', queryParams.actorId);
    }
    q = q.orderBy('at', 'desc');
    return await runPaginatedQuery(q, col, { ...queryParams, limit: queryParams.limit || 50 });
  } catch (err) {
    if (!/requires an index|FAILED_PRECONDITION/i.test(err?.message || '') && err?.code !== 9) {
      throw err;
    }
    const snap = await col.orderBy('at', 'desc').limit(100).get();
    const items = snap.docs
      .map(serializeDoc)
      .filter((item) => {
        if (queryParams.action && item.action !== queryParams.action) return false;
        if (queryParams.actorId && item.actorId !== queryParams.actorId) return false;
        return true;
      });
    return { items, pagination: { limit: 50, hasMore: false, nextCursor: null } };
  }
}

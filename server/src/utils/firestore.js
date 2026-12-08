import { Timestamp } from '../config/firebase.js';

function convertValue(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Timestamp || typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(convertValue);
  }
  if (typeof value === 'object' && value.constructor === Object) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = convertValue(v);
    }
    return out;
  }
  return value;
}

export function serializeDoc(docSnap) {
  if (!docSnap || !docSnap.exists) return null;
  const data = docSnap.data() || {};
  return {
    id: docSnap.id,
    ...convertValue(data),
  };
}

export function serializeDocs(snapshot) {
  return snapshot.docs.map(serializeDoc);
}

export function parseCursorPagination(query = {}) {
  const rawLimit = Number.parseInt(query.limit, 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(50, Math.max(1, rawLimit))
    : 20;
  const cursor = typeof query.cursor === 'string' && query.cursor.trim()
    ? query.cursor.trim()
    : null;
  return { limit, cursor };
}

export async function runPaginatedQuery(baseQuery, collectionRef, queryParams = {}) {
  const { limit, cursor } = parseCursorPagination(queryParams);
  let q = baseQuery;

  if (cursor) {
    const cursorSnap = await collectionRef.doc(cursor).get();
    if (cursorSnap.exists) {
      q = q.startAfter(cursorSnap);
    }
  }

  const snap = await q.limit(limit + 1).get();
  const hasMore = snap.docs.length > limit;
  const docs = hasMore ? snap.docs.slice(0, limit) : snap.docs;
  const nextCursor = hasMore && docs.length ? docs[docs.length - 1].id : null;

  return {
    items: docs.map(serializeDoc),
    pagination: {
      limit,
      hasMore,
      nextCursor,
    },
  };
}

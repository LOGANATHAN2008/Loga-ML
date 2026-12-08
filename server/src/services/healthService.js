import { env } from '../config/env.js';
import { db } from '../config/firebase.js';

export async function getSystemHealth() {
  const timestampUtc = new Date().toISOString();
  try {
    await db.collection('services').limit(1).get();
    return {
      ok: true,
      status: 'ok',
      service: 'loga-ml-api',
      database: 'firestore',
      useEmulators: env.useEmulators,
      timestampUtc,
    };
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      service: 'loga-ml-api',
      database: 'firestore-unreachable',
      error: err.message,
      timestampUtc,
    };
  }
}

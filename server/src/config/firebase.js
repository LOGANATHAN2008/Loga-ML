import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { AggregateField, FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

if (env.useEmulators) {
  process.env.FIRESTORE_EMULATOR_HOST =
    process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST =
    process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
}

function loadServiceAccount() {
  if (env.firebaseServiceAccount) {
    const trimmed = env.firebaseServiceAccount.trim();
    const jsonStr = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed, 'base64').toString('utf8');
    return JSON.parse(jsonStr);
  }

  if (env.firebaseServiceAccountPath) {
    const resolved = path.isAbsolute(env.firebaseServiceAccountPath)
      ? env.firebaseServiceAccountPath
      : path.resolve(serverRoot, env.firebaseServiceAccountPath);
    if (fs.existsSync(resolved)) {
      return JSON.parse(fs.readFileSync(resolved, 'utf8'));
    }
  }

  // Auto-detect downloaded *firebase-adminsdk*.json key in server/ or repo root
  for (const dir of [serverRoot, path.resolve(serverRoot, '..')]) {
    const adminSdkFile = fs
      .readdirSync(dir)
      .find((name) => name.includes('firebase-adminsdk') && name.endsWith('.json'));

    if (adminSdkFile) {
      return JSON.parse(fs.readFileSync(path.join(dir, adminSdkFile), 'utf8'));
    }
  }

  if (!env.useEmulators) {
    throw new Error(
      `Firebase Admin key not found. Download your private key JSON from Firebase Console (Project Settings -> Service accounts -> Generate new private key) and place it in ${serverRoot}\\serviceAccountKey.json`
    );
  }

  return null;
}

if (getApps().length === 0) {
  const serviceAccount = loadServiceAccount();
  if (serviceAccount) {
    initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || env.firebaseProjectId,
    });
  } else {
    initializeApp({
      projectId: env.firebaseProjectId,
    });
  }
}

export const adminAuth = getAuth();
export const db = getFirestore();
export { AggregateField, FieldValue, Timestamp };

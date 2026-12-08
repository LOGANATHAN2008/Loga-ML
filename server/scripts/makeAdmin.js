import crypto from 'crypto';
import { adminAuth, db, FieldValue } from '../config/firebase.js';

const VALID_ADMIN_ROLES = new Set(['owner', 'manager', 'support']);

async function makeAdmin() {
  const email = process.argv[2];
  const requestedAdminRole = (process.argv[3] || 'owner').toLowerCase();
  const adminRole = VALID_ADMIN_ROLES.has(requestedAdminRole) ? requestedAdminRole : 'owner';

  if (!email) {
    console.error('Usage: node scripts/makeAdmin.js <email> [owner|manager|support]');
    process.exit(1);
  }

  const userRecord = await adminAuth.getUserByEmail(email.trim());
  await adminAuth.setCustomUserClaims(userRecord.uid, { role: 'admin', adminRole });

  const userRef = db.doc(`users/${userRecord.uid}`);
  const snap = await userRef.get();

  if (snap.exists) {
    await userRef.update({
      role: 'admin',
      adminRole,
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    await userRef.set({
      name: userRecord.displayName || email.split('@')[0],
      email: userRecord.email,
      phone: userRecord.phoneNumber || '',
      company: '',
      websiteOrInstagram: '',
      role: 'admin',
      adminRole,
      avatarUrl: userRecord.photoURL || '',
      avatarPublicId: '',
      referralCode: `LML${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      referredBy: null,
      isActive: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  console.log(
    `[makeAdmin] Promoted ${userRecord.email} (${userRecord.uid}) to role=admin (adminRole=${adminRole}). Have user refresh ID token.`
  );
  process.exit(0);
}

makeAdmin().catch((err) => {
  console.error('[makeAdmin] Failed:', err.message);
  process.exit(1);
});

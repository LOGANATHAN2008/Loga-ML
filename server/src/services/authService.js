import crypto from 'crypto';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { adminAuth, db, FieldValue } from '../config/firebase.js';
import { serializeDoc } from '../utils/firestore.js';

function makeReferralCode() {
  return `LML${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function generateUniqueReferralCode() {
  for (let i = 0; i < 5; i += 1) {
    const code = makeReferralCode();
    const existing = await db.collection('users').where('referralCode', '==', code).limit(1).get();
    if (existing.empty) return code;
  }
  return `LML${Date.now().toString(36).toUpperCase()}`;
}

export async function syncUserProfile({
  uid,
  name,
  phone,
  company,
  websiteOrInstagram,
  avatarUrl,
  referralCode,
  termsVersion,
  privacyVersion,
}) {
  const authRecord = await adminAuth.getUser(uid);
  const resolvedAvatarUrl =
    avatarUrl?.trim() && /^https?:\/\//i.test(avatarUrl.trim())
      ? avatarUrl.trim()
      : authRecord.photoURL || '';
  const userRef = db.doc(`users/${uid}`);
  const userSnap = await userRef.get();

  const legalPayload =
    termsVersion && privacyVersion
      ? {
        termsVersion: termsVersion.trim(),
        privacyVersion: privacyVersion.trim(),
        acceptedAt: FieldValue.serverTimestamp(),
      }
      : null;

  if (!userSnap.exists) {
    const assignedRole = authRecord.customClaims?.role || 'customer';
    const assignedAdminRole =
      assignedRole === 'admin' ? authRecord.customClaims?.adminRole || 'owner' : null;
    const generatedRefCode = await generateUniqueReferralCode();
    let referredByUid = null;

    if (referralCode && referralCode.trim()) {
      const refQuery = await db
        .collection('users')
        .where('referralCode', '==', referralCode.trim().toUpperCase())
        .limit(1)
        .get();
      if (!refQuery.empty && refQuery.docs[0].id !== uid) {
        referredByUid = refQuery.docs[0].id;
      }
    }

    await adminAuth.setCustomUserClaims(
      uid,
      assignedRole === 'admin' ? { role: 'admin', adminRole: assignedAdminRole } : { role: assignedRole }
    );

    const newProfile = {
      name: name?.trim() || authRecord.displayName || authRecord.email?.split('@')[0] || 'Client',
      email: authRecord.email || '',
      phone: phone?.trim() || authRecord.phoneNumber || '',
      company: company?.trim() || '',
      websiteOrInstagram: websiteOrInstagram?.trim() || '',
      role: assignedRole,
      ...(assignedAdminRole ? { adminRole: assignedAdminRole } : {}),
      avatarUrl: resolvedAvatarUrl,
      avatarPublicId: '',
      referralCode: generatedRefCode,
      referredBy: referredByUid,
      isActive: true,
      ...(legalPayload ? { legal: legalPayload } : {}),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const batch = db.batch();
    batch.set(userRef, newProfile);
    if (referredByUid) {
      batch.set(db.doc(`referrals/${uid}`), {
        referrerId: referredByUid,
        referredUserId: uid,
        rewardStatus: 'pending',
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();

    const createdSnap = await userRef.get();
    return serializeDoc(createdSnap);
  }

  const existing = userSnap.data();
  const effectiveRole = existing.role || 'customer';
  const effectiveAdminRole =
    effectiveRole === 'admin'
      ? existing.adminRole || authRecord.customClaims?.adminRole || 'owner'
      : null;

  if (
    authRecord.customClaims?.role !== effectiveRole ||
    (effectiveRole === 'admin' && authRecord.customClaims?.adminRole !== effectiveAdminRole)
  ) {
    await adminAuth.setCustomUserClaims(
      uid,
      effectiveRole === 'admin'
        ? { role: 'admin', adminRole: effectiveAdminRole }
        : { role: effectiveRole }
    );
  }

  const updates = {};
  const candidateName = name?.trim() || authRecord.displayName || '';
  if (candidateName && !existing.name) updates.name = candidateName;
  if (phone?.trim() && !existing.phone) updates.phone = phone.trim();
  if (resolvedAvatarUrl && !existing.avatarPublicId && existing.avatarUrl !== resolvedAvatarUrl) {
    updates.avatarUrl = resolvedAvatarUrl;
  }
  if (legalPayload) {
    updates.legal = legalPayload;
  }
  if (Object.keys(updates).length > 0) {
    updates.updatedAt = FieldValue.serverTimestamp();
    await userRef.update(updates);
  }

  const latestSnap = await userRef.get();
  return serializeDoc(latestSnap);
}

export async function acceptUserLegalTerms({ uid, termsVersion, privacyVersion }) {
  const userRef = db.doc(`users/${uid}`);
  await userRef.set(
    {
      legal: {
        termsVersion,
        privacyVersion,
        acceptedAt: FieldValue.serverTimestamp(),
      },
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  return serializeDoc(await userRef.get());
}

export async function exportUserAccountData(uid) {
  const [userSnap, bookingsSnap, ordersSnap, projectsSnap, reviewsSnap, notifsSnap] =
    await Promise.all([
      db.doc(`users/${uid}`).get(),
      db.collection('bookings').where('userId', '==', uid).get(),
      db.collection('orders').where('userId', '==', uid).get(),
      db.collection('projects').where('customerId', '==', uid).get(),
      db.collection('reviews').where('userId', '==', uid).get(),
      db.collection('notifications').where('userId', '==', uid).get(),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    account: serializeDoc(userSnap),
    bookings: bookingsSnap.docs.map(serializeDoc),
    orders: ordersSnap.docs.map(serializeDoc),
    projects: projectsSnap.docs.map(serializeDoc),
    reviews: reviewsSnap.docs.map(serializeDoc),
    notifications: notifsSnap.docs.map(serializeDoc),
  };
}

export async function deleteUserAccountData(uid) {
  const [userSnap, bookingsSnap, ordersSnap, paymentsSnap, notifsSnap, projectsSnap] =
    await Promise.all([
      db.doc(`users/${uid}`).get(),
      db.collection('bookings').where('userId', '==', uid).get(),
      db.collection('orders').where('userId', '==', uid).get(),
      db.collection('payments').where('userId', '==', uid).get(),
      db.collection('notifications').where('userId', '==', uid).get(),
      db.collection('projects').where('customerId', '==', uid).get(),
    ]);

  // 1. Delete uploaded Cloudinary files (avatar + requirement files) if configured
  const cloudinaryDeletes = [];
  if (isCloudinaryConfigured()) {
    const avatarPublicId = userSnap.exists ? userSnap.data()?.avatarPublicId : '';
    if (avatarPublicId) {
      cloudinaryDeletes.push(
        cloudinary.uploader.destroy(avatarPublicId, { resource_type: 'image' })
      );
    }
    for (const orderDoc of ordersSnap.docs) {
      const files = orderDoc.data()?.requirementFiles || [];
      for (const f of files) {
        if (f?.publicId) {
          cloudinaryDeletes.push(
            cloudinary.uploader.destroy(f.publicId, {
              resource_type:
                f.resourceType === 'auto' ? 'image' : (f.resourceType || 'image'),
              type: 'authenticated',
            })
          );
        }
      }
    }
  }
  await Promise.allSettled(cloudinaryDeletes);

  // 2. Delete personal Firestore documents & anonymize tax/invoice records (keep customerName only)
  const batch = db.batch();

  if (userSnap.exists) {
    batch.delete(userSnap.ref);
  }
  batch.delete(db.doc(`referrals/${uid}`));

  for (const bookingDoc of bookingsSnap.docs) {
    const bData = bookingDoc.data();
    if (bData?.slotId && bData?.status === 'confirmed') {
      const slotStartMs = bData?.slotStart?.toMillis?.() || 0;
      if (slotStartMs > Date.now()) {
        batch.delete(db.doc(`slots/${bData.slotId}`));
      }
    }
    batch.delete(bookingDoc.ref);
  }

  for (const notifDoc of notifsSnap.docs) {
    batch.delete(notifDoc.ref);
  }

  // Keep statutory invoice/payment records with customerName only, stripping contact & requirements PII
  for (const orderDoc of ordersSnap.docs) {
    const oData = orderDoc.data();
    batch.update(orderDoc.ref, {
      userId: null,
      customerName: oData.customerName || 'Deleted Account',
      customerEmail: '[deleted]',
      customerPhone: '',
      requirements: {},
      requirementFiles: [],
      isDeletedAccount: true,
    });
  }

  for (const paymentDoc of paymentsSnap.docs) {
    batch.update(paymentDoc.ref, {
      userId: null,
      isDeletedAccount: true,
    });
  }

  for (const projectDoc of projectsSnap.docs) {
    const pData = projectDoc.data();
    batch.update(projectDoc.ref, {
      customerName: pData.customerName || 'Deleted Account',
      requirements: {},
      members: pData.developerId ? [pData.developerId] : [],
    });
  }

  await batch.commit();

  // 3. Remove Firebase Auth record
  try {
    await adminAuth.deleteUser(uid);
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') {
      throw err;
    }
  }

  return { deleted: true, uid };
}

export async function markUserPwaInstalled(uid) {
  const userRef = db.doc(`users/${uid}`);
  const snap = await userRef.get();
  if (!snap.exists) return { recorded: false };
  await userRef.update({
    pwaInstalledAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { recorded: true };
}

import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';
import { db, FieldValue, Timestamp } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';
import { runPaginatedQuery, serializeDoc } from '../utils/firestore.js';

export async function listCollectionPaginated(collectionName, orderField, orderDir = 'desc', queryParams = {}, whereTuple = null) {
  const col = db.collection(collectionName);
  let q = col;
  if (whereTuple) {
    q = q.where(whereTuple[0], whereTuple[1], whereTuple[2]);
  }
  q = q.orderBy(orderField, orderDir);
  return runPaginatedQuery(q, col, queryParams);
}

export async function upsertDocument(collectionName, docId, data) {
  const ref = docId ? db.collection(collectionName).doc(docId) : db.collection(collectionName).doc();
  const payload = { ...data };
  if (collectionName === 'coupons' && typeof payload.expiresAt === 'string' && payload.expiresAt) {
    payload.expiresAt = Timestamp.fromDate(new Date(payload.expiresAt));
  }
  await ref.set(
    {
      ...payload,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  return serializeDoc(await ref.get());
}

export async function deleteDocument(collectionName, docId) {
  const ref = db.collection(collectionName).doc(docId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new AppError(`Document not found in ${collectionName}.`, 404, 'NOT_FOUND');
  }
  await ref.delete();
  return { deleted: true, id: docId };
}

export async function updateBookingStatus({ bookingId, status }) {
  const ref = db.doc(`bookings/${bookingId}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  await ref.update({ status });
  return serializeDoc(await ref.get());
}

export async function updateAvailabilitySettings(payload) {
  const ref = db.doc('settings/availability');
  await ref.set(
    {
      weekly: payload.weekly,
      slotMinutes: payload.slotMinutes,
      blockedDates: payload.blockedDates || [],
    },
    { merge: true }
  );
  return serializeDoc(await ref.get());
}

export async function setReviewApproval({ reviewId, isApproved }) {
  const ref = db.doc(`reviews/${reviewId}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND');
  }
  await ref.update({ isApproved: Boolean(isApproved) });
  return serializeDoc(await ref.get());
}

export async function generateOrdersReport({ fromDate, toDate, format = 'csv' }) {
  let q = db.collection('orders').orderBy('createdAt', 'desc');
  if (fromDate) {
    q = q.where('createdAt', '>=', Timestamp.fromDate(new Date(`${fromDate}T00:00:00.000Z`)));
  }
  if (toDate) {
    q = q.where('createdAt', '<=', Timestamp.fromDate(new Date(`${toDate}T23:59:59.999Z`)));
  }

  const snap = await q.limit(500).get();
  const rows = snap.docs.map((docSnap) => serializeDoc(docSnap));

  if (format === 'csv') {
    const header = [
      'OrderCode',
      'CustomerName',
      'CustomerEmail',
      'Package',
      'SubtotalINR',
      'DiscountINR',
      'TotalINR',
      'Coupon',
      'Status',
      'CreatedAtUTC',
    ].join(',');

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const body = rows.map((row) =>
      [
        row.orderCode,
        row.customerName,
        row.customerEmail,
        row.packageName || row.packageSlug,
        Math.round((row.subtotalPaise || 0) / 100),
        Math.round((row.discountPaise || 0) / 100),
        Math.round((row.totalPaise || 0) / 100),
        row.couponCode || '',
        row.status,
        row.createdAt || '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    return {
      contentType: 'text/csv; charset=utf-8',
      filename: `loga-ml-orders-report.csv`,
      buffer: Buffer.from([header, ...body].join('\n'), 'utf8'),
    };
  }

  // PDF summary report
  const totalRevenuePaise = rows
    .filter((r) => r.status === 'paid')
    .reduce((sum, r) => sum + Number(r.totalPaise || 0), 0);

  const pdfBuffer = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).fillColor('#0B1220').text('Loga ML — Orders Report');
    doc
      .fontSize(10)
      .fillColor('#555555')
      .text(`Date Range: ${fromDate || 'All'} to ${toDate || 'Present'}`)
      .text(`Total Records: ${rows.length}`)
      .text(`Total Paid Revenue: INR ${Math.round(totalRevenuePaise / 100).toLocaleString('en-IN')}`);
    doc.moveDown();

    rows.slice(0, 40).forEach((r) => {
      doc
        .fontSize(9)
        .fillColor('#111A2E')
        .text(
          `${r.orderCode} | ${r.customerName} | ${r.packageName} | INR ${Math.round(
            (r.totalPaise || 0) / 100
          )} | ${r.status}`
        );
    });
    doc.end();
  });

  return {
    contentType: 'application/pdf',
    filename: 'loga-ml-orders-report.pdf',
    buffer: pdfBuffer,
  };
}

export async function triggerSitemapRebuild({ reason = 'manual' } = {}) {
  const hookUrl = env.vercelDeployHookUrl?.trim();
  if (!hookUrl) {
    return {
      triggered: false,
      skipped: true,
      reason: 'VERCEL_DEPLOY_HOOK_URL is not configured in server environment.',
    };
  }

  const response = await fetch(hookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });

  if (!response.ok) {
    throw new AppError(`Vercel deploy hook returned HTTP ${response.status}.`, 502, 'DEPLOY_HOOK_FAILED');
  }

  const payload = await response.json().catch(() => ({}));
  return {
    triggered: true,
    skipped: false,
    job: payload?.job || null,
  };
}

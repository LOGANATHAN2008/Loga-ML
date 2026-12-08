import crypto from 'crypto';
import { db, FieldValue } from '../config/firebase.js';
import { SETTINGS_DEFAULTS, deepMergeDefaults } from '../data/settingsDefaults.js';
import { AppError } from '../utils/errors.js';
import { runPaginatedQuery, serializeDoc } from '../utils/firestore.js';
import { renderInvoicePdfBuffer } from '../utils/invoicePdf.js';
import { recordAuditLog } from './auditService.js';

function makeInvoiceNumber() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const yy = String(ist.getUTCFullYear()).slice(-2);
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const suffix = crypto.randomInt(1000, 9999);
  return `LOGAML-INV-${yy}${mm}${dd}-${suffix}`;
}

function makeShareToken() {
  return crypto.randomBytes(16).toString('hex');
}

function normalizeCustomItems(rawItems = []) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('At least one invoice line item is required.', 400, 'ITEMS_REQUIRED');
  }
  return rawItems.map((item) => {
    const qty = Math.max(1, Math.round(Number(item.qty || 1)));
    const unitPriceRupees = Math.max(0, Number(item.unitPriceRupees ?? 0));
    const unitPricePaise =
      item.unitPricePaise !== undefined
        ? Math.max(0, Math.round(Number(item.unitPricePaise)))
        : Math.round(unitPriceRupees * 100);
    const pricePaise = unitPricePaise * qty;
    return {
      title: String(item.title || 'Website Service').trim().slice(0, 120),
      description: String(item.description || '').trim().slice(0, 300),
      badge: String(item.badge || (qty > 1 ? `Qty ${qty}` : 'Service')).trim().slice(0, 40),
      qty,
      unitPricePaise,
      pricePaise,
    };
  });
}

function calculateTotals({ items, discountType = 'flat', discountValue = 0, taxPercent = 0 }) {
  const subtotalPaise = items.reduce((sum, item) => sum + item.pricePaise, 0);
  const cleanDiscVal = Math.max(0, Number(discountValue || 0));
  let discountPaise = 0;
  let discountLabel = '';

  if (cleanDiscVal > 0) {
    if (discountType === 'percent') {
      const pct = Math.min(100, cleanDiscVal);
      discountPaise = Math.round((subtotalPaise * pct) / 100);
      discountLabel = `Discount (${pct}%)`;
    } else {
      discountPaise = Math.min(subtotalPaise, Math.round(cleanDiscVal * 100));
      discountLabel = 'Discount';
    }
  }

  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
  const cleanTaxPct = Math.max(0, Math.min(50, Number(taxPercent || 0)));
  const taxPaise = cleanTaxPct > 0 ? Math.round((taxablePaise * cleanTaxPct) / 100) : 0;
  const totalPaise = taxablePaise + taxPaise;

  return {
    subtotalPaise,
    discountType: discountType === 'percent' ? 'percent' : 'flat',
    discountValue: cleanDiscVal,
    discountPaise,
    discountLabel,
    taxPercent: cleanTaxPct,
    taxPaise,
    totalPaise,
  };
}

export async function listAdminInvoices(queryParams = {}) {
  const col = db.collection('invoices');
  const q = col.orderBy('createdAt', 'desc');
  return runPaginatedQuery(q, col, { ...queryParams, limit: queryParams.limit || 50 });
}

export async function createAdminInvoice({ payload, actor, ip = '' }) {
  const cleanNumber = payload.invoiceNumber
    ? String(payload.invoiceNumber)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '')
    : makeInvoiceNumber();

  if (!cleanNumber || cleanNumber.length < 4) {
    throw new AppError('Invalid invoice number.', 400, 'INVALID_INVOICE_NUMBER');
  }

  const ref = db.doc(`invoices/${cleanNumber}`);
  const existingSnap = await ref.get();
  if (existingSnap.exists) {
    throw new AppError(`Invoice ${cleanNumber} already exists.`, 409, 'INVOICE_EXISTS');
  }

  const items = normalizeCustomItems(payload.items);
  const totals = calculateTotals({
    items,
    discountType: payload.discountType,
    discountValue: payload.discountValue,
    taxPercent: payload.taxPercent,
  });

  const cleanNotes = Array.isArray(payload.notes)
    ? payload.notes.map((n) => String(n || '').trim()).filter(Boolean)
    : typeof payload.notes === 'string'
      ? payload.notes
          .split('\n')
          .map((n) => n.trim())
          .filter(Boolean)
      : [];

  const shareToken = makeShareToken();
  const issueDateIso = payload.issuedAt
    ? new Date(payload.issuedAt).toISOString()
    : new Date().toISOString();

  const record = {
    invoiceNumber: cleanNumber,
    orderCode: cleanNumber,
    customerName: String(payload.customerName || '').trim(),
    customerPhone: String(payload.customerPhone || '').trim(),
    customerEmail: String(payload.customerEmail || '').trim(),
    customerCompany: String(payload.customerCompany || '').trim(),
    customerAddress: String(payload.customerAddress || '').trim(),
    status: payload.status || 'paid',
    paymentMethod: String(payload.paymentMethod || 'UPI').trim(),
    transactionId: String(payload.transactionId || '').trim(),
    items,
    ...totals,
    notes: cleanNotes,
    shareToken,
    issuedAt: issueDateIso,
    createdBy: actor?.uid || 'system',
    createdByName: actor?.name || actor?.email || 'Admin',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await ref.set(record);

  await recordAuditLog({
    actor,
    action: 'invoice.create',
    target: 'invoices',
    targetId: cleanNumber,
    details: { customerName: record.customerName, totalPaise: record.totalPaise, status: record.status },
    ip,
  });

  return serializeDoc(await ref.get());
}

export async function updateAdminInvoice({ invoiceNumber, payload, actor, ip = '' }) {
  const ref = db.doc(`invoices/${invoiceNumber}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }
  const existing = snap.data();

  const items = payload.items ? normalizeCustomItems(payload.items) : existing.items;
  const totals = calculateTotals({
    items,
    discountType: payload.discountType ?? existing.discountType ?? 'flat',
    discountValue: payload.discountValue ?? existing.discountValue ?? 0,
    taxPercent: payload.taxPercent ?? existing.taxPercent ?? 0,
  });

  const cleanNotes =
    payload.notes !== undefined
      ? Array.isArray(payload.notes)
        ? payload.notes.map((n) => String(n || '').trim()).filter(Boolean)
        : String(payload.notes)
            .split('\n')
            .map((n) => n.trim())
            .filter(Boolean)
      : existing.notes || [];

  const patch = {
    ...(payload.customerName !== undefined && { customerName: String(payload.customerName).trim() }),
    ...(payload.customerPhone !== undefined && { customerPhone: String(payload.customerPhone).trim() }),
    ...(payload.customerEmail !== undefined && { customerEmail: String(payload.customerEmail).trim() }),
    ...(payload.customerCompany !== undefined && {
      customerCompany: String(payload.customerCompany).trim(),
    }),
    ...(payload.customerAddress !== undefined && {
      customerAddress: String(payload.customerAddress).trim(),
    }),
    ...(payload.status !== undefined && { status: payload.status }),
    ...(payload.paymentMethod !== undefined && { paymentMethod: String(payload.paymentMethod).trim() }),
    ...(payload.transactionId !== undefined && { transactionId: String(payload.transactionId).trim() }),
    ...(payload.issuedAt && { issuedAt: new Date(payload.issuedAt).toISOString() }),
    items,
    ...totals,
    notes: cleanNotes,
    shareToken: existing.shareToken || makeShareToken(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await ref.update(patch);

  await recordAuditLog({
    actor,
    action: 'invoice.update',
    target: 'invoices',
    targetId: invoiceNumber,
    details: { status: patch.status || existing.status, totalPaise: totals.totalPaise },
    ip,
  });

  return serializeDoc(await ref.get());
}

export async function deleteAdminInvoice({ invoiceNumber, actor, ip = '' }) {
  const ref = db.doc(`invoices/${invoiceNumber}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }
  await ref.delete();
  await recordAuditLog({
    actor,
    action: 'invoice.delete',
    target: 'invoices',
    targetId: invoiceNumber,
    ip,
  });
  return { deleted: true, id: invoiceNumber };
}

export async function buildCustomInvoicePdf({
  invoiceNumber,
  shareToken = null,
  requireShareToken = false,
}) {
  const [invSnap, siteSnap] = await Promise.all([
    db.doc(`invoices/${invoiceNumber}`).get(),
    db.doc('settings/site').get(),
  ]);

  if (!invSnap.exists) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }

  const invoice = serializeDoc(invSnap);

  if (requireShareToken) {
    const provided = String(shareToken || '');
    const expected = String(invoice.shareToken || '');
    const match =
      provided.length > 0 &&
      provided.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
    if (!match) {
      throw new AppError('Invalid or missing invoice share token.', 403, 'INVALID_SHARE_TOKEN');
    }
  }

  const siteSettings = deepMergeDefaults(
    SETTINGS_DEFAULTS.site,
    siteSnap.exists ? serializeDoc(siteSnap) : {}
  );

  return renderInvoicePdfBuffer({
    order: {
      ...invoice,
      orderCode: invoice.invoiceNumber || invoice.id,
      createdAt: invoice.issuedAt || invoice.createdAt,
      requirements: {
        businessName: invoice.customerCompany || '',
      },
    },
    payment: {
      razorpayPaymentId: invoice.transactionId || (invoice.status === 'paid' ? 'Settled' : 'Pending'),
    },
    isSample: false,
    siteSettings,
  });
}

export async function ensureOrderShareToken(orderCode) {
  const orderRef = db.doc(`orders/${orderCode}`);
  const snap = await orderRef.get();
  if (!snap.exists) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  const data = snap.data();
  if (data.shareToken) {
    return { orderCode, shareToken: data.shareToken };
  }
  const shareToken = makeShareToken();
  await orderRef.update({ shareToken });
  return { orderCode, shareToken };
}

export async function buildSharedOrderInvoicePdf({ orderCode, shareToken }) {
  const [orderSnap, siteSnap, paymentQuery] = await Promise.all([
    db.doc(`orders/${orderCode}`).get(),
    db.doc('settings/site').get(),
    db.collection('payments').where('orderCode', '==', orderCode).limit(1).get(),
  ]);
  if (!orderSnap.exists) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  const order = serializeDoc(orderSnap);
  const provided = String(shareToken || '');
  const expected = String(order.shareToken || '');
  const match =
    provided.length > 0 &&
    provided.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  if (!match) {
    throw new AppError('Invalid or missing invoice share token.', 403, 'INVALID_SHARE_TOKEN');
  }
  const payment = paymentQuery.empty ? null : serializeDoc(paymentQuery.docs[0]);
  const siteSettings = deepMergeDefaults(
    SETTINGS_DEFAULTS.site,
    siteSnap.exists ? serializeDoc(siteSnap) : {}
  );
  return renderInvoicePdfBuffer({ order, payment, isSample: false, siteSettings });
}

import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { db, FieldValue, Timestamp } from '../config/firebase.js';
import { PACKAGES_SEED, resolveAddonItems } from '../data/catalogDefaults.js';
import { AppError } from '../utils/errors.js';
import { serializeDoc } from '../utils/firestore.js';
import { renderInvoicePdfBuffer } from '../utils/invoicePdf.js';
import { sendOrderPaidEmails } from './emailService.js';
import { notifyAdmins, notifyUser } from './notificationService.js';
import { ensureLatestPricingCatalog } from './publicService.js';

const STAGE_PROGRESS_DEFAULTS = {
  booking_confirmed: 0,
  requirements_approved: 25,
  development_started: 50,
  testing: 80,
  completed: 100,
};

function getRazorpayInstance() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new AppError(
      'Razorpay API credentials are not configured on the server.',
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

function computeDiscount(coupon, subtotalPaise) {
  if (!coupon.isActive) {
    throw new AppError('This coupon code is no longer active.', 400, 'COUPON_INACTIVE');
  }
  if (coupon.expiresAt && coupon.expiresAt.toDate().getTime() < Date.now()) {
    throw new AppError('This coupon code has expired.', 400, 'COUPON_EXPIRED');
  }
  if (
    typeof coupon.maxUses === 'number' &&
    coupon.maxUses > 0 &&
    Number(coupon.usedCount || 0) >= coupon.maxUses
  ) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400, 'COUPON_LIMIT');
  }

  let discountPaise = 0;
  if (coupon.type === 'percent') {
    discountPaise = Math.floor((subtotalPaise * Number(coupon.value || 0)) / 100);
  } else {
    discountPaise = Math.min(Number(coupon.value || 0), subtotalPaise);
  }

  const totalPaise = Math.max(100, subtotalPaise - discountPaise);
  return {
    discountPaise: subtotalPaise - totalPaise,
    totalPaise,
  };
}

function computeAutoOfferDiscount(offersData, packageSlug, pkgPricePaise) {
  const fest = offersData?.festivalOffer;
  if (!fest || !fest.enabled || !fest.autoApply || Number(fest.discountPercent || 0) <= 0) {
    return { autoDiscountPaise: 0, autoLabel: '' };
  }
  const now = Date.now();
  if (fest.startsAt && new Date(fest.startsAt).getTime() > now) {
    return { autoDiscountPaise: 0, autoLabel: '' };
  }
  if (fest.endsAt && new Date(fest.endsAt).getTime() < now) {
    return { autoDiscountPaise: 0, autoLabel: '' };
  }
  if (
    Array.isArray(fest.appliesToSlugs) &&
    fest.appliesToSlugs.length > 0 &&
    !fest.appliesToSlugs.includes(packageSlug)
  ) {
    return { autoDiscountPaise: 0, autoLabel: '' };
  }
  const pct = Math.min(90, Math.max(0, Number(fest.discountPercent || 0)));
  const autoDiscountPaise = Math.floor((Number(pkgPricePaise) * pct) / 100);
  return {
    autoDiscountPaise,
    autoLabel: `${fest.title || 'Offer'} (${pct}%)`,
  };
}

export async function validateCoupon({ code, packageSlug, addons = [] }) {
  await ensureLatestPricingCatalog();
  const normalizedCode = code.trim().toUpperCase();
  const [couponSnap, pkgSnap, offersSnap] = await Promise.all([
    db.doc(`coupons/${normalizedCode}`).get(),
    db.doc(`packages/${packageSlug}`).get(),
    db.doc('settings/offers').get(),
  ]);

  if (!pkgSnap.exists || pkgSnap.data()?.isActive === false) {
    throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  }
  if (!couponSnap.exists) {
    throw new AppError('Invalid coupon code.', 404, 'COUPON_NOT_FOUND');
  }

  const pkg = pkgSnap.data();
  const coupon = couponSnap.data();
  const { addonsTotalPaise } = resolveAddonItems(addons);
  const { autoDiscountPaise } = computeAutoOfferDiscount(
    offersSnap.exists ? offersSnap.data() : null,
    packageSlug,
    pkg.pricePaise
  );
  const subtotalPaise = Math.max(100, Number(pkg.pricePaise) - autoDiscountPaise) + addonsTotalPaise;
  const { discountPaise, totalPaise } = computeDiscount(coupon, subtotalPaise);

  return {
    code: normalizedCode,
    type: coupon.type,
    value: coupon.value,
    subtotalPaise,
    discountPaise,
    totalPaise,
  };
}

export async function createOrder({ user, payload }) {
  await ensureLatestPricingCatalog();
  const [pkgSnap, offersSnap] = await Promise.all([
    db.doc(`packages/${payload.packageSlug}`).get(),
    db.doc('settings/offers').get(),
  ]);
  if (!pkgSnap.exists || pkgSnap.data()?.isActive === false) {
    throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  }

  const pkg = pkgSnap.data();
  const { items: selectedAddons, addonsTotalPaise } = resolveAddonItems(payload.addons);
  const { autoDiscountPaise } = computeAutoOfferDiscount(
    offersSnap.exists ? offersSnap.data() : null,
    payload.packageSlug,
    pkg.pricePaise
  );
  const effectivePkgPricePaise = Math.max(100, Number(pkg.pricePaise) - autoDiscountPaise);
  const subtotalPaise = effectivePkgPricePaise + addonsTotalPaise;
  let discountPaise = 0;
  let totalPaise = subtotalPaise;
  let validCouponCode = null;

  if (payload.couponCode && payload.couponCode.trim()) {
    const code = payload.couponCode.trim().toUpperCase();
    const couponSnap = await db.doc(`coupons/${code}`).get();
    if (!couponSnap.exists) {
      throw new AppError('Invalid coupon code.', 400, 'COUPON_NOT_FOUND');
    }
    const calc = computeDiscount(couponSnap.data(), subtotalPaise);
    discountPaise = calc.discountPaise;
    totalPaise = calc.totalPaise;
    validCouponCode = code;
  }

  const yyMmDd = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const orderCode = `LOGAML-${yyMmDd}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const razorpay = getRazorpayInstance();
  const rzpOrder = await razorpay.orders.create({
    amount: totalPaise,
    currency: 'INR',
    receipt: orderCode,
    notes: {
      orderCode,
      userId: user.uid,
      packageSlug: payload.packageSlug,
    },
  });

  const orderData = {
    orderCode,
    userId: user.uid,
    customerName: user.profile?.name || user.name || user.email,
    customerEmail: user.email,
    customerPhone: user.profile?.phone || '',
    packageSlug: payload.packageSlug,
    packageName: pkg.name,
    packageSnapshot: {
      name: pkg.name,
      subtitle: pkg.subtitle || '',
      invoiceDesc: pkg.invoiceDesc || '',
      pricePaise: pkg.pricePaise,
      deliveryDays: pkg.deliveryDays,
    },
    requirements: payload.requirements,
    requirementFiles: payload.requirementFiles || [],
    addons: selectedAddons,
    addonsTotalPaise,
    subtotalPaise,
    discountPaise,
    totalPaise,
    couponCode: validCouponCode,
    status: 'pending_payment',
    termsVersion: payload.termsVersion || '1.0',
    privacyVersion: payload.privacyVersion || '1.0',
    consentAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
  };

  const paymentData = {
    orderCode,
    userId: user.uid,
    razorpayPaymentId: null,
    razorpaySignature: null,
    amountPaise: totalPaise,
    status: 'created',
    raw: rzpOrder,
    createdAt: FieldValue.serverTimestamp(),
  };

  const batch = db.batch();
  batch.set(db.doc(`orders/${orderCode}`), orderData);
  batch.set(db.doc(`payments/${rzpOrder.id}`), paymentData);
  await batch.commit();

  return {
    keyId: env.razorpay.keyId,
    razorpayOrderId: rzpOrder.id,
    orderCode,
    amountPaise: totalPaise,
    currency: 'INR',
    packageName: pkg.name,
  };
}

export async function finalizePaidOrder({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature = null,
  rawPayload = null,
}) {
  const txResult = await db.runTransaction(async (tx) => {
    const paymentRef = db.doc(`payments/${razorpayOrderId}`);
    const paymentSnap = await tx.get(paymentRef);
    if (!paymentSnap.exists) {
      throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
    }

    const payment = paymentSnap.data();
    if (payment.status === 'captured') {
      return { alreadyCaptured: true, orderCode: payment.orderCode };
    }

    const orderRef = db.doc(`orders/${payment.orderCode}`);
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    const order = orderSnap.data();

    let couponRef = null;
    if (order.couponCode) {
      couponRef = db.doc(`coupons/${order.couponCode}`);
      const couponSnap = await tx.get(couponRef);
      if (couponSnap.exists) {
        const coupon = couponSnap.data();
        if (
          typeof coupon.maxUses === 'number' &&
          coupon.maxUses > 0 &&
          Number(coupon.usedCount || 0) >= coupon.maxUses
        ) {
          throw new AppError('Coupon usage limit exceeded.', 409, 'COUPON_LIMIT');
        }
      } else {
        couponRef = null;
      }
    }

    const refDocRef = db.doc(`referrals/${order.userId}`);
    const refSnap = await tx.get(refDocRef);

    const nowTs = Timestamp.now();
    const deliveryDays = Number(order.packageSnapshot?.deliveryDays || 10);
    const dueTs = Timestamp.fromMillis(nowTs.toMillis() + deliveryDays * 24 * 60 * 60 * 1000);
    const projectId = `PRJ-${String(order.orderCode).replace(/^[A-Z]+-/, '')}`;
    const projectRef = db.doc(`projects/${projectId}`);

    tx.update(paymentRef, {
      razorpayPaymentId,
      ...(razorpaySignature ? { razorpaySignature } : {}),
      status: 'captured',
      ...(rawPayload ? { raw: rawPayload } : {}),
    });

    tx.update(orderRef, {
      status: 'paid',
      projectId,
    });

    if (couponRef) {
      tx.update(couponRef, { usedCount: FieldValue.increment(1) });
    }

    if (refSnap.exists && refSnap.data()?.rewardStatus === 'pending') {
      tx.update(refDocRef, { rewardStatus: 'rewarded' });
    }

    const projectTitle = order.requirements?.businessName
      ? `${order.requirements.businessName} — ${order.packageSnapshot?.name || order.packageSlug}`
      : `${order.packageSnapshot?.name || order.packageSlug} Website`;

    tx.set(projectRef, {
      orderCode: order.orderCode,
      customerId: order.userId,
      customerName: order.customerName || 'Client',
      developerId: null,
      developerName: null,
      packageName: order.packageSnapshot?.name || order.packageSlug,
      title: projectTitle,
      stage: 'booking_confirmed',
      stageDates: { booking_confirmed: nowTs },
      progress: STAGE_PROGRESS_DEFAULTS.booking_confirmed,
      startDate: nowTs,
      dueDate: dueTs,
      deliveredAt: null,
      liveUrl: null,
      paymentStatus: 'paid',
      members: [order.userId],
      addons: order.addons || [],
      requirements: order.requirements || {},
    });

    tx.set(projectRef.collection('updates').doc(), {
      authorId: order.userId,
      authorName: order.customerName || 'System',
      message: 'Payment captured and project created. Awaiting requirements review.',
      stage: 'booking_confirmed',
      progress: 0,
      createdAt: FieldValue.serverTimestamp(),
    });

    for (const reqFile of order.requirementFiles || []) {
      tx.set(projectRef.collection('files').doc(), {
        uploadedBy: order.userId,
        name: reqFile.name,
        url: reqFile.url || '',
        publicId: reqFile.publicId,
        resourceType: reqFile.resourceType || 'auto',
        format: reqFile.format || '',
        bytes: reqFile.bytes || 0,
        kind: 'requirement',
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    return {
      alreadyCaptured: false,
      orderCode: order.orderCode,
      projectId,
      order,
      projectTitle,
    };
  });

  if (!txResult.alreadyCaptured) {
    await Promise.all([
      notifyUser({
        userId: txResult.order.userId,
        type: 'order_paid',
        title: `Payment Confirmed (${txResult.orderCode})`,
        body: `Your project "${txResult.projectTitle}" is now active.`,
        link: `/dashboard/projects/${txResult.projectId}`,
      }),
      notifyAdmins({
        type: 'order_paid',
        eventKey: 'paymentReceived',
        title: `Payment Received (${txResult.orderCode})`,
        body: `${txResult.order.customerName} paid for ${txResult.order.packageName}.`,
        link: '/admin?tab=payments',
      }),
      sendOrderPaidEmails({
        order: txResult.order,
        paymentId: razorpayPaymentId,
        customerEmail: txResult.order.customerEmail,
        customerName: txResult.order.customerName,
      }),
    ]);
  }

  return txResult;
}

export async function verifyRazorpayPayment({
  user,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) {
  if (!env.razorpay.keySecret) {
    throw new AppError('Razorpay secret not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
  }

  const paymentSnap = await db.doc(`payments/${razorpayOrderId}`).get();
  if (!paymentSnap.exists) {
    throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }
  const payment = paymentSnap.data();
  if (user.role !== 'admin' && payment.userId !== user.uid) {
    throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  }

  const expectedSig = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(razorpaySignature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError('Invalid Razorpay payment signature.', 400, 'INVALID_SIGNATURE');
  }

  return finalizePaidOrder({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });
}

export async function processRazorpayWebhook({ rawBody, signature }) {
  if (!env.razorpay.webhookSecret) {
    throw new AppError('Webhook secret not configured.', 503, 'WEBHOOK_NOT_CONFIGURED');
  }

  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature || '', 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const eventType = event.event;
  const paymentEntity = event.payload?.payment?.entity;

  if (eventType === 'payment.captured' && paymentEntity?.order_id) {
    await finalizePaidOrder({
      razorpayOrderId: paymentEntity.order_id,
      razorpayPaymentId: paymentEntity.id,
      rawPayload: event,
    });
  } else if (eventType === 'payment.failed' && paymentEntity?.order_id) {
    const paymentRef = db.doc(`payments/${paymentEntity.order_id}`);
    const snap = await paymentRef.get();
    if (snap.exists && snap.data()?.status === 'created') {
      await paymentRef.update({ status: 'failed', raw: event });
      await notifyAdmins({
        type: 'payment_failed',
        eventKey: 'paymentFailed',
        title: `Payment Failed (${snap.data().orderCode || paymentEntity.order_id})`,
        body: paymentEntity.error_description || 'A Razorpay payment attempt failed.',
        link: '/admin?tab=payments',
      });
    }
  } else if (eventType === 'refund.processed') {
    const refundEntity = event.payload?.refund?.entity;
    const payId = refundEntity?.payment_id;
    if (payId) {
      const paySnap = await db
        .collection('payments')
        .where('razorpayPaymentId', '==', payId)
        .limit(1)
        .get();
      if (!paySnap.empty) {
        const payDoc = paySnap.docs[0];
        const payData = payDoc.data();
        const batch = db.batch();
        batch.update(payDoc.ref, { status: 'refunded', raw: event });
        batch.update(db.doc(`orders/${payData.orderCode}`), { status: 'refunded' });
        await batch.commit();
      }
    }
  }

  return { received: true, event: eventType };
}

export async function buildSampleInvoicePdf({ packageSlug = 'standard' } = {}) {
  const pkg =
    PACKAGES_SEED.find((item) => item.slug === String(packageSlug || '').toLowerCase()) ||
    PACKAGES_SEED.find((item) => item.slug === 'standard') ||
    PACKAGES_SEED[0];

  const { items: sampleAddons, addonsTotalPaise } = resolveAddonItems(['domain-setup', 'logo-design']);
  const subtotalPaise = Number(pkg.pricePaise) + addonsTotalPaise;
  const discountPaise = Math.floor((subtotalPaise * 10) / 100);
  const totalPaise = Math.max(100, subtotalPaise - discountPaise);

  return renderInvoicePdfBuffer({
    order: {
      orderCode: 'LOGAML-SAMPLE-2026',
      createdAt: new Date().toISOString(),
      status: 'paid',
      customerName: 'Arjun Kumar',
      customerEmail: 'client@example.com',
      packageSlug: pkg.slug,
      packageSnapshot: {
        name: pkg.name,
        subtitle: pkg.subtitle || '',
        invoiceDesc: pkg.invoiceDesc || '',
        pricePaise: pkg.pricePaise,
        deliveryDays: pkg.deliveryDays,
      },
      addons: sampleAddons,
      subtotalPaise,
      discountPaise,
      couponCode: 'WELCOME10',
      totalPaise,
      requirements: {
        businessName: 'Sri Lakshmi Boutique',
      },
    },
    payment: {
      razorpayPaymentId: 'pay_SampleRzpDemo01',
    },
    isSample: true,
  });
}

export async function requestOrderCancellation({ orderCode, user, reason }) {
  const orderRef = db.doc(`orders/${orderCode}`);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  const order = orderSnap.data();
  if (user.role !== 'admin' && order.userId !== user.uid) {
    throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  }
  if (order.status === 'refunded') {
    throw new AppError('This order has already been refunded.', 400, 'ALREADY_REFUNDED');
  }

  await orderRef.update({
    cancellationRequested: true,
    cancellationReason: reason,
    cancellationRequestedAt: FieldValue.serverTimestamp(),
  });

  await notifyAdmins({
    type: 'order_cancel_request',
    title: `Cancellation Request: ${orderCode}`,
    body: `${order.customerName || user.email}: ${reason}`,
    link: '/admin?tab=orders',
  });

  return serializeDoc(await orderRef.get());
}

export async function buildInvoicePdf({ orderCode, user }) {
  const orderSnap = await db.doc(`orders/${orderCode}`).get();
  if (!orderSnap.exists) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  const order = serializeDoc(orderSnap);
  if (user.role !== 'admin' && order.userId !== user.uid) {
    throw new AppError('Forbidden.', 403, 'FORBIDDEN');
  }

  const paymentQuery = await db
    .collection('payments')
    .where('orderCode', '==', orderCode)
    .limit(1)
    .get();
  const payment = paymentQuery.empty ? null : serializeDoc(paymentQuery.docs[0]);

  return renderInvoicePdfBuffer({ order, payment, isSample: false });
}

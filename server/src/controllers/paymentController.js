import {
  buildInvoicePdf,
  buildSampleInvoicePdf,
  createOrder,
  processRazorpayWebhook,
  requestOrderCancellation,
  validateCoupon,
  verifyRazorpayPayment,
} from '../services/paymentService.js';
import { asyncHandler } from '../utils/errors.js';

export const postValidateCoupon = asyncHandler(async (req, res) => {
  const result = await validateCoupon(req.body);
  res.json({ ok: true, data: result });
});

export const postCreateOrder = asyncHandler(async (req, res) => {
  const result = await createOrder({
    user: req.user,
    payload: req.body,
  });
  res.status(201).json({ ok: true, data: result });
});

export const postVerifyPayment = asyncHandler(async (req, res) => {
  const result = await verifyRazorpayPayment({
    user: req.user,
    ...req.body,
  });
  res.json({ ok: true, data: result });
});

export const postRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await processRazorpayWebhook({
    rawBody: req.body,
    signature: Array.isArray(signature) ? signature[0] : signature,
  });
  res.json({ ok: true, ...result });
});

export const postOrderCancelRequest = asyncHandler(async (req, res) => {
  const result = await requestOrderCancellation({
    orderCode: req.params.orderCode,
    user: req.user,
    reason: req.body.reason,
  });
  res.json({ ok: true, data: result });
});

export const getOrderInvoicePdf = asyncHandler(async (req, res) => {
  const buffer = await buildInvoicePdf({
    orderCode: req.params.orderCode,
    user: req.user,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="LogaML-Invoice-${req.params.orderCode}.pdf"`
  );
  res.send(buffer);
});

export const getSampleInvoicePdf = asyncHandler(async (req, res) => {
  const packageSlug = String(req.query.package || 'standard').trim().toLowerCase() || 'standard';
  const isDownload = req.query.download === '1' || req.query.download === 'true';
  const buffer = await buildSampleInvoicePdf({ packageSlug });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="LogaML-Sample-Invoice-${packageSlug}.pdf"`
  );
  res.send(buffer);
});

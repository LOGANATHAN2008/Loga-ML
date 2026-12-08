import {
  cancelBooking,
  createBooking,
  getAvailableSlots,
  getBookingById,
} from '../services/bookingService.js';
import { asyncHandler } from '../utils/errors.js';

export const getSlots = asyncHandler(async (req, res) => {
  const result = await getAvailableSlots(req.query.date);
  res.json({ ok: true, data: result });
});

export const postBooking = asyncHandler(async (req, res) => {
  const booking = await createBooking({
    payload: req.body,
    user: req.user,
  });
  res.status(201).json({ ok: true, data: booking });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingById({
    bookingId: req.params.bookingId,
    user: req.user,
  });
  res.json({ ok: true, data: booking });
});

export const postCancelBooking = asyncHandler(async (req, res) => {
  const updated = await cancelBooking({
    bookingId: req.params.bookingId,
    user: req.user,
    reason: req.body?.reason,
  });
  res.json({ ok: true, data: updated });
});

import rateLimit from 'express-rate-limit';

function createLimiter(windowMs, max, message) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      error: {
        code: 'RATE_LIMITED',
        message,
      },
    },
  });
}

export const authLimiter = createLimiter(
  15 * 60 * 1000,
  30,
  'Too many authentication requests. Please try again later.'
);

export const bookingLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  'Too many booking requests. Please try again later.'
);

export const contactLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  'Too many contact submissions. Please try again later.'
);

/**
 * Format integer paise as INR currency string (e.g. 299900 -> "₹2,999").
 */
export function formatINR(paise) {
  const rupees = Math.round(Number(paise || 0) / 100);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

function toValidDate(input) {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  if (typeof input?.toDate === 'function') {
    const d = input.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof input === 'object' && ('_seconds' in input || 'seconds' in input)) {
    const secs = Number(input._seconds ?? input.seconds);
    const d = new Date(secs * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Format a UTC ISO/datetime string or Firestore Timestamp in Asia/Kolkata (IST).
 */
export function formatIST(utcInput, options = {}) {
  const date = toValidDate(utcInput);
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
      ...options,
    }).format(date);
  } catch {
    return '';
  }
}

export function buildBookingShareText(booking) {
  if (!booking) return '';
  const id = booking.id || booking.bookingId || '';
  const slotLabel = formatIST(booking.slotStart);
  return [
    '*Loga ML — Consultation Details*',
    `Name: ${booking.name || '-'}`,
    `Book ID: ${id}`,
    `Date & Time (IST): ${slotLabel || '-'}`,
    `Project Type: ${booking.websiteType || '-'}`,
    `Email: ${booking.email || '-'}`,
    `Phone: ${booking.phone || '-'}`,
    `Google Meet Link: ${booking.meetLink || 'Will be shared shortly'}`,
  ].join('\n');
}

export function buildWhatsAppSendUrl(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(text || '');
  return formatted ? `https://wa.me/${formatted}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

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

/**
 * Format a UTC ISO/datetime string in Asia/Kolkata (IST).
 */
export function formatIST(utcInput, options = {}) {
  if (!utcInput) return '';
  const date = new Date(utcInput);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options,
  }).format(date);
}

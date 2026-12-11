const PENDING_REF_KEY = 'lml_pending_ref_code';

export function normalizeReferralCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function savePendingReferralCode(raw) {
  const code = normalizeReferralCode(raw);
  if (!code || typeof window === 'undefined') return '';
  try {
    localStorage.setItem(PENDING_REF_KEY, code);
  } catch {
    // ignore storage quota errors
  }
  return code;
}

export function getPendingReferralCode() {
  if (typeof window === 'undefined') return '';
  try {
    return normalizeReferralCode(localStorage.getItem(PENDING_REF_KEY) || '');
  } catch {
    return '';
  }
}

export function clearPendingReferralCode() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // ignore
  }
}

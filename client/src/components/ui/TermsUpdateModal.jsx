import { FileText, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation } from 'react-router-dom';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';

const HIDDEN_ROUTES = new Set([
  '/login',
  '/register',
  '/privacy-policy',
  '/terms-of-service',
  '/cookie-policy',
  '/refund-policy',
]);

export default function TermsUpdateModal() {
  const { pathname } = useLocation();
  const { firebaseUser, profile, loading, acceptLegalTerms, logout } = useAuth();
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef(null);

  const needsAcceptance = Boolean(
    !loading &&
      firebaseUser &&
      profile &&
      !HIDDEN_ROUTES.has(pathname) &&
      (profile.legal?.termsVersion !== SITE.legal.termsVersion ||
        profile.legal?.privacyVersion !== SITE.legal.privacyVersion)
  );

  useEffect(() => {
    if (!needsAcceptance) {
      setChecked(false);
      return;
    }
    const previousFocus = document.activeElement;
    const focusTimer = setTimeout(() => {
      const firstInput = dialogRef.current?.querySelector('input, button, a');
      firstInput?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [needsAcceptance]);

  if (!needsAcceptance) return null;

  const handleAccept = async () => {
    if (!checked) {
      toast.error('Please tick the box to accept the updated Terms and Privacy Policy.');
      return;
    }
    setSubmitting(true);
    try {
      await acceptLegalTerms({
        termsVersion: SITE.legal.termsVersion,
        privacyVersion: SITE.legal.privacyVersion,
      });
      toast.success('Updated policies accepted.');
    } catch (err) {
      toast.error(err.message || 'Could not record acceptance. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-update-title"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl sm:p-7"
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
              Policy Update Notice
            </p>
            <h2
              id="terms-update-title"
              className="font-heading text-lg font-bold text-slate-900 sm:text-xl"
            >
              Updated Terms &amp; Privacy Policy
            </h2>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-600">
          We updated {SITE.brand}&apos;s legal policies (effective{' '}
          <span className="font-medium text-slate-900">{SITE.legal.lastUpdatedLabel}</span>) to
          align with India&apos;s Digital Personal Data Protection Act, 2023 and clarify booking,
          Razorpay checkout, refund, and data deletion rights.
        </p>

        <div className="mt-4 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
          <a
            href="/terms-of-service"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-600"
          >
            <span className="flex items-center gap-2 font-medium">
              <FileText className="h-4 w-4 text-blue-600" />
              Terms of Service (v{SITE.legal.termsVersion})
            </span>
            <span className="text-xs font-medium text-blue-600">Read ↗</span>
          </a>
          <a
            href="/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-600"
          >
            <span className="flex items-center gap-2 font-medium">
              <FileText className="h-4 w-4 text-blue-600" />
              Privacy Policy (v{SITE.legal.privacyVersion})
            </span>
            <span className="text-xs font-medium text-blue-600">Read ↗</span>
          </a>
          <a
            href="/refund-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-600"
          >
            <span className="flex items-center gap-2 font-medium">
              <FileText className="h-4 w-4 text-blue-600" />
              Refund &amp; Cancellation Policy (v{SITE.legal.refundVersion})
            </span>
            <span className="text-xs font-medium text-blue-600">Read ↗</span>
          </a>
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 hover:border-blue-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
          />
          <span>
            I have read and accept {SITE.brand}&apos;s{' '}
            <a
              href="/terms-of-service"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 underline hover:text-blue-700"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 underline hover:text-blue-700"
            >
              Privacy Policy
            </a>
            .
          </span>
        </label>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => logout()}
            disabled={submitting}
            className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1 py-1"
          >
            Sign out instead
          </button>
          <button
            type="button"
            onClick={handleAccept}
            disabled={!checked || submitting}
            className="btn-gold px-5 py-2.5 text-xs disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Accept & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

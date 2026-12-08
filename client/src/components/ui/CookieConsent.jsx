import { Cookie, Lock, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useConsent } from '../../context/ConsentContext';

function ToggleSwitch({ id, checked, disabled = false, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block font-heading text-sm font-semibold text-slate-900">
          {label}
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-blue-600 ${
          checked ? 'bg-blue-600' : 'bg-slate-300'
        } ${disabled ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function CookieConsent() {
  const {
    consent,
    showBanner,
    settingsOpen,
    openSettings,
    closeSettings,
    acceptAll,
    rejectNonEssential,
    saveCustom,
  } = useConsent();

  const [preferences, setPreferences] = useState(Boolean(consent?.preferences));
  const [analytics, setAnalytics] = useState(Boolean(consent?.analytics));
  const modalRef = useRef(null);

  useEffect(() => {
    if (settingsOpen) {
      setPreferences(Boolean(consent?.preferences));
      setAnalytics(Boolean(consent?.analytics));
    }
  }, [settingsOpen, consent]);

  // Escape & focus trap inside Customize modal
  useEffect(() => {
    if (!settingsOpen) return undefined;
    const prevFocused = document.activeElement;
    const modalEl = modalRef.current;

    const getFocusable = () =>
      modalEl
        ? Array.from(
            modalEl.querySelectorAll(
              'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    const firstTimer = setTimeout(() => {
      const items = getFocusable();
      items[0]?.focus();
    }, 30);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeSettings();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(firstTimer);
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [settingsOpen, closeSettings]);

  if (!showBanner && !settingsOpen) return null;

  return (
    <>
      {/* First-visit Cookie Banner */}
      {showBanner && !settingsOpen && (
        <aside
          role="dialog"
          aria-label="Cookie consent"
          aria-live="polite"
          className="no-print fixed bottom-20 left-3 right-3 z-50 mx-auto max-w-2xl rounded-card border border-blue-200 bg-white/95 p-5 shadow-[0_20px_50px_rgba(37,99,235,0.2)] backdrop-blur-md sm:bottom-5"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600">
              <Cookie size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
                We use essential cookies to keep you signed in and remember your settings. With
                your permission, we&apos;d also like to use analytics to improve the site. Read our{' '}
                <Link
                  to="/cookie-policy"
                  className="font-semibold text-blue-600 underline underline-offset-2 hover:text-blue-700"
                >
                  Cookie Policy
                </Link>
                .
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={acceptAll}
                  className="btn-gold min-h-[40px] px-4 py-2 text-xs"
                >
                  Accept all
                </button>
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="btn-gold-outline min-h-[40px] px-4 py-2 text-xs"
                >
                  Reject non-essential
                </button>
                <button
                  type="button"
                  onClick={openSettings}
                  className="btn-gold-outline min-h-[40px] px-4 py-2 text-xs gap-1.5"
                >
                  <SlidersHorizontal size={14} aria-hidden="true" />
                  <span>Customize</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Customize Modal */}
      {settingsOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-modal-title"
            className="w-full max-w-lg rounded-card border border-blue-200 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.24)]"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 id="cookie-modal-title" className="font-heading text-lg font-bold text-slate-900">
                  Cookie Preferences
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Choose which optional browser storage categories to enable. Read our{' '}
                  <Link
                    to="/cookie-policy"
                    onClick={closeSettings}
                    className="font-semibold text-blue-600 underline"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={closeSettings}
                aria-label="Close cookie preferences"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                <div>
                  <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-slate-900">
                    <Lock size={14} className="text-blue-600" aria-hidden="true" />
                    <span>Essential Cookies &amp; Storage</span>
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Required for Firebase sign-in sessions, bookings, Razorpay checkout, and remembering
                    this setting.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                  Always ON
                </span>
              </div>

              <ToggleSwitch
                id="cookie-toggle-prefs"
                checked={preferences}
                onChange={setPreferences}
                label="Preferences"
                description="Remembers UI settings such as display preferences and local chat history."
              />

              <ToggleSwitch
                id="cookie-toggle-analytics"
                checked={analytics}
                onChange={setAnalytics}
                label="Analytics"
                description="Off by default. Helps measure page visits and improve site speed."
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={rejectNonEssential}
                className="btn-gold-outline min-h-[42px] px-4 py-2 text-xs"
              >
                Reject non-essential
              </button>
              <button
                type="button"
                onClick={() => saveCustom({ preferences, analytics })}
                className="btn-gold min-h-[42px] px-5 py-2 text-xs"
              >
                Save preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

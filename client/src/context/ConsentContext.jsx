import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SITE } from '../config/site';

export const COOKIE_CONSENT_KEY = 'lml_cookie_consent';
const TWELVE_MONTHS_MS = 365 * 24 * 60 * 60 * 1000;

function readStoredConsent() {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== SITE.legal.cookieVersion) return null;
    const savedTime = new Date(parsed.date || 0).getTime();
    if (!savedTime || Date.now() - savedTime > TWELVE_MONTHS_MS) return null;
    return {
      version: parsed.version,
      essential: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      date: parsed.date,
    };
  } catch {
    return null;
  }
}

function writeStoredConsent({ preferences, analytics }) {
  const payload = {
    version: SITE.legal.cookieVersion,
    essential: true,
    preferences: Boolean(preferences),
    analytics: Boolean(analytics),
    date: new Date().toISOString(),
  };
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  return payload;
}

const ConsentContext = createContext(null);

export function ConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => readStoredConsent());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showBanner = consent === null;
  const analyticsAllowed = Boolean(consent?.analytics);
  const preferencesAllowed = Boolean(consent?.preferences);

  // Load optional analytics only after explicit opt-in consent
  useEffect(() => {
    if (!analyticsAllowed) return;
    if (typeof window !== 'undefined') {
      window.__LOGAML_ANALYTICS_ENABLED__ = true;
    }
  }, [analyticsAllowed]);

  const acceptAll = useCallback(() => {
    setConsent(writeStoredConsent({ preferences: true, analytics: true }));
    setSettingsOpen(false);
  }, []);

  const rejectNonEssential = useCallback(() => {
    setConsent(writeStoredConsent({ preferences: false, analytics: false }));
    setSettingsOpen(false);
  }, []);

  const saveCustom = useCallback(({ preferences, analytics }) => {
    setConsent(writeStoredConsent({ preferences, analytics }));
    setSettingsOpen(false);
  }, []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        hasDecided: consent !== null,
        showBanner,
        analyticsAllowed,
        preferencesAllowed,
        settingsOpen,
        openSettings,
        closeSettings,
        acceptAll,
        rejectNonEssential,
        saveCustom,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used inside ConsentProvider');
  return ctx;
}

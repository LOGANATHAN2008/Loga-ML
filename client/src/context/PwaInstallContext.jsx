import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { recordPwaInstallApi } from '../services/api';

const SNOOZE_KEY = 'lml_pwa_snooze';
const VISIT_COUNT_KEY = 'lml_pwa_visit_count';
const SESSION_COUNTED_KEY = 'lml_pwa_session_counted';
const BOOKING_TRIGGER_KEY = 'lml_pwa_booking_created';
const SNOOZE_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

function readStorage(storage, key, fallback = '') {
  try {
    return storage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // ignore private browsing / quota errors
  }
}

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches ||
      window.navigator?.standalone === true
  );
}

function detectIos() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator?.userAgent || '';
  const platform = window.navigator?.platform || '';
  return /iphone|ipad|ipod/i.test(ua) || (platform === 'MacIntel' && (window.navigator?.maxTouchPoints || 0) > 1);
}

function isSnoozedNow() {
  const raw = readStorage(window.localStorage, SNOOZE_KEY, '');
  if (!raw) return false;
  const until = Number(raw);
  if (!Number.isFinite(until)) return false;
  return Date.now() < until;
}

const PwaInstallContext = createContext(null);

export function PwaInstallProvider({ children }) {
  const { pathname } = useLocation();
  const { firebaseUser, getToken } = useAuth();

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => detectStandalone());
  const [isIos] = useState(() => detectIos());
  const [snoozed, setSnoozed] = useState(() =>
    typeof window !== 'undefined' ? isSnoozedNow() : false
  );
  const [dismissedSession, setDismissedSession] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const [visitCount, setVisitCount] = useState(() => {
    if (typeof window === 'undefined') return 1;
    const current = Number(readStorage(window.localStorage, VISIT_COUNT_KEY, '0')) || 0;
    const countedThisSession = readStorage(window.sessionStorage, SESSION_COUNTED_KEY, '') === '1';
    if (!countedThisSession) {
      const nextCount = current + 1;
      writeStorage(window.localStorage, VISIT_COUNT_KEY, String(nextCount));
      writeStorage(window.sessionStorage, SESSION_COUNTED_KEY, '1');
      return nextCount;
    }
    return Math.max(1, current);
  });

  const [bookingTriggered, setBookingTriggered] = useState(
    () =>
      typeof window !== 'undefined' &&
      readStorage(window.localStorage, BOOKING_TRIGGER_KEY, '') === '1'
  );
  const [dashboardVisited, setDashboardVisited] = useState(false);

  useEffect(() => {
    if (
      pathname.startsWith('/dashboard') ||
      pathname.startsWith('/developer') ||
      pathname.startsWith('/admin')
    ) {
      setDashboardVisited(true);
    }
    if (pathname.startsWith('/book/success')) {
      writeStorage(window.localStorage, BOOKING_TRIGGER_KEY, '1');
      setBookingTriggered(true);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIosGuideOpen(false);
      toast.success('App installed! Open Loga ML anytime from your home screen.');

      if (firebaseUser) {
        getToken()
          .then((token) => (token ? recordPwaInstallApi(token) : null))
          .catch(() => {});
      } else {
        writeStorage(window.sessionStorage, 'lml_pwa_install_pending_sync', '1');
      }
    };

    const handleBookingEvent = () => {
      writeStorage(window.localStorage, BOOKING_TRIGGER_KEY, '1');
      setBookingTriggered(true);
    };

    const mql = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = (evt) => {
      if (evt.matches) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('lml:booking-created', handleBookingEvent);
    if (mql?.addEventListener) {
      mql.addEventListener('change', handleDisplayChange);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('lml:booking-created', handleBookingEvent);
      if (mql?.removeEventListener) {
        mql.removeEventListener('change', handleDisplayChange);
      }
    };
  }, [firebaseUser, getToken]);

  // Sync pwaInstalledAt to server if user signs in right after installing while logged out
  useEffect(() => {
    if (!firebaseUser || !isInstalled || typeof window === 'undefined') return;
    const pending = readStorage(window.sessionStorage, 'lml_pwa_install_pending_sync', '') === '1';
    if (!pending) return;
    writeStorage(window.sessionStorage, 'lml_pwa_install_pending_sync', '');
    getToken()
      .then((token) => (token ? recordPwaInstallApi(token) : null))
      .catch(() => {});
  }, [firebaseUser, isInstalled, getToken]);

  const markBookingCreated = useCallback(() => {
    if (typeof window !== 'undefined') {
      writeStorage(window.localStorage, BOOKING_TRIGGER_KEY, '1');
    }
    setBookingTriggered(true);
  }, []);

  const snoozeInstall = useCallback(() => {
    if (typeof window !== 'undefined') {
      writeStorage(window.localStorage, SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS_MS));
    }
    setSnoozed(true);
    setDismissedSession(true);
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return false;
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredPrompt(null);
          return true;
        }
        setDismissedSession(true);
        return false;
      } catch {
        setDismissedSession(true);
        return false;
      }
    }
    if (isIos) {
      setIosGuideOpen(true);
      return false;
    }
    toast('Open your browser menu (⋮ or install icon in the address bar) and choose "Install app".', {
      duration: 5000,
    });
    return false;
  }, [deferredPrompt, isInstalled, isIos]);

  const isQuietRoute =
    pathname.startsWith('/checkout') ||
    (pathname.startsWith('/book') && !pathname.startsWith('/book/success')) ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register');

  // Never show on first visit unless user just booked or opened their dashboard
  const triggeredByActivity = visitCount >= 2 || bookingTriggered || dashboardVisited;
  const canInstallNativelyOrIos = Boolean(deferredPrompt) || isIos;

  const showInstallBanner =
    !isInstalled &&
    !snoozed &&
    !dismissedSession &&
    !isQuietRoute &&
    triggeredByActivity &&
    canInstallNativelyOrIos;

  const value = useMemo(
    () => ({
      isInstalled,
      isIos,
      canPromptNative: Boolean(deferredPrompt),
      showInstallBanner,
      iosGuideOpen,
      setIosGuideOpen,
      triggerInstall,
      snoozeInstall,
      markBookingCreated,
      bumpVisitForTest: () => setVisitCount((v) => v + 1),
    }),
    [
      isInstalled,
      isIos,
      deferredPrompt,
      showInstallBanner,
      iosGuideOpen,
      triggerInstall,
      snoozeInstall,
      markBookingCreated,
    ]
  );

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>;
}

export function usePwaInstallContext() {
  return useContext(PwaInstallContext);
}

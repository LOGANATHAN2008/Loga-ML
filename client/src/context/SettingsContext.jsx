import { doc, onSnapshot } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../config/firebase';
import {
  CLIENT_SETTINGS_DEFAULTS,
  PUBLIC_SETTING_DOC_IDS,
  THEME_PRESETS,
  deepMergeDefaults,
} from '../config/defaults';
import { resolveActiveFestival } from '../data/festivalPresets';

export const SETTINGS_CACHE_KEY = 'lml_settings_cache';
export const SETTINGS_PREVIEW_KEY = 'lml_settings_preview';
export const THEME_MODE_KEY = 'lml_theme';
const SETTINGS_CHANNEL_NAME = 'lml_settings_sync_v1';
const SETTINGS_DOM_EVENT = 'lml:settings-sync';
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function hexToRgbTriplet(hex, fallback = '37 99 235') {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
        .split('')
        .map((c) => c + c)
        .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r} ${g} ${b}`;
}

function getContrastTextHex(bgHex) {
  const clean = (bgHex || '#2563EB').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
        .split('')
        .map((c) => c + c)
        .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#FFFFFF';
  const [r, g, b] = [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.36 ? '#0B1020' : '#FFFFFF';
}

function readCachedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return CLIENT_SETTINGS_DEFAULTS;
    const parsed = JSON.parse(raw);
    const merged = { ...CLIENT_SETTINGS_DEFAULTS };
    for (const id of PUBLIC_SETTING_DOC_IDS) {
      merged[id] = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS[id], parsed?.[id]);
    }
    return merged;
  } catch {
    return CLIENT_SETTINGS_DEFAULTS;
  }
}

function readPreviewOverride() {
  try {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') !== '1') return null;
    const raw = localStorage.getItem(SETTINGS_PREVIEW_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readUserThemePreference() {
  try {
    return localStorage.getItem(THEME_MODE_KEY);
  } catch {
    return null;
  }
}

function loadDynamicGoogleFonts(fonts = {}) {
  if (typeof document === 'undefined') return;
  const heading = fonts.heading || 'Sora';
  const body = fonts.body || 'Inter';
  const tamil = fonts.tamil || 'Noto Sans Tamil';
  const existing = document.getElementById('lml-dynamic-fonts');
  if (!existing && heading === 'Sora' && body === 'Inter' && tamil === 'Noto Sans Tamil') {
    return;
  }

  const families = Array.from(new Set([heading, body, tamil].filter(Boolean)));
  if (families.length === 0) return;

  const queryFamilies = families
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700`)
    .join('&');
  const href = `https://fonts.googleapis.com/css2?${queryFamilies}&display=swap`;

  let linkEl = existing;
  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.id = 'lml-dynamic-fonts';
    linkEl.rel = 'stylesheet';
    document.head.appendChild(linkEl);
  }
  if (linkEl.href !== href) {
    linkEl.href = href;
  }
}

function applyThemeToDocument(themeSettings, isDarkEffective, activeFestival = null) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const defaults = CLIENT_SETTINGS_DEFAULTS.theme;

  let colors = { ...defaults.colors, ...(themeSettings?.colors || {}) };
  let gradients = { ...defaults.gradients, ...(themeSettings?.gradients || {}) };

  if (!activeFestival && isDarkEffective && !themeSettings?.darkModeDefault) {
    const navyPreset = THEME_PRESETS['navy-blue'];
    colors = {
      ...navyPreset.colors,
      primary: colors.primary || navyPreset.colors.primary,
      primaryLight: colors.primaryLight || navyPreset.colors.primaryLight,
      primaryDark: colors.primaryDark || navyPreset.colors.primaryDark,
    };
    gradients = navyPreset.gradients;
  } else if (!activeFestival && !isDarkEffective && themeSettings?.darkModeDefault) {
    const lightPreset = THEME_PRESETS['white-blue'];
    colors = {
      ...lightPreset.colors,
      primary: colors.primary || lightPreset.colors.primary,
      primaryLight: colors.primaryLight || lightPreset.colors.primaryLight,
      primaryDark: colors.primaryDark || lightPreset.colors.primaryDark,
    };
    gradients = lightPreset.gradients;
  }

  root.style.setProperty('--color-bg', hexToRgbTriplet(colors.bg, '255 255 255'));
  root.style.setProperty('--color-surface', hexToRgbTriplet(colors.surface, '255 255 255'));
  root.style.setProperty('--color-surface2', hexToRgbTriplet(colors.surface2, '239 246 255'));
  root.style.setProperty('--color-primary', hexToRgbTriplet(colors.primary, '37 99 235'));
  root.style.setProperty(
    '--color-primary-light',
    hexToRgbTriplet(colors.primaryLight, '59 130 246')
  );
  root.style.setProperty(
    '--color-primary-dark',
    hexToRgbTriplet(colors.primaryDark, '29 78 216')
  );
  root.style.setProperty('--color-text', hexToRgbTriplet(colors.text, '15 23 42'));
  root.style.setProperty('--color-muted', hexToRgbTriplet(colors.muted, '71 85 105'));
  root.style.setProperty('--color-success', hexToRgbTriplet(colors.success, '22 163 74'));
  root.style.setProperty('--color-danger', hexToRgbTriplet(colors.danger, '220 38 38'));
  root.style.setProperty('--color-border', hexToRgbTriplet(colors.border, '191 219 254'));
  root.style.setProperty('--btn-text', getContrastTextHex(colors.primary));

  if (gradients.button) {
    root.style.setProperty('--btn-gradient', gradients.button);
  } else {
    root.style.setProperty(
      '--btn-gradient',
      `linear-gradient(135deg, ${colors.primaryLight}, ${colors.primary} 55%, ${colors.primaryDark})`
    );
  }
  if (gradients.accent) {
    root.style.setProperty('--accent-gradient', gradients.accent);
  }

  const fonts = { ...defaults.fonts, ...(themeSettings?.fonts || {}) };
  root.style.setProperty(
    '--font-heading',
    `'${fonts.heading}', '${fonts.tamil}', sans-serif`
  );
  root.style.setProperty('--font-body', `'${fonts.body}', '${fonts.tamil}', sans-serif`);
  loadDynamicGoogleFonts(fonts);

  const radius = { ...defaults.radius, ...(themeSettings?.radius || {}) };
  root.style.setProperty('--radius-card', radius.card || '18px');
  root.style.setProperty('--radius-btn', radius.button || '12px');
  root.style.setProperty('--radius-input', radius.input || '12px');
  root.style.setProperty('--shadow-card', themeSettings?.shadow || defaults.shadow);

  const animEnabled = themeSettings?.animations?.enabled !== false;
  const speedMap = { slow: '340ms', normal: '200ms', fast: '120ms' };
  root.style.setProperty(
    '--anim-speed',
    animEnabled ? speedMap[themeSettings?.animations?.speed] || '200ms' : '0ms'
  );

  if (isDarkEffective) {
    root.setAttribute('data-dark-theme', 'true');
  } else {
    root.removeAttribute('data-dark-theme');
  }

  if (activeFestival?.id) {
    root.setAttribute('data-festival-theme', activeFestival.id);
  } else {
    root.removeAttribute('data-festival-theme');
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta && colors.primary) {
    themeColorMeta.setAttribute('content', colors.primary);
  }
}

export function publishLocalSettingsUpdate(docId, data) {
  if (typeof window === 'undefined' || !PUBLIC_SETTING_DOC_IDS.includes(docId)) return;
  const mergedDoc = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS[docId], data || {});
  try {
    const cached = readCachedSettings();
    const nextCache = { ...cached, [docId]: mergedDoc };
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(nextCache));
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(
    new CustomEvent(SETTINGS_DOM_EVENT, { detail: { docId, data: mergedDoc } })
  );

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
      ch.postMessage({ docId, data: mergedDoc });
      ch.close();
    } catch {
      // ignore broadcast errors
    }
  }
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [rawSettings, setRawSettings] = useState(() => readCachedSettings());
  const [previewOverride, setPreviewOverride] = useState(() => readPreviewOverride());
  const [userDarkMode, setUserDarkMode] = useState(() => {
    const saved = readUserThemePreference();
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return null;
  });
  const [loadedCount, setLoadedCount] = useState(0);
  const saveCacheTimerRef = useRef(null);
  const latestSettingsRef = useRef(rawSettings);
  const lastThemeSigRef = useRef('');
  const snapshotErroredRef = useRef(false);

  const applyDocUpdate = useCallback((docId, data, persistToStorage = true) => {
    if (!PUBLIC_SETTING_DOC_IDS.includes(docId)) return;
    const mergedDoc = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS[docId], data || {});
    setRawSettings((prev) => {
      if (JSON.stringify(prev[docId]) === JSON.stringify(mergedDoc)) {
        return prev;
      }
      const next = { ...prev, [docId]: mergedDoc };
      latestSettingsRef.current = next;
      if (persistToStorage) {
        if (saveCacheTimerRef.current) clearTimeout(saveCacheTimerRef.current);
        saveCacheTimerRef.current = setTimeout(() => {
          try {
            localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(latestSettingsRef.current));
          } catch {
            // ignore storage errors
          }
        }, 80);
      }
      return next;
    });
  }, []);

  const syncPublicFromServer = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/settings/public`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      const map = json?.data;
      if (!map || typeof map !== 'object') return;
      setRawSettings((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const docId of PUBLIC_SETTING_DOC_IDS) {
          if (map[docId]) {
            const mergedDoc = deepMergeDefaults(CLIENT_SETTINGS_DEFAULTS[docId], map[docId]);
            if (JSON.stringify(prev[docId]) !== JSON.stringify(mergedDoc)) {
              next[docId] = mergedDoc;
              changed = true;
            }
          }
        }
        if (!changed) return prev;
        latestSettingsRef.current = next;
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    } catch {
      // silent non-fatal fallback
    }
  }, []);

  useEffect(() => {
    const unsubs = PUBLIC_SETTING_DOC_IDS.map((docId) =>
      onSnapshot(
        doc(db, 'settings', docId),
        (snap) => {
          const data = snap.exists() ? snap.data() : {};
          applyDocUpdate(docId, data, true);
          setLoadedCount((c) => Math.min(PUBLIC_SETTING_DOC_IDS.length, c + 1));
        },
        () => {
          snapshotErroredRef.current = true;
          setLoadedCount((c) => Math.min(PUBLIC_SETTING_DOC_IDS.length, c + 1));
        }
      )
    );

    // Initial fast HTTP sync ensures live Firestore values load even if client rules lag behind server
    syncPublicFromServer();

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
        channel.onmessage = (event) => {
          const msg = event?.data;
          if (msg?.docId && msg.data) {
            applyDocUpdate(msg.docId, msg.data, true);
          }
        };
      } catch {
        // ignore unsupported BroadcastChannel environments
      }
    }

    const onDomSync = (event) => {
      const msg = event?.detail;
      if (msg?.docId && msg.data) {
        applyDocUpdate(msg.docId, msg.data, false);
      }
    };

    const onStorage = (e) => {
      if (e.key === SETTINGS_PREVIEW_KEY) {
        setPreviewOverride(readPreviewOverride());
      } else if (e.key === SETTINGS_CACHE_KEY && e.newValue) {
        setRawSettings(readCachedSettings());
      }
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        syncPublicFromServer();
      }
    };

    const fallbackPollId = window.setInterval(() => {
      if (snapshotErroredRef.current && document.visibilityState === 'visible') {
        syncPublicFromServer();
      }
    }, 5000);

    window.addEventListener(SETTINGS_DOM_EVENT, onDomSync);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', syncPublicFromServer);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      unsubs.forEach((unsub) => unsub());
      if (channel) channel.close();
      window.removeEventListener(SETTINGS_DOM_EVENT, onDomSync);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', syncPublicFromServer);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.clearInterval(fallbackPollId);
      if (saveCacheTimerRef.current) clearTimeout(saveCacheTimerRef.current);
    };
  }, [applyDocUpdate, syncPublicFromServer]);

  const mergedSettings = useMemo(() => {
    if (!previewOverride) return rawSettings;
    const out = { ...rawSettings };
    for (const [docId, draft] of Object.entries(previewOverride)) {
      if (PUBLIC_SETTING_DOC_IDS.includes(docId)) {
        out[docId] = deepMergeDefaults(rawSettings[docId] || CLIENT_SETTINGS_DEFAULTS[docId], draft);
      }
    }
    return out;
  }, [rawSettings, previewOverride]);

  const baseTheme = mergedSettings.theme || CLIENT_SETTINGS_DEFAULTS.theme;
  const site = mergedSettings.site || CLIENT_SETTINGS_DEFAULTS.site;

  const urlSearch = typeof window !== 'undefined' ? window.location.search : '';
  const activeFestival = useMemo(
    () => resolveActiveFestival(mergedSettings.festivals, urlSearch),
    [mergedSettings.festivals, urlSearch]
  );

  const theme = useMemo(() => {
    if (!activeFestival) return baseTheme;
    return {
      ...baseTheme,
      colors: { ...baseTheme.colors, ...(activeFestival.colors || {}) },
      gradients: { ...baseTheme.gradients, ...(activeFestival.gradients || {}) },
      darkModeDefault: Boolean(activeFestival.darkMode),
    };
  }, [baseTheme, activeFestival]);

  const effectiveSettings = useMemo(() => {
    if (!activeFestival) return mergedSettings;
    return {
      ...mergedSettings,
      theme,
    };
  }, [mergedSettings, theme, activeFestival]);

  const isDarkEffective = activeFestival
    ? Boolean(activeFestival.darkMode)
    : userDarkMode !== null && theme.allowThemeToggle
      ? userDarkMode
      : Boolean(theme.darkModeDefault);

  useEffect(() => {
    const sig = JSON.stringify({
      colors: theme?.colors,
      gradients: theme?.gradients,
      fonts: theme?.fonts,
      radius: theme?.radius,
      shadow: theme?.shadow,
      animations: theme?.animations,
      darkModeDefault: theme?.darkModeDefault,
      isDarkEffective,
      festivalId: activeFestival?.id || '',
    });
    if (lastThemeSigRef.current === sig) return;
    lastThemeSigRef.current = sig;
    applyThemeToDocument(theme, isDarkEffective, activeFestival);
  }, [theme, isDarkEffective, activeFestival]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (site?.favicon) {
      const iconLink = document.querySelector('link[rel="icon"][type="image/svg+xml"]') ||
        document.querySelector('link[rel="icon"]');
      if (iconLink && iconLink.getAttribute('href') !== site.favicon) {
        iconLink.setAttribute('href', site.favicon);
      }
    }
    if (site?.brand) {
      const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleTitle && appleTitle.getAttribute('content') !== site.brand) {
        appleTitle.setAttribute('content', site.brand);
      }
    }
  }, [site?.favicon, site?.brand]);

  const toggleDarkMode = useCallback(() => {
    setUserDarkMode((prev) => {
      const next = prev === null ? !Boolean(theme.darkModeDefault) : !prev;
      try {
        localStorage.setItem(THEME_MODE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [theme.darkModeDefault]);

  return (
    <SettingsContext.Provider
      value={{
        settings: effectiveSettings,
        activeFestival,
        isPreviewMode: Boolean(previewOverride) || Boolean(new URLSearchParams(urlSearch).get('previewFestival')),
        loading: loadedCount === 0,
        isDarkEffective,
        toggleDarkMode,
        publishSetting: publishLocalSettingsUpdate,
        refreshSettings: syncPublicFromServer,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(section = null) {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    return section ? CLIENT_SETTINGS_DEFAULTS[section] : CLIENT_SETTINGS_DEFAULTS;
  }
  return section ? ctx.settings[section] || CLIENT_SETTINGS_DEFAULTS[section] : ctx.settings;
}

export function useActiveFestival() {
  const ctx = useContext(SettingsContext);
  return ctx?.activeFestival || null;
}

export function useSettingsMeta() {
  const ctx = useContext(SettingsContext);
  return (
    ctx || {
      settings: CLIENT_SETTINGS_DEFAULTS,
      activeFestival: null,
      isPreviewMode: false,
      loading: false,
      isDarkEffective: false,
      toggleDarkMode: () => { },
      publishSetting: publishLocalSettingsUpdate,
      refreshSettings: async () => { },
    }
  );
}

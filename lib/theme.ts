/**
 * Theme preference store ('system' | 'light' | 'dark') with consent-gated
 * localStorage persistence and live OS `prefers-color-scheme` tracking.
 *
 * Follows the same `useSyncExternalStore` + `lib/consent.ts` pattern as
 * `lib/voice-clips.ts`.
 */

import { CONSENT_CHANGED_EVENT, hasCategoryConsent } from './consent';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeOption {
  id: ThemePreference;
  label: string;
  description: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'system',
    label: 'Sistema',
    description: 'Se adapta automáticamente a la apariencia de tu dispositivo.',
  },
  {
    id: 'light',
    label: 'Claro',
    description: 'Superficies luminosas con acentos violetas suaves.',
  },
  {
    id: 'dark',
    label: 'Oscuro',
    description: 'Tonos profundos y confortables para poca luz.',
  },
];

export const DEFAULT_THEME: ThemePreference = 'system';
export const THEME_STORAGE_KEY = 'vitalia-theme';
export const THEME_CHANGED_EVENT = 'vitalia-theme-changed';

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  light: '#B571DE',
  dark: '#120f18',
};

let sessionTheme: ThemePreference | null = null;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return getSystemPrefersDark() ? 'dark' : 'light';
}

export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  if (!hasCategoryConsent('preferences')) {
    return sessionTheme ?? DEFAULT_THEME;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) return stored;
    if (sessionTheme) {
      window.localStorage.setItem(THEME_STORAGE_KEY, sessionTheme);
      return sessionTheme;
    }
    return DEFAULT_THEME;
  } catch {
    return sessionTheme ?? DEFAULT_THEME;
  }
}

export function getThemeServerSnapshot(): ThemePreference {
  return DEFAULT_THEME;
}

export function applyThemeToDocument(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference);
  if (typeof document === 'undefined') return resolved;

  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themePreference = preference;

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = THEME_META_COLORS[resolved];
  }

  return resolved;
}

export function setThemePreference(theme: ThemePreference): void {
  if (typeof window === 'undefined') return;
  sessionTheme = theme;
  if (hasCategoryConsent('preferences')) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* storage unavailable: the choice still applies for this session */
    }
  }
  applyThemeToDocument(theme);
  window.dispatchEvent(
    new CustomEvent<ThemePreference>(THEME_CHANGED_EVENT, { detail: theme }),
  );
}

/** Keeps React in sync with changes made here, in another tab, or by OS theme. */
export function subscribeThemePreference(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      applyThemeToDocument(getThemePreference());
      onChange();
    }
  };

  const handleConsentChange = () => {
    if (!hasCategoryConsent('preferences')) {
      sessionTheme = null;
    }
    applyThemeToDocument(getThemePreference());
    onChange();
  };

  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  const handleMediaChange = () => {
    if (getThemePreference() === 'system') {
      applyThemeToDocument('system');
      onChange();
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_CHANGED_EVENT, onChange);
  window.addEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);
  mediaQuery?.addEventListener('change', handleMediaChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_CHANGED_EVENT, onChange);
    window.removeEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);
    mediaQuery?.removeEventListener('change', handleMediaChange);
  };
}

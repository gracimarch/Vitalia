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
  dark: '#131215',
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

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

const THEME_TRANSITION_MS = 600;
const THEME_TRANSITION_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * Updates the theme preference with a full-screen circular reveal when the
 * View Transitions API is available. Falls back to an instant swap when
 * unsupported or when the user prefers reduced motion.
 */
export function setThemePreferenceWithTransition(
  theme: ThemePreference,
  origin?: ThemeTransitionOrigin,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    setThemePreference(theme);
    return;
  }

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canTransition =
    !prefersReduced &&
    typeof (document as Document & { startViewTransition?: unknown }).startViewTransition === 'function';

  if (!canTransition) {
    setThemePreference(theme);
    return;
  }

  const root = document.documentElement;
  root.dataset.themeTransition = 'circle';

  let transition: { finished: Promise<unknown>; ready: Promise<unknown> };
  try {
    transition = (document as unknown as {
      startViewTransition: (cb: () => void) => {
        finished: Promise<unknown>;
        ready: Promise<unknown>;
      };
    }).startViewTransition(() => {
      setThemePreference(theme);
    });
  } catch {
    delete root.dataset.themeTransition;
    setThemePreference(theme);
    return;
  }

  transition.finished.finally(() => {
    delete root.dataset.themeTransition;
  });

  if (!origin) return;

  void transition.ready.then(() => {
    const maxX = Math.max(origin.x, window.innerWidth - origin.x);
    const maxY = Math.max(origin.y, window.innerHeight - origin.y);
    const radius = Math.hypot(maxX, maxY);

    root.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      {
        duration: THEME_TRANSITION_MS,
        easing: THEME_TRANSITION_EASE,
        pseudoElement: '::view-transition-new(root)',
      },
    );
  }).catch(() => {
    /* transition was skipped */
  });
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

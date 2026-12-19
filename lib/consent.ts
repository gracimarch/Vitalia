'use client';

export type ConsentCategory = 'necessary' | 'preferences' | 'analytics';

export interface ConsentPreferences {
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  version: number;
  updatedAt: string;
}

export type ConsentSnapshot = ConsentPreferences | null | undefined;

export const CONSENT_COOKIE_NAME = 'vitalia_consent';
export const CONSENT_VERSION = 1;
const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

export const CONSENT_CHANGED_EVENT = 'vitalia:consent-changed';
export const CONSENT_OPEN_EVENT = 'vitalia:open-cookie-settings';

const OPTIONAL_PREFERENCE_STORAGE_KEYS = [
  'vitalia-voice',
  'vitalia-theme',
  'vitalia-visual-effects',
] as const;

let cachedRawCookie: string | null | undefined;
let cachedParsedConsent: ConsentPreferences | null = null;

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const entries = document.cookie ? document.cookie.split('; ') : [];
  for (const entry of entries) {
    if (entry.startsWith(prefix)) {
      return entry.slice(prefix.length);
    }
  }
  return null;
}

function parseConsentPayload(rawValue: string | null): ConsentPreferences | null {
  if (!rawValue) return null;
  try {
    const decoded = decodeURIComponent(rawValue);
    const parsed = JSON.parse(decoded) as Partial<ConsentPreferences> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.preferences !== 'boolean' || typeof parsed.analytics !== 'boolean') {
      return null;
    }
    if (parsed.version !== CONSENT_VERSION) {
      return null;
    }
    return {
      necessary: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      version: CONSENT_VERSION,
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt
          ? parsed.updatedAt
          : new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * Returns the persisted consent choice for the current browser, or `null`
 * if the user has not made a choice yet (or if the stored cookie is invalid/outdated).
 * Cached by raw cookie string so `useSyncExternalStore` receives stable references.
 */
export function getConsentSnapshot(): ConsentPreferences | null {
  if (typeof document === 'undefined') return null;
  const raw = readCookieValue(CONSENT_COOKIE_NAME);
  if (raw === cachedRawCookie) {
    return cachedParsedConsent;
  }
  cachedRawCookie = raw;
  cachedParsedConsent = parseConsentPayload(raw);
  return cachedParsedConsent;
}

/**
 * Server snapshot for `useSyncExternalStore`. Returning `undefined` prevents
 * rendering the consent banner during SSR/hydration before checking cookies.
 */
export function getConsentServerSnapshot(): ConsentSnapshot {
  return undefined;
}

export function hasCategoryConsent(category: ConsentCategory): boolean {
  if (category === 'necessary') return true;
  const snapshot = getConsentSnapshot();
  if (!snapshot) return false;
  return Boolean(snapshot[category]);
}

function writeConsentCookie(payload: ConsentPreferences): void {
  if (typeof document === 'undefined') return;
  const serialized = encodeURIComponent(JSON.stringify(payload));
  const attributes = [
    `${CONSENT_COOKIE_NAME}=${serialized}`,
    'Path=/',
    `Max-Age=${CONSENT_MAX_AGE_SECONDS}`,
    'SameSite=Lax',
  ];
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    attributes.push('Secure');
  }
  document.cookie = attributes.join('; ');
  cachedRawCookie = serialized;
  cachedParsedConsent = payload;
}

function clearOptionalPreferenceStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of OPTIONAL_PREFERENCE_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* ignore unavailable storage */
  }
}

function expireCookie(name: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`;

  const hostname = window.location.hostname;
  if (!hostname || hostname === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    return;
  }

  const parts = hostname.split('.');
  for (let i = 0; i <= parts.length - 2; i += 1) {
    const domain = parts.slice(i).join('.');
    document.cookie = `${name}=; Path=/; Domain=.${domain}; Max-Age=0; SameSite=Lax${secureFlag}`;
    document.cookie = `${name}=; Path=/; Domain=${domain}; Max-Age=0; SameSite=Lax${secureFlag}`;
  }
}

export function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined') return;
  const entries = document.cookie ? document.cookie.split('; ') : [];
  for (const entry of entries) {
    const eqIndex = entry.indexOf('=');
    const name = eqIndex >= 0 ? entry.slice(0, eqIndex) : entry;
    if (
      name === '_ga' ||
      name === '_gid' ||
      name === '_gat' ||
      name.startsWith('_ga_') ||
      name.startsWith('_gat_')
    ) {
      expireCookie(name);
    }
  }
}

export function saveConsent(input: {
  preferences: boolean;
  analytics: boolean;
}): ConsentPreferences {
  const next: ConsentPreferences = {
    necessary: true,
    preferences: Boolean(input.preferences),
    analytics: Boolean(input.analytics),
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };

  writeConsentCookie(next);

  if (!next.preferences) {
    clearOptionalPreferenceStorage();
  }
  if (!next.analytics) {
    clearAnalyticsCookies();
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<ConsentPreferences>(CONSENT_CHANGED_EVENT, { detail: next }));
  }

  return next;
}

export function subscribeConsent(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleChange = () => {
    cachedRawCookie = undefined;
    onStoreChange();
  };

  window.addEventListener(CONSENT_CHANGED_EVENT, handleChange);
  window.addEventListener('focus', handleChange);

  return () => {
    window.removeEventListener(CONSENT_CHANGED_EVENT, handleChange);
    window.removeEventListener('focus', handleChange);
  };
}

export function openCookieSettings(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}

export function subscribeOpenCookieSettings(onOpen: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
  return () => {
    window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  };
}

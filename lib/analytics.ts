'use client';

import { clearAnalyticsCookies, hasCategoryConsent } from './consent';

const RAW_GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? '';

/**
 * Validates that a GA4 measurement ID follows the expected format (`G-XXXXXXXXXX`)
 * when provided via environment variables.
 */
export const GA_MEASUREMENT_ID = /^G-[A-Z0-9]+$/i.test(RAW_GA_ID) ? RAW_GA_ID : '';

const GA_SCRIPT_ID = 'vitalia-ga4-script';

/**
 * Keys that must never leave the client to third-party analytics services
 * (PII, credentials, health/wellness questionnaire answers, daily logs).
 */
const BLOCKED_ANALYTICS_KEYS = new Set([
  'email',
  'name',
  'firstname',
  'lastname',
  'uid',
  'userid',
  'phone',
  'age',
  'gender',
  'mood',
  'gratitude',
  'mobilityneeds',
  'dietaryrestrictions',
  'otherrestriction',
  'stresslevel',
  'energylevel',
  'sleepchallenges',
  'emotionalneeds',
  'obstaculos',
  'objetivos',
  'password',
  'token',
  'idtoken',
]);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

export function isAnalyticsConfigured(): boolean {
  return GA_MEASUREMENT_ID.length > 0;
}

function setGaDisabledFlag(disabled: boolean): void {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;
  window[`ga-disable-${GA_MEASUREMENT_ID}`] = disabled;
}

export function disableGoogleAnalytics(): void {
  setGaDisabledFlag(true);
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
  clearAnalyticsCookies();
}

export function ensureGoogleAnalyticsInitialized(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!GA_MEASUREMENT_ID || !hasCategoryConsent('analytics')) return false;

  setGaDisabledFlag(false);

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  const alreadyInjected = Boolean(document.getElementById(GA_SCRIPT_ID));
  if (!alreadyInjected) {
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, {
      send_page_view: false,
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = document.createElement('script');
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  } else {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }

  return true;
}

function sanitizeEventParams(
  params?: Record<string, string | number | boolean>,
): Record<string, string | number | boolean> {
  if (!params) return {};
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (BLOCKED_ANALYTICS_KEYS.has(key.toLowerCase())) continue;
    if (typeof value === 'string' && value.includes('@')) continue;
    clean[key] = value;
  }
  return clean;
}

/**
 * Records an anonymous page view using only the pathname (never query strings or hashes).
 */
export function trackPageView(pathname: string): void {
  if (typeof window === 'undefined') return;
  if (!hasCategoryConsent('analytics')) return;
  if (!ensureGoogleAnalyticsInitialized()) return;

  const cleanPath = pathname.split('?')[0].split('#')[0] || '/';
  window.gtag?.('event', 'page_view', {
    page_path: cleanPath,
  });
}

/**
 * Records an anonymous, non-PII usage event only when analytics consent is active.
 */
export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;
  if (!hasCategoryConsent('analytics')) return;
  if (!ensureGoogleAnalyticsInitialized()) return;

  window.gtag?.('event', eventName, sanitizeEventParams(params));
}

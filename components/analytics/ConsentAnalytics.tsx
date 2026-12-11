'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { SpeedInsights } from '@vercel/speed-insights/next';
import {
  getConsentServerSnapshot,
  getConsentSnapshot,
  subscribeConsent,
} from '@/lib/consent';
import {
  disableGoogleAnalytics,
  isAnalyticsConfigured,
  trackPageView,
} from '@/lib/analytics';

function sanitizeSpeedInsightsEvent<
  T extends { type: 'vital'; url: string; route?: string },
>(event: T): T {
  try {
    const parsed = new URL(event.url);
    return {
      ...event,
      url: `${parsed.origin}${parsed.pathname}`,
    };
  } catch {
    return event;
  }
}

export default function ConsentAnalytics() {
  const pathname = usePathname();
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );

  const analyticsEnabled = Boolean(consent?.analytics);

  useEffect(() => {
    if (consent === undefined) return;

    if (!analyticsEnabled) {
      disableGoogleAnalytics();
      return;
    }

    if (isAnalyticsConfigured()) {
      trackPageView(pathname || '/');
    }
  }, [consent, analyticsEnabled, pathname]);

  if (!analyticsEnabled) return null;

  return <SpeedInsights beforeSend={sanitizeSpeedInsightsEvent} />;
}

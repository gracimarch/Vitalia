'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  applyThemeToDocument,
  getThemePreference,
  getThemeServerSnapshot,
  subscribeThemePreference,
} from '@/lib/theme';

/**
 * Keeps `document.documentElement.dataset.theme` and `meta[name="theme-color"]`
 * synchronized with user preference, consent changes, other tabs, and OS
 * `prefers-color-scheme` changes.
 */
export default function ThemeSync() {
  const theme = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemeServerSnapshot,
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return null;
}

'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  applyThemeToDocument,
  getThemePreference,
  getThemeServerSnapshot,
  subscribeThemePreference,
} from '@/lib/theme';
import {
  applyVisualEffectsToDocument,
  getVisualEffectsPreference,
  getVisualEffectsServerSnapshot,
  subscribeVisualEffectsPreference,
} from '@/lib/visual-effects';

/**
 * Keeps `document.documentElement.dataset.theme`, `dataset.visualEffects`,
 * and `meta[name="theme-color"]` synchronized with user preferences,
 * consent changes, other tabs, and OS `prefers-color-scheme` changes.
 */
export default function ThemeSync() {
  const theme = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemeServerSnapshot,
  );
  const visualEffects = useSyncExternalStore(
    subscribeVisualEffectsPreference,
    getVisualEffectsPreference,
    getVisualEffectsServerSnapshot,
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    applyVisualEffectsToDocument(visualEffects);
  }, [visualEffects]);

  return null;
}

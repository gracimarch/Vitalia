'use client';

/**
 * Device-scoped visual-effects preference ('full' | 'reduced') with
 * consent-gated localStorage persistence, mirroring `lib/theme.ts`.
 */

import { useSyncExternalStore } from 'react';
import { CONSENT_CHANGED_EVENT, hasCategoryConsent } from './consent';

export type VisualEffectsMode = 'full' | 'reduced';

export interface VisualEffectsOption {
  id: VisualEffectsMode;
  label: string;
  description: string;
}

export const VISUAL_EFFECTS_OPTIONS: VisualEffectsOption[] = [
  {
    id: 'full',
    label: 'Efectos completos',
    description:
      'Shaders orgánicos WebGL, nubes en movimiento, vegetación interactiva y animaciones completas.',
  },
  {
    id: 'reduced',
    label: 'Modo ligero',
    description:
      'Desactiva shaders WebGL y animaciones pesadas para priorizar fluidez y batería en dispositivos sencillos.',
  },
];

export const DEFAULT_VISUAL_EFFECTS: VisualEffectsMode = 'full';
export const VISUAL_EFFECTS_STORAGE_KEY = 'vitalia-visual-effects';
export const VISUAL_EFFECTS_CHANGED_EVENT = 'vitalia-visual-effects-changed';

let sessionVisualEffects: VisualEffectsMode | null = null;

export function isVisualEffectsMode(value: unknown): value is VisualEffectsMode {
  return value === 'full' || value === 'reduced';
}

export function getVisualEffectsPreference(): VisualEffectsMode {
  if (typeof window === 'undefined') return DEFAULT_VISUAL_EFFECTS;
  if (!hasCategoryConsent('preferences')) {
    return sessionVisualEffects ?? DEFAULT_VISUAL_EFFECTS;
  }
  try {
    const stored = window.localStorage.getItem(VISUAL_EFFECTS_STORAGE_KEY);
    if (isVisualEffectsMode(stored)) return stored;
    if (sessionVisualEffects) {
      window.localStorage.setItem(VISUAL_EFFECTS_STORAGE_KEY, sessionVisualEffects);
      return sessionVisualEffects;
    }
    return DEFAULT_VISUAL_EFFECTS;
  } catch {
    return sessionVisualEffects ?? DEFAULT_VISUAL_EFFECTS;
  }
}

export function getVisualEffectsServerSnapshot(): VisualEffectsMode {
  return DEFAULT_VISUAL_EFFECTS;
}

export function applyVisualEffectsToDocument(mode: VisualEffectsMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.visualEffects = mode;
}

export function setVisualEffectsPreference(mode: VisualEffectsMode): void {
  if (typeof window === 'undefined') return;
  sessionVisualEffects = mode;
  if (hasCategoryConsent('preferences')) {
    try {
      window.localStorage.setItem(VISUAL_EFFECTS_STORAGE_KEY, mode);
    } catch {
      /* storage unavailable: the choice still applies for this session */
    }
  }
  applyVisualEffectsToDocument(mode);
  window.dispatchEvent(
    new CustomEvent<VisualEffectsMode>(VISUAL_EFFECTS_CHANGED_EVENT, {
      detail: mode,
    }),
  );
}

export function subscribeVisualEffectsPreference(
  onChange: () => void,
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === VISUAL_EFFECTS_STORAGE_KEY) {
      applyVisualEffectsToDocument(getVisualEffectsPreference());
      onChange();
    }
  };

  const handleConsentChange = () => {
    if (!hasCategoryConsent('preferences')) {
      sessionVisualEffects = null;
    }
    applyVisualEffectsToDocument(getVisualEffectsPreference());
    onChange();
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(VISUAL_EFFECTS_CHANGED_EVENT, onChange);
  window.addEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(VISUAL_EFFECTS_CHANGED_EVENT, onChange);
    window.removeEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);
  };
}

export function useVisualEffectsMode(): VisualEffectsMode {
  return useSyncExternalStore(
    subscribeVisualEffectsPreference,
    getVisualEffectsPreference,
    getVisualEffectsServerSnapshot,
  );
}

export function useReducedVisualEffects(): boolean {
  return useVisualEffectsMode() === 'reduced';
}

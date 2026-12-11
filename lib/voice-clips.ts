/**
 * Voice catalog and clip naming shared by the browser player, the settings UI
 * and the asset generator.
 *
 * Every line is pre-rendered to a static MP3 keyed by a hash of its text, so
 * playback no longer depends on the voices installed in the user's browser.
 */

import { CONSENT_CHANGED_EVENT, hasCategoryConsent } from './consent';

export type VoiceId = 'dalia' | 'jorge';

export interface VoiceOption {
  id: VoiceId;
  label: string;
  description: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'dalia',
    label: 'Dalia',
    description: 'Voz femenina · español de México',
  },
  {
    id: 'jorge',
    label: 'Jorge',
    description: 'Voz masculina · español de México',
  },
];

export const DEFAULT_VOICE: VoiceId = 'dalia';

const VOICE_STORAGE_KEY = 'vitalia-voice';

const VOICE_PREFERENCE_EVENT = 'vitalia-voice-changed';

let sessionVoice: VoiceId | null = null;

export function isVoiceId(value: unknown): value is VoiceId {
  return value === 'dalia' || value === 'jorge';
}

export function getVoicePreference(): VoiceId {
  if (typeof window === 'undefined') return DEFAULT_VOICE;
  if (!hasCategoryConsent('preferences')) {
    return sessionVoice ?? DEFAULT_VOICE;
  }
  try {
    const stored = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (isVoiceId(stored)) return stored;
    if (sessionVoice) {
      window.localStorage.setItem(VOICE_STORAGE_KEY, sessionVoice);
      return sessionVoice;
    }
    return DEFAULT_VOICE;
  } catch {
    return sessionVoice ?? DEFAULT_VOICE;
  }
}

export function setVoicePreference(voice: VoiceId) {
  if (typeof window === 'undefined') return;
  sessionVoice = voice;
  if (hasCategoryConsent('preferences')) {
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, voice);
    } catch {
      /* storage unavailable: the choice still applies for this session */
    }
  }
  window.dispatchEvent(
    new CustomEvent<VoiceId>(VOICE_PREFERENCE_EVENT, { detail: voice }),
  );
}

/** Keeps React in sync with changes made here, in another tab or another component. */
export function subscribeVoicePreference(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === VOICE_STORAGE_KEY) onChange();
  };
  const handleConsentChange = () => {
    if (!hasCategoryConsent('preferences')) {
      sessionVoice = null;
    }
    onChange();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(VOICE_PREFERENCE_EVENT, onChange);
  window.addEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(VOICE_PREFERENCE_EVENT, onChange);
    window.removeEventListener(CONSENT_CHANGED_EVENT, handleConsentChange);
  };
}

/** Normalises text exactly the same way on both sides of the build. */
export function normalizeSpeechText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * FNV-1a (32-bit) over UTF-8 bytes. Small, synchronous and identical in the
 * browser and in Node, so the clip path can be resolved without a manifest.
 */
export function clipHash(text: string): string {
  const bytes = new TextEncoder().encode(normalizeSpeechText(text));
  let hash = 0x811c9dc5;
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= bytes[index];
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function clipUrl(voice: VoiceId, text: string): string {
  return `/assets/audios/voces/${voice}/${clipHash(text)}.mp3`;
}

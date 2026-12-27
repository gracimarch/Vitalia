import type { User } from 'firebase/auth';
import {
  normalizeProfile,
  NO_RESTRICTION,
  NO_MOBILITY_LIMIT,
  type ProfilePreferences,
  type UserProfile,
} from './user-profile';

/**
 * Local-only testing helpers.
 *
 * Everything in this module is gated behind `isLocalDevMode()`, which requires
 * BOTH `NODE_ENV === 'development'` and the explicit
 * `NEXT_PUBLIC_LOCAL_DEV_MODE="true"` environment variable. Production builds
 * always return false, so the dev user can never leak into a real deployment.
 */
export function isLocalDevMode(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_LOCAL_DEV_MODE === 'true'
  );
}

/** Backwards-compatible alias used across the app. */
export const isLocalDev = isLocalDevMode;

export const DEV_USER_ID = 'dev';
export const DEV_USER_EMAIL = 'dev@vitalia.local';
export const DEV_PROFILE_STORAGE_KEY = 'vitalia-dev-profile-v1';

/**
 * Fixed default preferences for the local "dev" user. They are only used to
 * seed a brand-new local profile; later edits made from settings are kept.
 */
export const DEV_DEFAULT_PREFERENCES: ProfilePreferences = {
  dailyReminder: true,
  reminderTime: '09:00',
  breakfastTime: '08:00',
  lunchTime: '13:00',
  snackTime: '16:30',
  dinnerTime: '20:00',
  weeklySummary: true,
  personalizedTips: true,
  newsletter: false,
};

/**
 * Mock Firebase user used in local dev mode. It is a plain object and never
 * talks to Firebase Authentication.
 */
export const DEV_USER = {
  uid: DEV_USER_ID,
  email: DEV_USER_EMAIL,
  displayName: 'Dev Vitalia',
  photoURL: null,
  emailVerified: true,
  isAnonymous: false,
  phoneNumber: null,
  providerId: 'firebase',
  tenantId: null,
  metadata: {
    creationTime: '2024-01-01T00:00:00.000Z',
    lastSignInTime: new Date().toISOString(),
  },
  providerData: [],
  refreshToken: '',
  delete: async () => {},
  getIdToken: async () => 'mock-dev-token',
  getIdTokenResult: async () => ({
    token: 'mock-dev-token',
    signInProvider: 'custom',
    claims: {},
    authTime: '2024-01-01T00:00:00.000Z',
    issuedAtTime: '2024-01-01T00:00:00.000Z',
    expirationTime: '2099-01-01T00:00:00.000Z',
  }),
  reload: async () => {},
  toJSON: () => ({ uid: DEV_USER_ID, email: DEV_USER_EMAIL }),
} as unknown as User;

export function isDevUserId(uid?: string | null): boolean {
  return isLocalDevMode() && uid === DEV_USER_ID;
}

export function createDevProfile(
  overrides?: Partial<UserProfile>,
): UserProfile {
  return normalizeProfile({
    email: DEV_USER_EMAIL,
    firstName: 'Dev',
    lastName: 'Vitalia',
    country: 'España',
    age: 32,
    mobilityNeeds: [NO_MOBILITY_LIMIT],
    physicalActivity: 'Moderado',
    sessionDurationPref: 'medium',
    workoutEnvironment: ['home_no_gear'],
    dietType: 'omnivore',
    dietaryRestrictions: [NO_RESTRICTION],
    otherRestriction: '',
    objetivos: ['reduce_stress', 'improve_sleep', 'more_energy'],
    obstaculos: ['lack_of_time'],
    stressLevel: 'moderate',
    energyLevel: 'variable',
    peakMoment: 'evening',
    sleepChallenges: ['unrested'],
    meditationExperience: 'occasional',
    emotionalNeeds: ['calm_anxiety'],
    contentInterests: ['mental_health', 'nutrition'],
    lifestyleTags: ['balance_calm'],
    cookingTimePref: 'moderate',
    plan: 'free',
    ...overrides,
    preferences: {
      ...DEV_DEFAULT_PREFERENCES,
      ...(overrides?.preferences ?? {}),
    },
  });
}

export function readDevProfile(): UserProfile | null {
  if (!isLocalDevMode() || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEV_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeProfile(parsed as UserProfile);
  } catch {
    return null;
  }
}

export function writeDevProfile(profile: UserProfile): void {
  if (!isLocalDevMode() || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DEV_PROFILE_STORAGE_KEY,
      JSON.stringify({
        ...normalizeProfile(profile),
        updatedAt: new Date().toISOString(),
      }),
    );
  } catch {
    /* ignore unavailable storage */
  }
}

export function saveDevProfile(profile: UserProfile): UserProfile {
  const normalized = normalizeProfile(profile);
  writeDevProfile(normalized);
  return normalized;
}

/**
 * Seeds the fixed dev defaults the first time the local dev user is used.
 * Existing local preferences are never overwritten.
 */
export function ensureDevProfile(): UserProfile | null {
  if (!isLocalDevMode()) return null;
  return readDevProfile() ?? saveDevProfile(createDevProfile());
}

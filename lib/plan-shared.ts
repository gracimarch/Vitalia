import { normalizeProfile, type UserProfile } from './user-profile';

export const PLAN_ITEMS_PER_CATEGORY = 4;
export const PLAN_ENGINE_VERSION = 4;

export interface PlanEngagementSignals {
  diasActivos?: string[];
  sesionesTotales?: number;
  minutosTotales?: number;
  completedRoutines?: string[];
  completedMeditations?: string[];
  viewedReadings?: string[];
  recentMoods?: Array<{ date: string; mood: string }>;
  daysSinceLastActive?: number;
}

export interface GeneratedPlanResult {
  rutinas: string[];
  meditaciones: string[];
  planes_alimenticios: string[];
  articulos: string[];
  planVersion: number;
  rotationKey: string;
  rotationStep: number;
  profileSignature: string;
  workloadLevel: 'suave' | 'equilibrado' | 'progresivo';
  focusSummary: string;
  matchReasons: Record<string, string>;
  generatedAt: string;
}

/** Deterministic FNV-1a 32-bit hash for stable per-user/per-cycle tie-breaking and rotation. */
export function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Returns ISO week key (YYYY-Www) so plans remain consistent within a week and rotate week-to-week. */
export function getRotationKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Computes a stable signature of all wellness-relevant normalized profile fields. */
export function computeProfileSignature(rawProfile?: UserProfile | null): string {
  const p = normalizeProfile(rawProfile);
  const relevant = {
    age: p.age ?? null,
    mobilityNeeds: [...(p.mobilityNeeds ?? [])].sort(),
    physicalActivity: p.physicalActivity ?? '',
    sessionDurationPref: p.sessionDurationPref ?? '',
    workoutEnvironment: [...(p.workoutEnvironment ?? [])].sort(),
    dietType: p.dietType ?? '',
    dietaryRestrictions: [...(p.dietaryRestrictions ?? [])].sort(),
    otherRestriction: p.otherRestriction ?? '',
    objetivos: [...(p.objetivos ?? [])].sort(),
    obstaculos: [...(p.obstaculos ?? [])].sort(),
    stressLevel: p.stressLevel ?? '',
    energyLevel: p.energyLevel ?? '',
    peakMoment: p.peakMoment ?? '',
    sleepChallenges: [...(p.sleepChallenges ?? [])].sort(),
    meditationExperience: p.meditationExperience ?? '',
    emotionalNeeds: [...(p.emotionalNeeds ?? [])].sort(),
    contentInterests: [...(p.contentInterests ?? [])].sort(),
    lifestyleTags: [...(p.lifestyleTags ?? [])].sort(),
    cookingTimePref: p.cookingTimePref ?? '',
    preferences: p.preferences ?? null,
  };
  return String(stableHash(JSON.stringify(relevant)));
}

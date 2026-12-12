import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import {
  computeProfileSignature,
  getRotationKey,
  PLAN_ENGINE_VERSION,
  PLAN_ITEMS_PER_CATEGORY,
  type GeneratedPlanResult,
  type PlanEngagementSignals,
} from './plan-engine';
import { getLocalEngagementSnapshot, syncUserEngagement } from './progress-service';
import { isDevUserId } from './local-dev';
import type { UserProfile } from './user-profile';
import type { ScoreData } from '@/components/mi-espacio/types';

export interface GenerateAndSavePlanOptions {
  uid: string;
  profile?: UserProfile | null;
  engagement?: PlanEngagementSignals;
  rotationStep?: number;
  /** Skip Firestore persistence only when explicitly requested (e.g. demo user offline). */
  skipFirestoreWrite?: boolean;
}

function isPlanComplete(score?: ScoreData | null): boolean {
  if (!score) return false;
  return (
    (score.rutinas?.length ?? 0) >= PLAN_ITEMS_PER_CATEGORY &&
    (score.meditaciones?.length ?? 0) >= PLAN_ITEMS_PER_CATEGORY &&
    (score.planes_alimenticios?.length ?? 0) >= PLAN_ITEMS_PER_CATEGORY &&
    (score.articulos?.length ?? 0) >= PLAN_ITEMS_PER_CATEGORY
  );
}

export function shouldRegeneratePlan(
  score?: ScoreData | null,
  profile?: UserProfile | null,
): boolean {
  if (!isPlanComplete(score)) return true;
  if ((score?.planVersion ?? 0) < PLAN_ENGINE_VERSION) return true;

  const currentWeek = getRotationKey();
  if (score?.rotationKey && score.rotationKey !== currentWeek) {
    return true;
  }

  if (profile) {
    const currentSignature = computeProfileSignature(profile);
    if (score?.profileSignature && score.profileSignature !== currentSignature) {
      return true;
    }
  }

  return false;
}

/**
 * Generates a personalized, adaptive 4x4 wellness plan via `/api/v1/scores/generate`
 * and persists it to Firestore `scores/{uid}` so it stays consistent across sessions.
 */
export async function generateAndPersistPlan(
  options: GenerateAndSavePlanOptions,
): Promise<GeneratedPlanResult> {
  const { uid } = options;
  // The local dev user must never read or write real Firestore data, even if
  // a caller forgets to pass `skipFirestoreWrite`.
  const skipFirestoreWrite = options.skipFirestoreWrite === true || isDevUserId(uid);

  let resolvedProfile = options.profile ?? null;
  if (!resolvedProfile && !skipFirestoreWrite) {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      resolvedProfile = userSnap.data() as UserProfile;
    }
  }

  const engagementData = options.engagement
    ? options.engagement
    : skipFirestoreWrite
      ? getLocalEngagementSnapshot()
      : await syncUserEngagement(uid);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
  const response = await fetch(`${apiBase}/api/v1/scores/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uid,
      profile: resolvedProfile,
      engagement: engagementData,
      rotationStep: options.rotationStep ?? 0,
    }),
  });

  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    throw new Error(
      typeof errPayload?.error === 'string'
        ? errPayload.error
        : `Error al generar el plan (${response.status}).`,
    );
  }

  const payload = (await response.json()) as GeneratedPlanResult & { ok?: boolean };
  const plan: GeneratedPlanResult = {
    rutinas: payload.rutinas,
    meditaciones: payload.meditaciones,
    planes_alimenticios: payload.planes_alimenticios,
    articulos: payload.articulos,
    planVersion: payload.planVersion,
    rotationKey: payload.rotationKey,
    rotationStep: payload.rotationStep,
    profileSignature: payload.profileSignature,
    workloadLevel: payload.workloadLevel,
    focusSummary: payload.focusSummary,
    matchReasons: payload.matchReasons ?? {},
    generatedAt: payload.generatedAt,
  };

  if (!isPlanComplete(plan)) {
    throw new Error('El plan generado está incompleto. Inténtalo de nuevo.');
  }

  if (!skipFirestoreWrite) {
    await setDoc(
      doc(db, 'scores', uid),
      {
        ...plan,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }

  return plan;
}

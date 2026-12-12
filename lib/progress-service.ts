import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDevUserId } from './local-dev';
import { getLocalDateKey, getProgress, PROGRESS_KEY, type ProgressData } from './progress';

export interface MoodEntry {
  date: string;
  mood: string;
}

export interface UserEngagementData extends ProgressData {
  completedRoutines: string[];
  completedMeditations: string[];
  viewedReadings: string[];
  recentMoods: MoodEntry[];
  lastActiveDate?: string;
  updatedAt?: unknown;
}

const ENGAGEMENT_KEY = 'vitalia-engagement-v1';

function readLocalEngagement(): Partial<UserEngagementData> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ENGAGEMENT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<UserEngagementData>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalEngagement(data: UserEngagementData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ENGAGEMENT_KEY, JSON.stringify(data));
    const progressOnly: ProgressData = {
      diasActivos: data.diasActivos,
      sesionesTotales: data.sesionesTotales,
      minutosTotales: data.minutosTotales,
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressOnly));
    window.dispatchEvent(new Event('vitalia-progress-updated'));
  } catch {
    /* ignore unavailable storage */
  }
}

function uniqueTail(items: string[], limit = 12): string[] {
  const deduped = Array.from(new Set(items.filter(Boolean)));
  return deduped.slice(-limit);
}

export function getLocalEngagementSnapshot(): UserEngagementData {
  const base = getProgress();
  const extra = readLocalEngagement();
  return {
    diasActivos: Array.from(new Set([...(base.diasActivos ?? []), ...(extra.diasActivos ?? [])])).sort(),
    sesionesTotales: Math.max(base.sesionesTotales ?? 0, extra.sesionesTotales ?? 0),
    minutosTotales: Math.max(base.minutosTotales ?? 0, extra.minutosTotales ?? 0),
    completedRoutines: Array.isArray(extra.completedRoutines) ? extra.completedRoutines : [],
    completedMeditations: Array.isArray(extra.completedMeditations) ? extra.completedMeditations : [],
    viewedReadings: Array.isArray(extra.viewedReadings) ? extra.viewedReadings : [],
    recentMoods: Array.isArray(extra.recentMoods) ? extra.recentMoods : [],
    lastActiveDate: extra.lastActiveDate,
  };
}

/**
 * Loads `userProgress/{uid}` from Firestore and merges with any local progress
 * so sessions and streaks remain consistent across devices and sessions.
 */
export async function syncUserEngagement(uid: string): Promise<UserEngagementData> {
  const local = getLocalEngagementSnapshot();
  if (isDevUserId(uid)) return local;

  try {
    const ref = doc(db, 'userProgress', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      if (local.diasActivos.length > 0 || local.sesionesTotales > 0) {
        await setDoc(
          ref,
          {
            ...local,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }
      return local;
    }

    const remote = snap.data() as Partial<UserEngagementData>;
    const mergedMoodsMap = new Map<string, string>();
    for (const entry of remote.recentMoods ?? []) {
      if (entry?.date && entry?.mood) mergedMoodsMap.set(entry.date, entry.mood);
    }
    for (const entry of local.recentMoods ?? []) {
      if (entry?.date && entry?.mood) mergedMoodsMap.set(entry.date, entry.mood);
    }

    const mergedMoods = Array.from(mergedMoodsMap.entries())
      .map(([date, mood]) => ({ date, mood }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const merged: UserEngagementData = {
      diasActivos: Array.from(
        new Set([...(remote.diasActivos ?? []), ...local.diasActivos]),
      ).sort(),
      sesionesTotales: Math.max(remote.sesionesTotales ?? 0, local.sesionesTotales),
      minutosTotales: Math.max(remote.minutosTotales ?? 0, local.minutosTotales),
      completedRoutines: uniqueTail([
        ...(remote.completedRoutines ?? []),
        ...local.completedRoutines,
      ]),
      completedMeditations: uniqueTail([
        ...(remote.completedMeditations ?? []),
        ...local.completedMeditations,
      ]),
      viewedReadings: uniqueTail([
        ...(remote.viewedReadings ?? []),
        ...local.viewedReadings,
      ]),
      recentMoods: mergedMoods,
      lastActiveDate:
        [remote.lastActiveDate, local.lastActiveDate].filter(Boolean).sort().pop() ??
        getLocalDateKey(),
    };

    writeLocalEngagement(merged);
    return merged;
  } catch (error) {
    console.warn('[ProgressService] Could not sync userProgress from Firestore:', error);
    return local;
  }
}

export async function recordMoodInFirestore(uid: string, mood: string): Promise<void> {
  const today = getLocalDateKey();
  const current = getLocalEngagementSnapshot();
  const nextMoods = [
    ...current.recentMoods.filter((entry) => entry.date !== today),
    { date: today, mood },
  ].slice(-14);

  const next: UserEngagementData = {
    ...current,
    recentMoods: nextMoods,
    lastActiveDate: today,
  };
  writeLocalEngagement(next);

  if (isDevUserId(uid)) return;

  try {
    await setDoc(
      doc(db, 'userProgress', uid),
      {
        recentMoods: nextMoods,
        lastActiveDate: today,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    console.warn('[ProgressService] Failed to persist mood:', error);
  }
}

export async function recordResourceCompletion(
  uid: string,
  kind: 'routine' | 'meditation' | 'reading',
  slugOrId: string,
  minutes?: number,
): Promise<void> {
  const today = getLocalDateKey();
  const current = getLocalEngagementSnapshot();
  const diasActivos = current.diasActivos.includes(today)
    ? current.diasActivos
    : [...current.diasActivos, today].sort();

  const next: UserEngagementData = {
    ...current,
    diasActivos,
    sesionesTotales:
      kind === 'reading' ? current.sesionesTotales : current.sesionesTotales + 1,
    minutosTotales:
      kind === 'reading'
        ? current.minutosTotales
        : current.minutosTotales + Math.max(1, Math.round(minutes ?? 10)),
    completedRoutines:
      kind === 'routine'
        ? uniqueTail([...current.completedRoutines, slugOrId])
        : current.completedRoutines,
    completedMeditations:
      kind === 'meditation'
        ? uniqueTail([...current.completedMeditations, slugOrId])
        : current.completedMeditations,
    viewedReadings:
      kind === 'reading'
        ? uniqueTail([...current.viewedReadings, slugOrId])
        : current.viewedReadings,
    lastActiveDate: today,
  };

  writeLocalEngagement(next);

  if (isDevUserId(uid)) return;

  try {
    await setDoc(
      doc(db, 'userProgress', uid),
      {
        diasActivos: next.diasActivos,
        sesionesTotales: next.sesionesTotales,
        minutosTotales: next.minutosTotales,
        completedRoutines: next.completedRoutines,
        completedMeditations: next.completedMeditations,
        viewedReadings: next.viewedReadings,
        lastActiveDate: today,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    console.warn('[ProgressService] Failed to persist resource completion:', error);
  }
}

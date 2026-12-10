export const PROGRESS_KEY = 'vitalia-progress';
export const LAST_VISIT_KEY = 'vitalia-last-visit';

export interface ProgressData {
  diasActivos: string[];
  sesionesTotales: number;
  minutosTotales: number;
}

/**
 * Returns YYYY-MM-DD in the user's local timezone so night-time activity
 * aligns with local calendar days (checklist, mood, gratitude).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getProgress(): ProgressData {
  if (typeof window === 'undefined') {
    return { diasActivos: [], sesionesTotales: 0, minutosTotales: 0 };
  }
  const saved = localStorage.getItem(PROGRESS_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        diasActivos: Array.isArray(parsed.diasActivos) ? parsed.diasActivos : [],
        sesionesTotales: Number(parsed.sesionesTotales) || 0,
        minutosTotales: Number(parsed.minutosTotales) || 0,
      };
    } catch {
      /* ignore corrupted storage */
    }
  }
  return { diasActivos: [], sesionesTotales: 0, minutosTotales: 0 };
}

export function logSession(minutes: number) {
  if (typeof window === 'undefined') return;
  const data = getProgress();

  const today = getLocalDateKey();
  if (!data.diasActivos.includes(today)) {
    data.diasActivos.push(today);
  }

  data.sesionesTotales += 1;
  data.minutosTotales += Math.max(1, Math.round(minutes));

  localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event('vitalia-progress-updated'));
}

export function markActiveDay() {
  if (typeof window === 'undefined') return;
  const data = getProgress();

  const today = getLocalDateKey();
  if (!data.diasActivos.includes(today)) {
    data.diasActivos.push(today);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event('vitalia-progress-updated'));
  }
}

/**
 * Counts consecutive active days ending today. If the user has not logged
 * activity yet today, yesterday is used as the reference so a streak is not
 * lost until the current day has passed.
 */
export function getActiveStreak(diasActivos: string[]): number {
  if (!diasActivos.length) return 0;

  const active = new Set(diasActivos);
  const cursor = new Date();

  if (!active.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!active.has(getLocalDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (active.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

/**
 * Checks how many days have passed since the user's last recorded visit or active day,
 * then updates the stored last-visit date to today.
 */
export function checkAndRecordVisit(): { daysSinceLastVisit: number; isReturningAfterPause: boolean } {
  if (typeof window === 'undefined') {
    return { daysSinceLastVisit: 0, isReturningAfterPause: false };
  }

  const today = new Date();
  const todayKey = getLocalDateKey(today);
  let daysSince = 0;

  try {
    const lastVisit = localStorage.getItem(LAST_VISIT_KEY);
    if (lastVisit && lastVisit !== todayKey) {
      const [y, m, d] = lastVisit.split('-').map(Number);
      if (y && m && d) {
        const lastDate = new Date(y, m - 1, d);
        const diffMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - lastDate.getTime();
        daysSince = Math.max(0, Math.round(diffMs / 86_400_000));
      }
    }
    localStorage.setItem(LAST_VISIT_KEY, todayKey);
  } catch {
    /* ignore storage errors */
  }

  return {
    daysSinceLastVisit: daysSince,
    isReturningAfterPause: daysSince >= 3,
  };
}

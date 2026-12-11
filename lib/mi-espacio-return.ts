import type { EspacioTab, PlanFilter } from '@/components/mi-espacio/types';

/**
 * Snapshot of the Mi Espacio view before the user opens a resource.
 *
 * Because resource views are separate App Router segments, returning to
 * `/mi-espacio` remounts the dashboard. We keep this snapshot in sessionStorage
 * so the tab, filter and scroll position can be restored exactly, without a
 * page reload.
 */

const RETURN_KEY = 'vitalia:mi-espacio:return:v1';
const MAX_AGE_MS = 30 * 60 * 1000;

export interface MiEspacioReturnState {
  tab: EspacioTab;
  filter: PlanFilter;
  scrollY: number;
  savedAt: number;
}

export function writeMiEspacioReturn(
  state: Omit<MiEspacioReturnState, 'savedAt'>,
) {
  if (typeof window === 'undefined') return;

  try {
    sessionStorage.setItem(
      RETURN_KEY,
      JSON.stringify({ ...state, savedAt: Date.now() }),
    );
  } catch {
    /* no-op */
  }
}

export function readMiEspacioReturn(): MiEspacioReturnState | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<MiEspacioReturnState>;
    const isValid =
      typeof parsed.tab === 'string' &&
      typeof parsed.filter === 'string' &&
      typeof parsed.scrollY === 'number' &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt < MAX_AGE_MS;

    if (!isValid) {
      sessionStorage.removeItem(RETURN_KEY);
      return null;
    }

    return parsed as MiEspacioReturnState;
  } catch {
    return null;
  }
}

export function clearMiEspacioReturn() {
  if (typeof window === 'undefined') return;

  try {
    sessionStorage.removeItem(RETURN_KEY);
  } catch {
    /* no-op */
  }
}

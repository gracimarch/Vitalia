/**
 * Lightweight in-app navigation history.
 *
 * Next's App Router does not expose the previous route. We keep a tiny
 * session-scoped trail so "back" controls can decide whether `router.back()`
 * is safe to use, instead of always pushing a catalog URL and losing the
 * user's actual navigation context.
 */

const CURRENT_KEY = 'vitalia:nav:current:v1';
const PREVIOUS_KEY = 'vitalia:nav:previous:v1';

function canUseStorage() {
  return typeof window !== 'undefined';
}

export function recordNavigation(path: string, isInitial: boolean) {
  if (!canUseStorage()) return;

  try {
    const current = sessionStorage.getItem(CURRENT_KEY);

    if (isInitial) {
      // A hard load/reload starts a fresh navigation context.
      sessionStorage.removeItem(PREVIOUS_KEY);
    } else if (current && current !== path) {
      sessionStorage.setItem(PREVIOUS_KEY, current);
    }

    sessionStorage.setItem(CURRENT_KEY, path);
  } catch {
    /* sessionStorage may be unavailable in private/restricted contexts */
  }
}

export function getPreviousPath(): string | null {
  if (!canUseStorage()) return null;

  try {
    return sessionStorage.getItem(PREVIOUS_KEY);
  } catch {
    return null;
  }
}

export function isMiEspacioPath(path: string | null): boolean {
  if (!path) return false;
  return path.split('?')[0].replace(/\/$/, '') === '/mi-espacio';
}

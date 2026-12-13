'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import BackPill from '@/components/ui/BackPill';
import { getPreviousPath } from '@/lib/navigation-history';

const HIDDEN_ON = ['/', '/blog', '/mi-espacio', '/iniciar-sesion', '/crear-cuenta'];

/** Detail routes that already render their own BackPill. */
function hasLocalBackButton(pathname: string) {
  return /^\/(rutinas|dietas|blog)\/[^/]+\/?$/.test(pathname);
}

function isMiEspacioPath(path: string) {
  return path.split('?')[0].replace(/\/$/, '') === '/mi-espacio';
}

/**
 * Shows a "Volver" pill on any screen reached from a Mi Espacio tab
 * (Hoy / Mi plan / Progreso). Returning uses the exact Mi Espacio snapshot
 * saved before leaving.
 */
export default function BackToEspacio() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Defer so we read the previous path after NavigationHistory recorded
    // this route change, without a synchronous setState inside the effect.
    queueMicrotask(() => {
      if (cancelled) return;

      const previousPath = getPreviousPath();
      const isHiddenRoute = HIDDEN_ON.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`),
      );

      setVisible(
        previousPath !== null &&
          isMiEspacioPath(previousPath) &&
          !isHiddenRoute &&
          !hasLocalBackButton(pathname),
      );
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!visible) return null;

  return <BackPill fallbackHref="/mi-espacio" />;
}

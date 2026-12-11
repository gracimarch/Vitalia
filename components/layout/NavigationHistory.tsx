'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { recordNavigation } from '@/lib/navigation-history';

/**
 * Records client-side route changes so smart back buttons can distinguish
 * "return to the previous view" from "open a fallback URL".
 */
export default function NavigationHistory() {
  const pathname = usePathname();
  const isInitialRender = useRef(true);

  useEffect(() => {
    const path = `${pathname}${window.location.search}`;
    recordNavigation(path, isInitialRender.current);
    isInitialRender.current = false;
  }, [pathname]);

  return null;
}

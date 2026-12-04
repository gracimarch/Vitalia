'use client';

import { usePathname } from 'next/navigation';

/**
 * Loads Font Awesome only on secondary routes that still reference `fa-*` classes,
 * keeping the landing page (`/`) free of external render-blocking icon CSS.
 */
export default function FontAwesomeLoader() {
  const pathname = usePathname();
  if (pathname === '/') return null;

  return (
    <link
      rel="stylesheet"
      href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
    />
  );
}

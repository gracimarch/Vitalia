'use client';

import { useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@animateicons/react/lucide/arrow-left-icon';
import { getPreviousPath } from '@/lib/navigation-history';
import './BackPill.css';

interface BackPillProps {
  /** Where to go when there is no in-app history (e.g. direct visits). */
  fallbackHref: string;
  label?: string;
  ariaLabel?: string;
  className?: string;
  /** Render in document flow instead of fixed to the viewport. */
  inline?: boolean;
}

export default function BackPill({
  fallbackHref,
  label = 'Volver',
  ariaLabel = 'Volver a la vista anterior',
  className = '',
  inline = false,
}: BackPillProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleBack = useCallback(() => {
    const previousPath = getPreviousPath();

    // Only rely on history when the previous entry belongs to this app.
    if (previousPath && previousPath !== pathname) {
      router.back();
      return;
    }

    router.push(fallbackHref);
  }, [fallbackHref, pathname, router]);

  return (
    <button
      type="button"
      className={`back-pill${inline ? ' back-pill--inline' : ''}${className ? ` ${className}` : ''}`}
      onClick={handleBack}
      aria-label={ariaLabel}
    >
      <span className="back-pill__icon" aria-hidden>
        <ArrowLeftIcon size={17} />
      </span>
      <span className="back-pill__label">{label}</span>
    </button>
  );
}

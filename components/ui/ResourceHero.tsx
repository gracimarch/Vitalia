'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import BackPill from '@/components/ui/BackPill';
import { getPreviousPath, isMiEspacioPath } from '@/lib/navigation-history';
import './ResourceHero.css';

export type ResourceHeroLayout = 'split' | 'stacked';

export interface ResourceHeroProps {
  /** Layout mode: 'split' (2-col on desktop) or 'stacked' (full-bleed top image at all sizes). */
  layout?: ResourceHeroLayout;
  /** Metadata pills/badges rendered above the title. */
  badges?: ReactNode;
  /** Main resource title (rendered as h1). */
  title: string;
  /** Optional introductory description below the title. */
  description?: ReactNode;
  /** Optional primary/secondary action controls below the description. */
  actions?: ReactNode;
  /** Hero image or media element. */
  media: ReactNode;
  /** Fallback route if Back is triggered without in-app history. */
  backFallbackHref?: string;
  /** Optional extra class names on the outer <header>. */
  className?: string;
}

/**
 * Standardized hero section shared by all Vitalia resource detail views
 * (readings, exercise routines, meal plans, and future resource types).
 *
 * - Mobile (< 860px): full-width edge-to-edge image directly below the fixed
 *   header with rounded bottom corners; text/badges/actions below. Only the
 *   conditional Back button may overlay the image.
 * - Desktop (>= 860px):
 *   - 'split' (default): balanced two-column layout aligned with the global
 *     header (content left, image right), sitting cleanly below the Back pill.
 *   - 'stacked': full-bleed top image flush below the header (like mobile),
 *     with badges and title aligned with the global header below it.
 * - Back button: rendered strictly when the user navigated from /mi-espacio.
 */
export default function ResourceHero({
  layout = 'split',
  badges,
  title,
  description,
  actions,
  media,
  backFallbackHref = '/mi-espacio',
  className = '',
}: ResourceHeroProps) {
  const pathname = usePathname();
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Defer reading sessionStorage until after NavigationHistory records this route.
    queueMicrotask(() => {
      if (cancelled) return;
      setShowBack(isMiEspacioPath(getPreviousPath()));
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const classes = [
    'resource-hero',
    layout === 'stacked' ? 'resource-hero--stacked' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <header className={classes}>
      {showBack && <BackPill fallbackHref={backFallbackHref} />}

      <div className="resource-hero__grid">
        <div className="resource-hero__content">
          {badges && <div className="resource-hero__badges">{badges}</div>}
          <h1 className="resource-hero__title">{title}</h1>
          {description && (
            <div className="resource-hero__description">{description}</div>
          )}
          {actions && <div className="resource-hero__actions">{actions}</div>}
        </div>

        <figure className="resource-hero__media">
          <div className="resource-hero__media-frame">{media}</div>
        </figure>
      </div>
    </header>
  );
}

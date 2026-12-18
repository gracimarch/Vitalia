'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { normalizeImg } from '@/lib/content-helpers';
import './ContentHub.css';

export interface ContentHubShellProps {
  title: string;
  subtitle: string;
  heroAside?: ReactNode;
  heroDecor?: ReactNode;
  /** Optional row rendered above the grid (e.g. a real result count). */
  toolbar?: ReactNode;
  /** Library pages (dietas/rutinas/meditaciones) get the organic wash
      and editorial hero scale; Blog keeps the original treatment. */
  library?: boolean;
  sectionLabel?: string;
  ariaLive?: 'off' | 'polite' | 'assertive';
  children: ReactNode;
}

export function ContentHubShell({
  title,
  subtitle,
  heroAside,
  heroDecor,
  toolbar,
  library,
  sectionLabel,
  ariaLive,
  children,
}: ContentHubShellProps) {
  return (
    <div className={`hub-page${library ? ' hub-page--library' : ''}`}>
      <header className="hub-hero">
        <div
          className={`hub-hero-inner${heroAside ? '' : ' hub-hero-inner--single'}`}
        >
          <div className="hub-hero-content">
            <h1 className="hub-hero-title">{title}</h1>
            <p className="hub-hero-subtitle">{subtitle}</p>
          </div>
          {heroAside}
        </div>
        {heroDecor}
      </header>
      <section
        className="hub-grid-wrap"
        aria-label={sectionLabel}
        aria-live={ariaLive}
      >
        {toolbar}
        {children}
      </section>
    </div>
  );
}

export interface ContentCardProps {
  title: string;
  excerpt: string;
  accentColor: string;
  index?: number;
  image?: string;
  fallbackImage?: string;
  badge?: string;
  meta: string;
  metaIcon?: ReactNode;
  href?: string;
  ctaLabel?: string;
  linkAriaLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function ContentCard({
  title,
  excerpt,
  accentColor,
  index = 0,
  image,
  fallbackImage,
  badge,
  meta,
  metaIcon,
  href,
  ctaLabel = 'Abrir',
  linkAriaLabel,
  className,
  children,
}: ContentCardProps) {
  const linkIconHover = useIconHover();
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const hasThumb = image !== undefined || fallbackImage !== undefined;
  const resolvedImage =
    !image || imgErr ? (fallbackImage ?? '') : normalizeImg(image);

  return (
    <article
      className={`hub-card${className ? ` ${className}` : ''}`}
      data-icon-hover-group
      style={
        {
          '--card-accent': accentColor,
          animationDelay: `${index * 0.06}s`,
        } as CSSProperties
      }
      aria-label={title}
    >
      {hasThumb ? (
        <div className={`hub-card-thumb ${!imgLoaded ? 'hub-skeleton' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedImage}
            alt={title}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              if (!imgErr) setImgErr(true);
              setImgLoaded(true);
            }}
            style={{ opacity: imgLoaded ? 1 : 0 }}
            ref={(el) => {
              if (el && el.complete && !imgLoaded) {
                setImgLoaded(true);
              }
            }}
          />
          {badge ? (
            <span className="hub-card-badge" style={{ color: accentColor }}>
              {badge}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="hub-card-body">
        <h2 className="hub-card-title">{title}</h2>
        <p className="hub-card-excerpt">{excerpt}</p>
        {children}
        <footer className="hub-card-footer">
          <span className="hub-card-meta">
            {metaIcon}
            {meta}
          </span>
          {href ? (
            <Link
              href={href}
              className="hub-card-link"
              aria-label={linkAriaLabel ?? `${ctaLabel}: ${title}`}
              {...linkIconHover.triggerProps}
            >
              {ctaLabel}
              <ChevronRightIcon ref={linkIconHover.ref} size={14} aria-hidden />
            </Link>
          ) : null}
        </footer>
      </div>
    </article>
  );
}

export interface ContentEmptyStateProps {
  icon: ReactNode;
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
}

export function ContentEmptyState({
  icon,
  title,
  description,
  action,
}: ContentEmptyStateProps) {
  return (
    <div className="hub-empty">
      {icon}
      {title ? <h2>{title}</h2> : null}
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  );
}

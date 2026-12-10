'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import {
  ChevronRightIcon,
  ClockIcon,
  BookOpenIcon,
  DumbbellIcon,
  UtensilsIcon,
} from '@animateicons/react/lucide';

export type ResourceKind = 'routine' | 'diet' | 'reading';

interface ResourceCardProps {
  kind: ResourceKind;
  title: string;
  excerpt?: string;
  image?: string;
  badge?: string;
  meta: string;
  href: string;
  ctaLabel?: string;
  index?: number;
}

const KIND_LABELS: Record<ResourceKind, string> = {
  routine: 'Rutina',
  diet: 'Alimentación',
  reading: 'Lectura',
};

function KindIcon({ kind, size = 18 }: { kind: ResourceKind; size?: number }) {
  if (kind === 'routine') return <DumbbellIcon size={size} aria-hidden />;
  if (kind === 'diet') return <UtensilsIcon size={size} aria-hidden />;
  return <BookOpenIcon size={size} aria-hidden />;
}

export default function ResourceCard({
  kind,
  title,
  badge,
  meta,
  href,
  ctaLabel = 'Abrir',
  index = 0,
}: ResourceCardProps) {
  const cardHover = useIconHover();
  const variant = ((index % 3) + 3) % 3;

  return (
    <Link
      href={href}
      className={`me-resource-card me-resource-card--${kind} me-gradient-v${variant}`}
      {...cardHover.triggerProps}
    >
      <div className="me-resource-top">
        <span className="me-resource-badge">
          <KindIcon kind={kind} size={13} />
          {badge ?? KIND_LABELS[kind]}
        </span>
      </div>

      <div className="me-resource-body">
        <h3 className="me-resource-title">{title}</h3>
        <div className="me-resource-footer">
          <span className="me-resource-meta">
            <ClockIcon size={13} aria-hidden />
            {meta}
          </span>
          <span className="me-resource-cta">
            {ctaLabel}
            <ChevronRightIcon ref={cardHover.ref} size={15} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

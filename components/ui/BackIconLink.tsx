'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import { ArrowLeftIcon } from '@animateicons/react/lucide/arrow-left-icon';

export default function BackIconLink({
  href,
  className,
  ariaLabel,
  size = 20,
}: {
  href: string;
  className: string;
  ariaLabel: string;
  size?: number;
}) {
  const { ref, triggerProps } = useIconHover();

  return (
    <Link href={href} className={className} aria-label={ariaLabel} {...triggerProps}>
      <ArrowLeftIcon ref={ref} size={size} aria-hidden />
    </Link>
  );
}

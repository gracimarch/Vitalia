'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import { ArrowRightIcon } from '@animateicons/react/lucide';

export default function HeroCtaLink() {
  const { ref, triggerProps } = useIconHover();

  return (
    <Link href="/crear-cuenta" className="btn-hero" {...triggerProps}>
      Crear mi plan gratis
      <ArrowRightIcon
        ref={ref}
        size={20}
        className="btn-hero-arrow"
        aria-hidden="true"
      />
    </Link>
  );
}

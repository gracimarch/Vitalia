'use client';

import { useIconHover } from '@animateicons/react';
import { ArrowRightIcon } from '@animateicons/react/lucide/arrow-right-icon';
import { Button } from '@/components/ui/Button';

export default function HeroCtaLink() {
  const { ref, triggerProps } = useIconHover();

  return (
    <Button
      href="/crear-cuenta"
      variant="gradient"
      tone="white"
      size="lg"
      shape="pill"
      className="btn-hero"
      {...triggerProps}
    >
      Crear mi plan gratis
      <ArrowRightIcon
        ref={ref}
        size={20}
        className="btn-hero-arrow"
        aria-hidden="true"
      />
    </Button>
  );
}

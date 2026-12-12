'use client';

import { useEffect } from 'react';
import type { MouseEvent } from 'react';
import { Button } from '@/components/ui/Button';

const BENTO_ID = 'magic-bento-root';

export default function HeroSecondaryCta() {
  // The CTA scrolls without writing a hash to the URL, so reloading the page
  // never restores the user at the bento section. This also cleans up hashes
  // left behind by the previous anchor-based implementation.
  useEffect(() => {
    const hash = window.location.hash;
    if (hash === `#${BENTO_ID}`) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }

    if (!hash || hash === `#${BENTO_ID}`) {
      // Also covers browsers restoring the previous scroll position on reload.
      window.scrollTo(0, 0);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    }
  }, []);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    document.getElementById(BENTO_ID)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      shape="pill"
      onClick={handleClick}
    >
      Conocer más
    </Button>
  );
}

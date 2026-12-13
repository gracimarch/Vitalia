'use client';

import React, { useEffect, useRef, useState } from 'react';

const WORDS = ['buscas', 'necesitas', 'mereces'] as const;

export default function RotatingText() {
  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [widths, setWidths] = useState<number[] | null>(null);
  const sizerRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const indexRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    const measureAll = () => {
      if (cancelled) return;
      const measured = WORDS.map((_, i) => sizerRefs.current[i]?.offsetWidth ?? 0);
      if (measured.every((w) => w > 0)) {
        setWidths(measured);
      }
    };

    measureAll();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(measureAll).catch(() => {});
    }

    window.addEventListener('resize', measureAll, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener('resize', measureAll);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const current = indexRef.current;
      const next = (current + 1) % WORDS.length;
      indexRef.current = next;
      setPrevIndex(current);
      setIndex(next);
    }, 1500);

    return () => window.clearInterval(interval);
  }, []);

  const activeWidth = widths ? `${widths[index]}px` : undefined;

  return (
    <span
      className="words-wrapper"
      style={{
        display: 'inline-block',
        position: 'relative',
        verticalAlign: 'middle',
        overflow: 'hidden',
        padding: '0 4px',
        boxSizing: 'content-box',
        height: '1.24em',
        width: activeWidth,
        transition:
          prevIndex !== null
            ? 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none',
      }}
    >
      {/* Hidden off-flow sizers for one-time width measurement; first word keeps SSR width */}
      {WORDS.map((word, i) => (
        <span
          key={`measure-${word}`}
          ref={(el) => {
            sizerRefs.current[i] = el;
          }}
          aria-hidden="true"
          className="rotating-word rotating-word--measure"
          style={
            i === 0 && !widths
              ? { position: 'relative', visibility: 'hidden', display: 'inline-block' }
              : undefined
          }
        >
          {word}
        </span>
      ))}

      {prevIndex !== null && (
        <span
          key={`exit-${prevIndex}-${index}`}
          aria-hidden="true"
          className="rotating-word rotating-word--layer rotating-word--exit"
        >
          {WORDS[prevIndex]}
        </span>
      )}

      <span
        key={`enter-${index}`}
        className={`rotating-word rotating-word--layer${prevIndex !== null ? ' rotating-word--enter' : ' rotating-word--static'}`}
      >
        {WORDS[index]}
      </span>
    </span>
  );
}

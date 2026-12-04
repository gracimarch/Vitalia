'use client';

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const words = [
  { text: 'buscas' },
  { text: 'necesitas' },
  { text: 'mereces' },
];

export default function RotatingText() {
  const [index, setIndex] = useState(0);
  const [isFirst, setIsFirst] = useState(true);
  const [width, setWidth] = useState<number | 'auto'>('auto');
  const measureRef = useRef<HTMLSpanElement>(null);

  // useLayoutEffect: mide el ancho ANTES del primer paint, evitando el efecto "expand"
  useLayoutEffect(() => {
    if (measureRef.current) {
      setWidth(measureRef.current.offsetWidth);
    }
  }, [index]);

  useEffect(() => {
    const handleResize = () => {
      if (measureRef.current) {
        setWidth(measureRef.current.offsetWidth);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsFirst(false);
      setIndex((prev) => (prev + 1) % words.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.span
      className="words-wrapper"
      animate={{ width }}
      // Sin animación de ancho en la carga inicial
      transition={isFirst ? { duration: 0 } : { duration: 0.8, ease: 'easeOut' }}
      style={{
        display: 'inline-block',
        position: 'relative',
        verticalAlign: 'middle',
        overflow: 'hidden',
        padding: '0 4px',
        boxSizing: 'content-box',
        height: '1.16em',
      }}
    >
      <span
        ref={measureRef}
        className="rotating-word"
        aria-hidden="true"
        style={{
          visibility: 'hidden',
          position: 'absolute',
          whiteSpace: 'nowrap',
          fontFamily: 'var(--font-secondary)',
          fontWeight: 600,
          fontStyle: 'italic',
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        {words[index].text}
      </span>

      <AnimatePresence mode="popLayout">
        <motion.span
          key={index}
          // Primera palabra: aparece directamente en posición, sin animación de entrada
          initial={{ y: isFirst ? '0%' : '100%', x: '-50%', opacity: isFirst ? 1 : 0 }}
          animate={{ y: '0%', x: '-50%', opacity: 1 }}
          exit={{ y: '-100%', x: '-50%', opacity: 0 }}
          transition={{
            y: { duration: 0.7, ease: [0.25, 0.1, 0.25, 1] },
            opacity: { duration: 0.25, delay: 0.25, ease: 'linear' },
          }}
          style={{
            display: 'inline-block',
            position: 'absolute',
            left: '50%',
            whiteSpace: 'nowrap',
            fontFamily: 'var(--font-secondary)',
            fontWeight: 600,
            fontStyle: 'italic',
            letterSpacing: '-0.02em',
            lineHeight: 1,
            marginTop: '-0.05em',
          }}
          className="rotating-word"
        >
          {words[index].text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

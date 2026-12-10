'use client';

import { Button } from '@/components/ui/Button';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        textAlign: 'center',
        padding: '2rem',
        fontFamily: 'var(--font-primary)',
      }}
    >
      <p
        style={{
          fontSize: '0.8rem',
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'var(--color-error)',
          marginBottom: '0.5rem',
        }}
      >
        Algo salió mal
      </p>
      <h2
        style={{
          fontSize: 'clamp(1.5rem, 4vw, 2.5rem)',
          fontWeight: 700,
          color: 'var(--black)',
          marginBottom: '1rem',
        }}
      >
        Se produjo un error inesperado
      </h2>
      <p
        style={{
          fontSize: '1rem',
          color: 'var(--text-muted)',
          maxWidth: '480px',
          marginBottom: '2rem',
          lineHeight: 1.6,
        }}
      >
        Puedes intentar recargar la página o volver al inicio.
      </p>
      <div
        style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Button type="button" variant="primary" size="lg" onClick={reset}>
          Intentar de nuevo
        </Button>
        <Button href="/" variant="ghost" size="lg">
          Volver al inicio
        </Button>
      </div>
    </div>
  );
}

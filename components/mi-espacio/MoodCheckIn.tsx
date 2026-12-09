'use client';

import type { CSSProperties } from 'react';
import type { MoodValue } from './types';

interface MoodOption {
  value: MoodValue;
  label: string;
  dotColor: string;
  tint: string;
  border: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    value: 'energia',
    label: 'Con energía',
    dotColor: 'var(--teal)',
    tint: 'rgba(43, 196, 188, 0.14)',
    border: 'rgba(43, 196, 188, 0.6)',
  },
  {
    value: 'bien',
    label: 'Bien',
    dotColor: 'var(--turquoise)',
    tint: 'rgba(88, 175, 189, 0.14)',
    border: 'rgba(88, 175, 189, 0.6)',
  },
  {
    value: 'neutral',
    label: 'Neutral',
    dotColor: 'var(--purple-soft)',
    tint: 'rgba(179, 141, 220, 0.16)',
    border: 'rgba(179, 141, 220, 0.65)',
  },
  {
    value: 'baja_energia',
    label: 'Con poca energía',
    dotColor: 'var(--orange-soft)',
    tint: 'rgba(244, 162, 97, 0.16)',
    border: 'rgba(244, 162, 97, 0.7)',
  },
  {
    value: 'dificil',
    label: 'Día difícil',
    dotColor: 'var(--orange)',
    tint: 'rgba(218, 123, 100, 0.15)',
    border: 'rgba(218, 123, 100, 0.65)',
  },
];

const MOOD_FEEDBACK: Record<MoodValue, string> = {
  energia: 'Buen momento para aprovechar esa vitalidad con tu rutina de hoy.',
  bien: 'Un ritmo estable es ideal para sostener tus hábitos sin prisas.',
  neutral: 'No hace falta sentir entusiasmo para cuidarte; un paso breve basta.',
  baja_energia: 'Adaptamos tu sugerencia principal hacia una pausa breve y suave.',
  dificil: 'Los días difíciles también pasan. Priorizamos una pausa de calma para ti.',
};

interface MoodCheckInProps {
  mood: MoodValue | null;
  onSelect: (value: MoodValue) => void;
}

export default function MoodCheckIn({ mood, onSelect }: MoodCheckInProps) {
  return (
    <section className="me-mood-bar" aria-label="Registro breve de energía">
      <div className="me-mood-head">
        <span className="me-mood-question">¿Cómo te sientes hoy?</span>
        <div className="me-mood-pills" role="group" aria-label="Selecciona cómo te sientes hoy">
          {MOOD_OPTIONS.map((opt) => {
            const selected = mood === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                id={`mood-btn-${opt.value}`}
                aria-pressed={selected}
                onClick={() => onSelect(opt.value)}
                className={`me-mood-pill ${selected ? 'is-selected' : ''}`}
                style={
                  {
                    '--mood-tint': opt.tint,
                    '--mood-border': opt.border,
                  } as CSSProperties
                }
              >
                <span
                  className="me-mood-dot"
                  style={{ backgroundColor: opt.dotColor }}
                  aria-hidden
                />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {mood && (
        <p className="me-mood-feedback" aria-live="polite">
          {MOOD_FEEDBACK[mood]}
        </p>
      )}
    </section>
  );
}

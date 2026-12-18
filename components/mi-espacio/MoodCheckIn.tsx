'use client';

import type { CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CloudIcon } from '@animateicons/react/lucide/cloud-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { LeafIcon } from '@animateicons/react/lucide/leaf-icon';
import { SunIcon } from '@animateicons/react/lucide/sun-icon';
import { ZapIcon } from '@animateicons/react/lucide/zap-icon';
import '@/components/ui/FilterPills.css';
import { LayoutHighlight } from '@/components/ui/motion-primitives';
import { FADE_FAST } from '@/lib/ease';
import type { MoodValue } from './types';

interface MoodOption {
  value: MoodValue;
  label: string;
  icon: typeof SunIcon;
  gradient: string;
  accentColor: string;
  rgb: string;
  shadowColor: string;
  glowColor: string;
  glowHover: string;
}

const MOOD_OPTIONS: MoodOption[] = [
  {
    value: 'dificil',
    label: 'Día difícil',
    icon: HeartIcon,
    gradient: 'var(--indigo-gradient)',
    accentColor: 'var(--indigo)',
    rgb: 'var(--indigo-rgb)',
    shadowColor: 'var(--indigo-shadow)',
    glowColor: 'var(--indigo-glow)',
    glowHover: 'var(--indigo-glow-hover)',
  },
  {
    value: 'baja_energia',
    label: 'Con poca energía',
    icon: CloudIcon,
    gradient: 'linear-gradient(135deg, #C9AEE8 0%, #B38DDC 100%)',
    accentColor: '#B38DDC',
    rgb: '179, 141, 220',
    shadowColor: 'rgba(179, 141, 220, 0.32)',
    glowColor: 'rgba(179, 141, 220, 0.16)',
    glowHover: 'rgba(179, 141, 220, 0.32)',
  },
  {
    value: 'neutral',
    label: 'Neutral',
    icon: LeafIcon,
    gradient: 'linear-gradient(135deg, #56C5C7 0%, #2BC4BC 100%)',
    accentColor: '#2BC4BC',
    rgb: '43, 196, 188',
    shadowColor: 'rgba(43, 196, 188, 0.32)',
    glowColor: 'rgba(43, 196, 188, 0.16)',
    glowHover: 'rgba(43, 196, 188, 0.32)',
  },
  {
    value: 'bien',
    label: 'Bien',
    icon: SunIcon,
    gradient: 'linear-gradient(135deg, var(--orange-soft) 0%, var(--orange-soft) 100%)',
    accentColor: 'var(--orange-soft)',
    rgb: '244, 162, 97',
    shadowColor: 'rgba(244, 162, 97, 0.32)',
    glowColor: 'rgba(244, 162, 97, 0.16)',
    glowHover: 'rgba(244, 162, 97, 0.32)',
  },
  {
    value: 'energia',
    label: 'Con energía',
    icon: ZapIcon,
    gradient: 'linear-gradient(135deg, var(--orange) 0%, var(--orange) 100%)',
    accentColor: 'var(--orange)',
    rgb: '218, 123, 100',
    shadowColor: 'rgba(218, 123, 100, 0.32)',
    glowColor: 'rgba(218, 123, 100, 0.16)',
    glowHover: 'rgba(218, 123, 100, 0.32)',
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
  const reduce = useReducedMotion() ?? false;

  return (
    <section className="me-mood-bar" aria-label="Registro breve de energía">
      <div className="me-mood-head">
        <span className="me-mood-question">¿Cómo te sientes hoy?</span>
        <div className="categories-pill-row" role="group" aria-label="Selecciona cómo te sientes hoy">
          {MOOD_OPTIONS.map((opt) => {
            const selected = mood === opt.value;
            const Icon = opt.icon;
            return (
              <button
                key={opt.value}
                type="button"
                id={`mood-btn-${opt.value}`}
                aria-pressed={selected}
                onClick={() => onSelect(opt.value)}
                className={`category-pill ${selected ? 'active' : ''}`}
                style={
                  {
                    '--pill-gradient': opt.gradient,
                    '--pill-accent': opt.accentColor,
                    '--pill-rgb': opt.rgb,
                    '--pill-shadow': opt.shadowColor,
                    '--pill-glow': opt.glowColor,
                    '--pill-glow-hover': opt.glowHover,
                  } as CSSProperties
                }
              >
                <LayoutHighlight
                  active={selected}
                  layoutId="mood-active-pill"
                  className="category-pill-active"
                />
                <div className="pill-icon" aria-hidden="true">
                  <Icon size={15} />
                </div>
                <span className="pill-text">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {mood ? (
          <motion.p
            key={mood}
            className="me-mood-feedback"
            aria-live="polite"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -3 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            {MOOD_FEEDBACK[mood]}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

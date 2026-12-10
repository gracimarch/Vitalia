'use client';

import { useEffect, useRef } from 'react';
import { VoiceService } from '@/lib/voice';
import {
  SQUARE_BREATHING_INTRO,
  SQUARE_BREATHING_PHASES,
} from '@/lib/routine-speech';

const PHASE_MS = 4000;
const SIDE_LEN = 148;

const PHASES = [
  {
    text: 'INHALA',
    voice: SQUARE_BREATHING_PHASES[0],
    pathId: 'sq-side-0',
    labelId: 'sq-label-0',
    getDotPos: (pct: number) => ({ x: 26 + 148 * pct, y: 10 }),
  },
  {
    text: 'SOSTIENE',
    voice: SQUARE_BREATHING_PHASES[1],
    pathId: 'sq-side-1',
    labelId: 'sq-label-1',
    getDotPos: (pct: number) => ({ x: 190, y: 26 + 148 * pct }),
  },
  {
    text: 'EXHALA',
    voice: SQUARE_BREATHING_PHASES[2],
    pathId: 'sq-side-2',
    labelId: 'sq-label-2',
    getDotPos: (pct: number) => ({ x: 174 - 148 * pct, y: 190 }),
  },
  {
    text: 'SOSTIENE',
    voice: SQUARE_BREATHING_PHASES[3],
    pathId: 'sq-side-3',
    labelId: 'sq-label-3',
    getDotPos: (pct: number) => ({ x: 10, y: 174 - 148 * pct }),
  },
];

interface SquareBreathingProps {
  active: boolean;
  isPaused: boolean;
}

export default function SquareBreathing({ active, isPaused }: SquareBreathingProps) {
  const rafRef = useRef<number | null>(null);
  const cycleStartRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);
  const phaseIdxRef = useRef<number>(-1);
  const phaseTextRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      phaseIdxRef.current = -1;
      return;
    }

    // Reset UI
    PHASES.forEach((p) => {
      const pathEl = document.getElementById(p.pathId);
      const labelEl = document.getElementById(p.labelId);
      if (pathEl) {
        pathEl.style.transition = 'none';
        pathEl.setAttribute('stroke-dashoffset', String(SIDE_LEN));
        pathEl.classList.remove('glow');
      }
      labelEl?.classList.remove('active');
    });
    dotRef.current?.setAttribute('opacity', '0');

    cycleStartRef.current = performance.now();
    phaseIdxRef.current = -1;

    const introTimer = setTimeout(() => {
      VoiceService.speak(SQUARE_BREATHING_INTRO, true);
    }, 700);

    return () => {
      clearTimeout(introTimer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    if (isPaused) {
      pausedAtRef.current = performance.now();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }

    if (pausedAtRef.current > 0) {
      cycleStartRef.current += performance.now() - pausedAtRef.current;
      pausedAtRef.current = 0;
    }

    const loop = (now: number) => {
      const elapsed = now - cycleStartRef.current;
      const phaseIdx = Math.floor(elapsed / PHASE_MS) % 4;
      const phaseElapsed = elapsed % PHASE_MS;
      const phasePct = phaseElapsed / PHASE_MS;

      if (phaseIdx !== phaseIdxRef.current) {
        phaseIdxRef.current = phaseIdx;
        if (phaseTextRef.current) {
          phaseTextRef.current.textContent = PHASES[phaseIdx].text;
        }

        PHASES.forEach((p, i) => {
          const pathEl = document.getElementById(p.pathId);
          const labelEl = document.getElementById(p.labelId);
          if (!pathEl || !labelEl) return;

          if (i < phaseIdx) {
            pathEl.style.transition = 'none';
            pathEl.setAttribute('stroke-dashoffset', '0');
            pathEl.classList.remove('glow');
            labelEl.classList.remove('active');
          } else if (i === phaseIdx) {
            pathEl.style.transition = 'stroke-dashoffset 0.1s linear';
            pathEl.classList.add('glow');
            labelEl.classList.add('active');
            dotRef.current?.setAttribute('opacity', '1');
          } else {
            pathEl.style.transition = 'none';
            pathEl.setAttribute('stroke-dashoffset', String(SIDE_LEN));
            pathEl.classList.remove('glow');
            labelEl.classList.remove('active');
          }
        });

        if (phaseIdx === 0 && elapsed > PHASE_MS) {
          PHASES.forEach((p) => {
            const el = document.getElementById(p.pathId);
            if (el) el.setAttribute('stroke-dashoffset', String(SIDE_LEN));
          });
        }

        VoiceService.speak(PHASES[phaseIdx].voice, true);
      }

      const currentPath = document.getElementById(PHASES[phaseIdx].pathId);
      if (currentPath) {
        const offset = SIDE_LEN * (1 - phasePct);
        currentPath.setAttribute('stroke-dashoffset', offset.toFixed(2));
      }

      if (dotRef.current) {
        const pos = PHASES[phaseIdx].getDotPos(phasePct);
        dotRef.current.setAttribute('cx', pos.x.toFixed(1));
        dotRef.current.setAttribute('cy', pos.y.toFixed(1));
      }

      if (countRef.current) {
        countRef.current.textContent = String(Math.ceil((PHASE_MS - phaseElapsed) / 1000));
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, isPaused]);

  if (!active) return null;

  return (
    <div className="sq-breath-overlay active" aria-hidden="true">
      <div className="sq-breath-container">
        <div className="sq-breath-label sq-breath-label--top" id="sq-label-0">
          INHALA 4s
        </div>
        <div className="sq-breath-label sq-breath-label--right" id="sq-label-1">
          SOSTIENE 4s
        </div>
        <div className="sq-breath-label sq-breath-label--bottom" id="sq-label-2">
          EXHALA 4s
        </div>
        <div className="sq-breath-label sq-breath-label--left" id="sq-label-3">
          SOSTIENE 4s
        </div>

        <div className="sq-breath-svg-wrapper">
          <svg className="sq-breath-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <rect
              x="10"
              y="10"
              width="180"
              height="180"
              rx="16"
              ry="16"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="4"
            />
            <path
              id="sq-side-0"
              d="M 26 10 L 174 10"
              stroke="#80CACD"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray="148"
              strokeDashoffset="148"
              className="sq-side-path"
            />
            <path
              id="sq-side-1"
              d="M 190 26 L 190 174"
              stroke="#E1947F"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray="148"
              strokeDashoffset="148"
              className="sq-side-path"
            />
            <path
              id="sq-side-2"
              d="M 174 190 L 26 190"
              stroke="#a0d8b8"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray="148"
              strokeDashoffset="148"
              className="sq-side-path"
            />
            <path
              id="sq-side-3"
              d="M 10 174 L 10 26"
              stroke="#c4a3e0"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray="148"
              strokeDashoffset="148"
              className="sq-side-path"
            />
            <circle cx="10" cy="10" r="4" fill="rgba(255,255,255,0.2)" />
            <circle cx="190" cy="10" r="4" fill="rgba(255,255,255,0.2)" />
            <circle cx="190" cy="190" r="4" fill="rgba(255,255,255,0.2)" />
            <circle cx="10" cy="190" r="4" fill="rgba(255,255,255,0.2)" />
            <circle ref={dotRef} id="sq-breath-dot" cx="10" cy="10" r="6" fill="#fff" opacity="0" />
          </svg>

          <div className="sq-breath-center">
            <div ref={phaseTextRef} className="sq-breath-phase-text">
              INHALA
            </div>
            <div ref={countRef} className="sq-breath-count">
              4
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

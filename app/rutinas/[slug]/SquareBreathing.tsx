'use client';

import { useEffect, useRef } from 'react';
import { VoiceService } from '@/lib/voice';
import {
  SQUARE_BREATHING_INTRO,
  SQUARE_BREATHING_PHASES,
} from '@/lib/routine-speech';

const PHASE_MS = 4000;
const CYCLE_MS = PHASE_MS * 4;

// Rounded square path starting at top-left after corner, clockwise:
// Center (100,100), box from 14..186 (size 172), corner radius 28.
const SQ_PATH =
  'M 42 14 L 158 14 A 28 28 0 0 1 186 42 L 186 158 A 28 28 0 0 1 158 186 L 42 186 A 28 28 0 0 1 14 158 L 14 42 A 28 28 0 0 1 42 14 Z';

const PHASES = [
  { text: 'Inhala', voice: SQUARE_BREATHING_PHASES[0] },
  { text: 'Sostiene', voice: SQUARE_BREATHING_PHASES[1] },
  { text: 'Exhala', voice: SQUARE_BREATHING_PHASES[2] },
  { text: 'Sostiene', voice: SQUARE_BREATHING_PHASES[3] },
];

const SQ_STRAIGHT = 116; // 158 - 42
const SQ_RADIUS = 28;
const SQ_ARC = (Math.PI / 2) * SQ_RADIUS;
const SQ_SEG = SQ_STRAIGHT + SQ_ARC;
const SQ_TOTAL = SQ_SEG * 4;

/** Analytical point along SQ_PATH so the 60fps loop never calls getPointAtLength(). */
function getRoundedSquarePoint(dist: number): { x: number; y: number } {
  const seg = Math.min(3, Math.floor(dist / SQ_SEG));
  const local = dist - seg * SQ_SEG;
  if (local <= SQ_STRAIGHT) {
    if (seg === 0) return { x: 42 + local, y: 14 };
    if (seg === 1) return { x: 186, y: 42 + local };
    if (seg === 2) return { x: 158 - local, y: 186 };
    return { x: 14, y: 158 - local };
  }
  const theta = (local - SQ_STRAIGHT) / SQ_RADIUS;
  const cx = seg === 0 || seg === 1 ? 158 : 42;
  const cy = seg === 1 || seg === 2 ? 158 : 42;
  const startAngle = -Math.PI / 2 + seg * (Math.PI / 2);
  const angle = startAngle + theta;
  return {
    x: cx + Math.cos(angle) * SQ_RADIUS,
    y: cy + Math.sin(angle) * SQ_RADIUS,
  };
}

function easeSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

interface SquareBreathingProps {
  active: boolean;
  isPaused: boolean;
}

export default function SquareBreathing({ active, isPaused }: SquareBreathingProps) {
  const rafRef = useRef<number | null>(null);
  const cycleStartRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);
  const phaseIdxRef = useRef<number>(-1);
  const pathLengthRef = useRef<number>(0);

  const tracePathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const phaseTextRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLDivElement>(null);
  const stepDotsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      phaseIdxRef.current = -1;
      return;
    }

    const pathEl = tracePathRef.current;
    if (pathEl) {
      const totalLen = pathEl.getTotalLength();
      pathLengthRef.current = totalLen;
      pathEl.setAttribute('stroke-dasharray', String(totalLen));
      pathEl.setAttribute('stroke-dashoffset', String(totalLen));
    }

    dotRef.current?.setAttribute('opacity', '0');
    if (auraRef.current) {
      auraRef.current.style.transform = 'scale(0.62)';
    }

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
      const cycleElapsed = elapsed % CYCLE_MS;
      const cyclePct = cycleElapsed / CYCLE_MS;
      const phaseIdx = Math.floor(cycleElapsed / PHASE_MS);
      const phaseElapsed = cycleElapsed % PHASE_MS;
      const phasePct = phaseElapsed / PHASE_MS;

      if (phaseIdx !== phaseIdxRef.current) {
        phaseIdxRef.current = phaseIdx;
        if (phaseTextRef.current) {
          phaseTextRef.current.textContent = PHASES[phaseIdx].text;
        }
        stepDotsRef.current.forEach((dot, i) => {
          if (dot) dot.classList.toggle('is-active', i === phaseIdx);
        });
        dotRef.current?.setAttribute('opacity', '1');
        VoiceService.speak(PHASES[phaseIdx].voice, true);
      }

      // Smooth perimeter trace along rounded square
      const pathEl = tracePathRef.current;
      const totalLen = pathLengthRef.current;
      if (pathEl && totalLen > 0) {
        const currentLen = totalLen * cyclePct;
        pathEl.setAttribute('stroke-dashoffset', (totalLen - currentLen).toFixed(2));

        if (dotRef.current) {
          const pt = getRoundedSquarePoint(cyclePct * SQ_TOTAL);
          dotRef.current.setAttribute('cx', pt.x.toFixed(1));
          dotRef.current.setAttribute('cy', pt.y.toFixed(1));
        }
      }

      // Gentle breathing aura scale (expand on inhale, hold, contract on exhale, hold)
      if (auraRef.current) {
        let scale = 0.62;
        if (phaseIdx === 0) {
          scale = 0.62 + 0.38 * easeSine(phasePct);
        } else if (phaseIdx === 1) {
          scale = 1;
        } else if (phaseIdx === 2) {
          scale = 1 - 0.38 * easeSine(phasePct);
        } else {
          scale = 0.62;
        }
        auraRef.current.style.transform = `scale(${scale.toFixed(4)})`;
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
        <div ref={auraRef} className="sq-breath-aura" />

        <svg className="sq-breath-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sqVitaliaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ae7dd7" />
              <stop offset="100%" stopColor="#58afbd" />
            </linearGradient>
          </defs>

          <path
            d={SQ_PATH}
            fill="rgba(16, 12, 24, 0.34)"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="3"
          />

          <path
            ref={tracePathRef}
            d={SQ_PATH}
            fill="none"
            stroke="url(#sqVitaliaGrad)"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <circle
            ref={dotRef}
            cx="42"
            cy="14"
            r="6.5"
            fill="#ffffff"
            stroke="#ae7dd7"
            strokeWidth="2.5"
            opacity="0"
          />
        </svg>

        <div className="sq-breath-center">
          <div ref={phaseTextRef} className="sq-breath-phase-text">
            Inhala
          </div>
          <div ref={countRef} className="sq-breath-count">
            4
          </div>
          <div className="sq-breath-dots">
            {PHASES.map((p, i) => (
              <span
                key={`${p.text}-${i}`}
                ref={(el) => {
                  stepDotsRef.current[i] = el;
                }}
                className={`sq-breath-dot${i === 0 ? ' is-active' : ''}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

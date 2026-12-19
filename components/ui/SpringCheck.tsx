'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';

import './SpringCheck.css';

const VISUAL_DURATION = 0.2;
const RULE_END = 0.84;
const SWELL = 0.35;
/* Rounded check path (pathLength normalized to 1). */
const TICK_PATH = 'M4.5 12.5 9.2 17.2 19.5 6.8';
const ORIGIN = {
  left: 'left center',
  center: 'center',
  right: 'right center',
  none: 'left center',
} as const;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const zetaOf = (bounce: number) =>
  bounce <= 0 ? 1 : -Math.log(bounce) / Math.sqrt(Math.PI ** 2 + Math.log(bounce) ** 2);

const readings = (t: number, doneOpacity: number, strikeLag: number) => {
  const held = clamp01(t);
  return {
    fill: `scale(${Math.max(t, 0)})`,
    box: `scale(${1 + SWELL * Math.max(0, t - 1)})`,
    tick: 1 - held,
    word: 1 - (1 - doneOpacity) * held,
    rule: `scaleX(${clamp01((held - strikeLag) / (RULE_END - strikeLag))})`,
  };
};

export type SpringCheckStrike = 'left' | 'center' | 'right' | 'none';

export interface SpringCheckIndicatorProps {
  checked: boolean;
  /** Visual size of the box in px. @default 20 */
  boxSize?: number;
  /** Corner radius of the box in px. @default 6 */
  boxRadius?: number;
  /** Motion bounce (0-1). @default 0.2 */
  bounce?: number;
  /** Stroke/fill color. Defaults to Vitalia purple. */
  color?: string;
  /** Fill color when checked. Defaults to Vitalia purple. */
  fillColor?: string;
  /** Tick color. Defaults to white. */
  checkColor?: string;
  className?: string;
}

/**
 * Visual-only animated checkbox indicator.
 * Use inside an existing <label> that owns the native input/semantics.
 */
export function SpringCheckIndicator({
  checked,
  boxSize = 20,
  boxRadius = 6,
  bounce = 0.2,
  color = 'var(--purple, #7b46b8)',
  fillColor = 'var(--purple, #7b46b8)',
  checkColor = '#ffffff',
  className = '',
}: SpringCheckIndicatorProps) {
  const reduce = useReducedMotion();
  const t = useMotionValue(checked ? 1 : 0);
  const boxRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const tickRef = useRef<SVGPathElement>(null);

  const write = (value: number) => {
    const r = readings(value, 1, 0);
    if (fillRef.current) fillRef.current.style.transform = r.fill;
    if (boxRef.current) boxRef.current.style.transform = r.box;
    if (tickRef.current) tickRef.current.style.strokeDashoffset = String(r.tick);
  };

  useMotionValueEvent(t, 'change', write);
  useLayoutEffect(() => {
    write(t.get());
  });

  useEffect(() => {
    const target = checked ? 1 : 0;
    if (reduce) {
      t.jump(target);
      return undefined;
    }
    if (t.get() === target && t.getVelocity() === 0) return undefined;
    const controls = animate(t, target, {
      type: 'spring',
      visualDuration: VISUAL_DURATION,
      bounce: 1 - zetaOf(bounce),
    });
    return () => controls.stop();
  }, [checked, reduce, bounce, t]);

  const r = readings(t.get(), 1, 0);
  const ring = boxSize >= 24 ? 2 : 1.5;

  return (
    <span
      className={`spring-check-indicator${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      style={{
        '--sc-ink': color,
        '--sc-fill': fillColor,
        '--sc-check': checkColor,
        '--sc-box': `${boxSize}px`,
        '--sc-radius': `${boxRadius}px`,
        '--sc-ring': `${ring}px`,
      } as React.CSSProperties}
    >
      <span ref={boxRef} className="spring-check__box" style={{ transform: r.box }}>
        <span className="spring-check__ring" aria-hidden="true" />
        <span ref={fillRef} className="spring-check__fill" style={{ transform: r.fill }} />
        <svg className="spring-check__tick" viewBox="0 0 24 24" aria-hidden="true">
          <path
            ref={tickRef}
            d={TICK_PATH}
            pathLength={1}
            strokeDasharray={1}
            style={{ strokeDashoffset: r.tick }}
          />
        </svg>
      </span>
    </span>
  );
}

export interface SpringCheckProps {
  label: React.ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  value?: string;
  required?: boolean;
  /** Visual/text color. Defaults to Vitalia text color. */
  color?: string;
  /** Fill color when checked. Defaults to Vitalia purple. */
  fillColor?: string;
  /** Tick color. Defaults to white. */
  checkColor?: string;
  boxSize?: number;
  boxRadius?: number;
  /** Label font size in px. Inherits when omitted. */
  fontSize?: number;
  bounce?: number;
  strikeLag?: number;
  doneOpacity?: number;
  strike?: SpringCheckStrike;
  ariaLabel?: string;
  className?: string;
}

export interface SpringRadioIndicatorProps {
  checked: boolean;
  boxSize?: number;
  bounce?: number;
  color?: string;
  fillColor?: string;
  className?: string;
}

export function SpringRadioIndicator({
  checked,
  boxSize = 20,
  bounce = 0.2,
  color = 'var(--purple, #7b46b8)',
  fillColor = 'var(--purple, #7b46b8)',
  className = '',
}: SpringRadioIndicatorProps) {
  const reduce = useReducedMotion();
  const t = useMotionValue(checked ? 1 : 0);
  const boxRef = useRef<HTMLSpanElement>(null);
  const ring = boxSize >= 24 ? 2 : 1.5;
  const half = boxSize / 2;
  const ringRadius = half - ring / 2;
  const dotRadius = Number((boxSize * 0.24).toFixed(2));
  const fillRef = useRef<SVGCircleElement>(null);

  const write = (value: number) => {
    const v = clamp01(value);
    if (boxRef.current) {
      boxRef.current.style.transform = `scale(${1 + SWELL * Math.max(0, value - 1)})`;
    }
    if (fillRef.current) fillRef.current.style.transform = `scale(${v})`;
  };

  useMotionValueEvent(t, 'change', write);
  useLayoutEffect(() => { write(t.get()); });

  useEffect(() => {
    const target = checked ? 1 : 0;
    if (reduce) { t.jump(target); return undefined; }
    if (t.get() === target && t.getVelocity() === 0) return undefined;
    const controls = animate(t, target, {
      type: 'spring',
      visualDuration: VISUAL_DURATION,
      bounce: 1 - zetaOf(bounce),
    });
    return () => controls.stop();
  }, [checked, reduce, bounce, t]);

  return (
    <span
      className={`spring-radio-indicator${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      style={{
        '--sr-ink': color,
        '--sr-fill': fillColor,
        '--sr-box': `${boxSize}px`,
        '--sr-ring': `${ring}px`,
      } as React.CSSProperties}
    >
      <span ref={boxRef} className="spring-radio__box">
        <svg
          className="spring-radio__svg"
          width={boxSize}
          height={boxSize}
          viewBox={`0 0 ${boxSize} ${boxSize}`}
          aria-hidden="true"
        >
          <circle
            className="spring-radio__ring"
            cx={half}
            cy={half}
            r={ringRadius}
          />
          <circle
            ref={fillRef}
            className="spring-radio__dot"
            cx={half}
            cy={half}
            r={dotRadius}
            style={{
              transformOrigin: `${half}px ${half}px`,
              transform: `scale(${clamp01(t.get())})`,
            }}
          />
        </svg>
      </span>
    </span>
  );
}

export default function SpringCheck({
  label,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  id,
  name,
  value,
  required = false,
  color = 'var(--text-color, #333333)',
  fillColor = 'var(--purple, #7b46b8)',
  checkColor = '#ffffff',
  boxSize = 20,
  boxRadius = 6,
  fontSize,
  bounce = 0.2,
  strikeLag = 0.12,
  doneOpacity = 0.42,
  strike = 'none',
  ariaLabel,
  className = '',
}: SpringCheckProps) {
  const controlled = checked !== undefined;
  const [inner, setInner] = useState(defaultChecked);
  const on = controlled ? checked : inner;
  const reduce = useReducedMotion();

  const t = useMotionValue(on ? 1 : 0);
  const viaPointer = useRef(false);
  const instant = useRef(false);
  const rowRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const tickRef = useRef<SVGPathElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const cfg = useRef({ doneOpacity, strikeLag });
  useLayoutEffect(() => {
    cfg.current = { doneOpacity, strikeLag };
  }, [doneOpacity, strikeLag]);

  const write = (value: number) => {
    const r = readings(value, cfg.current.doneOpacity, cfg.current.strikeLag);
    const held = clamp01(value);
    if (fillRef.current) fillRef.current.style.transform = r.fill;
    if (boxRef.current) boxRef.current.style.transform = r.box;
    if (tickRef.current) tickRef.current.style.strokeDashoffset = String(r.tick);
    if (wordRef.current) {
      wordRef.current.style.opacity = String(r.word);
      if (strike !== 'none') {
        const alpha = clamp01((held - cfg.current.strikeLag) / (RULE_END - cfg.current.strikeLag));
        wordRef.current.style.textDecoration = alpha > 0 ? 'line-through' : 'none';
        wordRef.current.style.textDecorationColor = `color-mix(in srgb, currentColor ${Math.round(alpha * 100)}%, transparent)`;
      } else {
        wordRef.current.style.textDecoration = 'none';
      }
    }
  };

  useMotionValueEvent(t, 'change', write);
  useLayoutEffect(() => {
    write(t.get());
  });

  useEffect(() => {
    const target = on ? 1 : 0;
    if (reduce || instant.current) {
      instant.current = false;
      t.jump(target);
      return undefined;
    }
    if (t.get() === target && t.getVelocity() === 0) return undefined;
    const controls = animate(t, target, {
      type: 'spring',
      visualDuration: VISUAL_DURATION,
      bounce: 1 - zetaOf(bounce),
    });
    return () => controls.stop();
  }, [on, reduce, bounce, t]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || disabled) return;
    viaPointer.current = true;
    if (!reduce && rowRef.current) rowRef.current.dataset.pressed = '';
  };
  const handlePointerUp = () => {
    if (rowRef.current) delete rowRef.current.dataset.pressed;
  };
  const handlePointerCancel = () => {
    viaPointer.current = false;
    handlePointerUp();
  };
  const toggle = () => {
    if (disabled) return;
    instant.current = !viaPointer.current;
    viaPointer.current = false;
    const next = !on;
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  const r = readings(t.get(), doneOpacity, strikeLag);
  const ring = boxSize >= 24 ? 2 : 1.5;
  const gap = Math.min(14, Math.max(8, Math.round(boxSize * 0.5)));
  const ruleHeight = fontSize ? Math.max(1.5, Math.round(fontSize / 6) / 2) : 1.5;

  return (
    <button
      ref={rowRef}
      id={id}
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={ariaLabel}
      aria-required={required || undefined}
      disabled={disabled}
      data-name={name}
      data-value={value}
      className={`spring-check${className ? ` ${className}` : ''}`}
      style={{
        '--sc-ink': color,
        '--sc-fill': fillColor,
        '--sc-check': checkColor,
        '--sc-box': `${boxSize}px`,
        '--sc-radius': `${boxRadius}px`,
        '--sc-font': fontSize ? `${fontSize}px` : 'inherit',
        '--sc-ring': `${ring}px`,
        '--sc-gap': `${gap}px`,
        '--sc-row': `${Math.max(36, boxSize + 12)}px`,
        '--sc-rule': `${ruleHeight}px`,
        '--sc-origin': ORIGIN[strike] || ORIGIN.left,
      } as React.CSSProperties}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerCancel}
      onClick={toggle}
    >
      <span className="spring-check__press">
        <span ref={boxRef} className="spring-check__box" style={{ transform: r.box }}>
          <span className="spring-check__ring" aria-hidden="true" />
          <span ref={fillRef} className="spring-check__fill" style={{ transform: r.fill }} />
          <svg className="spring-check__tick" viewBox="0 0 24 24" aria-hidden="true">
            <path
              ref={tickRef}
              d={TICK_PATH}
              pathLength={1}
              strokeDasharray={1}
              style={{ strokeDashoffset: r.tick }}
            />
          </svg>
        </span>
      </span>
      <span className="spring-check__label">
        <span
          ref={wordRef}
          className="spring-check__word"
          style={(() => {
            const held = clamp01(t.get());
            const alpha = strike !== 'none' ? clamp01((held - strikeLag) / (RULE_END - strikeLag)) : 0;
            return {
              opacity: r.word,
              textDecoration: alpha > 0 ? 'line-through' : 'none',
              textDecorationColor: `color-mix(in srgb, currentColor ${Math.round(alpha * 100)}%, transparent)`,
            };
          })()}
        >
          {label}
        </span>
      </span>
      {/* Hidden input for native form participation when used in forms. */}
      {name ? (
        <input
          type="checkbox"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={value}
          checked={on}
          required={required}
          disabled={disabled}
          readOnly
          className="spring-check__native"
        />
      ) : null}
    </button>
  );
}

'use client';

import type { ReactNode } from 'react';
import './Pill.css';

export type PillSize = 'sm' | 'md';
export type PillIconPosition = 'left' | 'right';
export type PillVariant =
  | 'default'
  | 'article'
  | 'violet'
  | 'blue'
  | 'turquoise'
  | 'orange';

export interface PillProps {
  /** Pill label / content. */
  children: ReactNode;
  /** Optional icon rendered before or after the label. */
  icon?: ReactNode;
  /** Side the icon is rendered on (default: `'left'`). */
  iconPosition?: PillIconPosition;
  /** Padding / font-size scale (default: `'md'`). */
  size?: PillSize;
  /** Visual variant using Vitalia design tokens (default: `'default'`). */
  variant?: PillVariant;
  /** Extra CSS classes (e.g. for absolute positioning). */
  className?: string;
}

/**
 * Reusable pill atom supporting the default statement pill, the subtle
 * article/routine badge style (`article`), and design-token color variants
 * (`violet`, `blue`, `turquoise`, `orange`).
 */
export function Pill({
  children,
  icon,
  iconPosition = 'left',
  size = 'md',
  variant = 'default',
  className,
}: PillProps) {
  const classes = [
    'ui-atom-pill',
    `ui-atom-pill--${size}`,
    variant !== 'default' ? `ui-atom-pill--${variant}` : '',
    icon ? `ui-atom-pill--icon-${iconPosition}` : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {icon && iconPosition === 'left' && (
        <span className="ui-atom-pill-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ui-atom-pill-label">{children}</span>
      {icon && iconPosition === 'right' && (
        <span className="ui-atom-pill-icon" aria-hidden="true">
          {icon}
        </span>
      )}
    </span>
  );
}

export default Pill;

'use client';

import type { ReactNode } from 'react';
import './Pill.css';

export type PillSize = 'sm' | 'md';
export type PillIconPosition = 'left' | 'right';

export interface PillProps {
  /** Pill label / content. */
  children: ReactNode;
  /** Optional icon rendered before or after the label. */
  icon?: ReactNode;
  /** Side the icon is rendered on (default: `'left'`). */
  iconPosition?: PillIconPosition;
  /** Padding / font-size scale (default: `'md'`). */
  size?: PillSize;
  /** Extra CSS classes (e.g. for absolute positioning). */
  className?: string;
}

/**
 * Small rounded "statement" pill atom — solid dark teal background, white
 * text/icon, subtle light border and shadow.
 *
 * - Text-only: omit `icon`.
 * - Left icon: `iconPosition="left"` (default).
 * - Right icon: `iconPosition="right"`.
 */
export function Pill({
  children,
  icon,
  iconPosition = 'left',
  size = 'md',
  className,
}: PillProps) {
  const classes = [
    'ui-atom-pill',
    `ui-atom-pill--${size}`,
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

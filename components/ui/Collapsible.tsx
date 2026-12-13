'use client';

import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Collapse } from '@/components/ui/motion-primitives';

export interface CollapsibleProps {
  /** Visible summary text. */
  title: string;
  children: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Callback when the summary is clicked. */
  onToggle?: (open: boolean) => void;
  /** Extra classes for the root wrapper. */
  className?: string;
  /** Extra classes for the summary button. */
  summaryClassName?: string;
  /** Extra classes for the animated body. */
  bodyClassName?: string;
  /** Accessible id for the summary button. */
  id?: string;
}

/**
 * Reusable expandable card: a summary button plus a height-morphing body
 * built on the shared `Collapse` primitive. Replaces native `<details>`
 * with the same visual affordance plus fluid open/close animation.
 */
export function Collapsible({
  title,
  children,
  open: openProp,
  onToggle,
  className,
  summaryClassName,
  bodyClassName,
  id,
}: CollapsibleProps) {
  const reduce = useReducedMotion() ?? false;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;

  const toggle = () => {
    if (onToggle) onToggle(!open);
    else setInternalOpen((v) => !v);
  };

  return (
    <div className={className}>
      <button
        type="button"
        id={id}
        className={`collapsible-summary${summaryClassName ? ` ${summaryClassName}` : ''}`}
        aria-expanded={open}
        onClick={toggle}
      >
        <span>{title}</span>
        <motion.span
          aria-hidden="true"
          className="collapsible-chevron"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduce ? 0 : 0.25 }}
        >
          ▾
        </motion.span>
      </button>
      <Collapse open={open} className="collapsible-body" contentClassName={bodyClassName}>
        {children}
      </Collapse>
    </div>
  );
}

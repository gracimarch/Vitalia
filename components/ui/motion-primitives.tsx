'use client';

import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import {
  EASE_OUT,
  FADE_BASE,
  FADE_EXIT,
  SPRING_COLLAPSE,
} from '@/lib/ease';

export interface CollapseProps {
  open: boolean;
  children: ReactNode;
  /** Class applied to the animated (overflow-hidden) wrapper. */
  className?: string;
  /** Class applied to the inner content wrapper. */
  contentClassName?: string;
  id?: string;
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

/**
 * Height-morphing disclosure used by accordions and dynamically revealed
 * content. The children stay mounted, which keeps FAQ answers in the DOM
 * (SEO) and lets height animate to `auto` as the content changes.
 */
export function Collapse({
  open,
  children,
  className,
  contentClassName,
  id,
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: CollapseProps) {
  const reduce = useReducedMotion() ?? false;

  return (
    <motion.div
      id={id}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={!open}
      initial={false}
      animate={open ? 'open' : 'closed'}
      variants={{
        closed: { height: 0, opacity: 0 },
        open: { height: 'auto', opacity: 1 },
      }}
      transition={
        reduce
          ? { duration: 0 }
          : {
              height: SPRING_COLLAPSE,
              opacity: open ? FADE_BASE : FADE_EXIT,
            }
      }
      style={{ overflow: 'hidden' }}
      className={className}
    >
      <div className={contentClassName}>{children}</div>
    </motion.div>
  );
}

export interface LayoutHighlightProps {
  layoutId: string;
  className?: string;
  /** Pass true for keyboard/instant navigation to skip the morph. */
  instant?: boolean;
  /** Optional extra reduced-motion override (defaults to the user setting). */
  reduce?: boolean;
  /** Whether the highlight is active. Defaults to true for backwards compat. */
  active?: boolean;
}

/**
 * Active highlight pill. Renders per-item and morphs in/out (no X-axis slide),
 * so selection changes feel like the highlight transforms into the new item.
 */
export function LayoutHighlight({
  layoutId,
  className,
  instant = false,
  reduce,
  active = true,
}: LayoutHighlightProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const isReduced = reduce ?? prefersReduced;

  const restingShadow =
    'inset 0 0 10px 4px color-mix(in srgb, var(--pill-accent, #b571de) 14%, transparent)';

  return (
    <AnimatePresence initial={false}>
      {active ? (
        <motion.span
          layoutId={layoutId}
          aria-hidden="true"
          className={className}
          initial={
            isReduced || instant
              ? { opacity: 1, boxShadow: restingShadow }
              : { opacity: 0, scale: 0.4, boxShadow: restingShadow }
          }
          animate={{ opacity: 1, scale: 1, boxShadow: restingShadow }}
          exit={
            isReduced || instant
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  scale: 0.3,
                  boxShadow: restingShadow,
                  transition: { duration: 0.35, ease: [0.4, 0, 1, 1] },
                }
          }
          transition={
            isReduced || instant
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 28, mass: 0.7 }
          }
        />
      ) : null}
    </AnimatePresence>
  );
}

/** Fade + scale used for floating menu/popover surfaces. */
export const PANEL_MOTION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
} as const;

export const PANEL_TRANSITION = {
  duration: 0.22,
  ease: EASE_OUT,
} as const;

// Shared motion tokens for Vitalia UI components.
//
// All values are intentionally centralized so every morphing surface
// (popovers, drawers, accordions, tabs, modals) shares the same physical
// feel. Consumers should respect `prefers-reduced-motion` via
// `useReducedMotion()` or the helpers in `components/ui/motion-primitives`.

/** Signature ease used for enter/reveal transitions. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Signature ease used for exits and collapses. */
export const EASE_IN = [0.4, 0, 1, 1] as const;

/** Shared-layout morph (active pills, list highlights, tab thumb). */
export const SPRING_LAYOUT = {
  type: 'spring',
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const;

/** Playful morph for moving active pills/highlights. */
export const SPRING_MORPH = {
  type: 'spring',
  stiffness: 520,
  damping: 26,
  mass: 0.7,
} as const;

/** Menus, popovers and small floating surfaces. */
export const SPRING_POPOVER = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.7,
} as const;

/** Modals and dialogs. Slightly softer so the scale-up feels grounded. */
export const SPRING_MODAL = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.85,
} as const;

/** Drawers and full-height sheets. */
export const SPRING_SHEET = {
  type: 'spring',
  stiffness: 300,
  damping: 32,
  mass: 0.9,
} as const;

/** Height / size morphs such as accordions and expanding cards. */
export const SPRING_COLLAPSE = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
  mass: 0.8,
} as const;

/** Gentle content swap that should not attract attention. */
export const SPRING_SOFT = {
  type: 'spring',
  stiffness: 240,
  damping: 30,
  mass: 0.9,
} as const;

/** Fast fade for labels, badges and dynamic status copy. */
export const FADE_FAST = { duration: 0.16, ease: EASE_OUT } as const;
export const FADE_BASE = { duration: 0.24, ease: EASE_OUT } as const;
export const FADE_EXIT = { duration: 0.14, ease: EASE_IN } as const;

/** Shared transitions for overlays (backdrop + dialog pairing). */
export const OVERLAY_FADE = { duration: 0.22, ease: EASE_OUT } as const;

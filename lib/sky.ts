/**
 * Time-of-day sky palettes for the landing Hero.
 *
 * The period is derived from the browser's local clock, so every visitor sees
 * the sky that matches their own timezone without asking the server.
 */

export type SkyPeriod = 'morning' | 'noon' | 'night';

export interface SkyPalette {
  /** Normalized RGB stops consumed by the HeroClouds WebGL shader. */
  top: readonly [number, number, number];
  mid: readonly [number, number, number];
  bottom: readonly [number, number, number];
  /** Equivalent CSS colors for the pre-WebGL fallback gradient. */
  cssTop: string;
  cssMid: string;
  cssBottom: string;
}

export const SKY_PALETTES: Record<SkyPeriod, SkyPalette> = {
  // Pale mint sky built around --teal-light (#c9fff3), deeper at the top so
  // the clouds keep a little volume and the header stays legible.
  morning: {
    top: [0.294, 0.722, 0.651], // #4bb8a6
    mid: [0.541, 0.875, 0.808], // #8adfce
    bottom: [0.788, 1, 0.953], // #c9fff3
    cssTop: '#4bb8a6',
    cssMid: '#8adfce',
    cssBottom: '#c9fff3',
  },
  // Existing warm orange-apricot sky (the default look).
  noon: {
    top: [0.91, 0.459, 0.314], // #e87550
    mid: [0.957, 0.596, 0.431], // #f4986e
    bottom: [0.988, 0.788, 0.635], // #fcc9a2
    cssTop: '#e87550',
    cssMid: '#f4986e',
    cssBottom: '#fcc9a2',
  },
  // Deep indigo night built around --indigo-dark (#22365f).
  night: {
    top: [0.067, 0.11, 0.2], // #111c33
    mid: [0.133, 0.212, 0.373], // #22365f
    bottom: [0.204, 0.318, 0.529], // #345187
    cssTop: '#111c33',
    cssMid: '#22365f',
    cssBottom: '#345187',
  },
};

/**
 * Night: 20:00–05:59, morning/day: 06:00–10:59, noon/afternoon: 11:00–19:59.
 * `Date#getHours` already reflects the visitor's own timezone.
 */
export function getSkyPeriod(date: Date = new Date()): SkyPeriod {
  const hour = date.getHours();
  if (hour >= 20 || hour < 6) return 'night';
  if (hour < 11) return 'morning';
  return 'noon';
}

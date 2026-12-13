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
  // Clear sky-blue (celeste) palette, deeper at the top so the clouds keep
  // volume and the header / hero text stay legible.
  morning: {
    top: [0.29, 0.565, 0.851], // #4a90d9
    mid: [0.494, 0.769, 0.949], // #7ec4f2
    bottom: [0.784, 0.922, 1], // #c8ebff
    cssTop: '#4a90d9',
    cssMid: '#7ec4f2',
    cssBottom: '#c8ebff',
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
 * Night (indigo): 20:00–05:59
 * Sunrise & sunset (warm orange, `noon` palette): 06:00–07:59 and 18:00–19:59
 * Late morning & afternoon (pale mint/sky, `morning` palette): 08:00–17:59
 * `Date#getHours` already reflects the visitor's own timezone.
 */
export function getSkyPeriod(date: Date = new Date()): SkyPeriod {
  const hour = date.getHours();
  if (hour >= 20 || hour < 6) return 'night';
  if (hour < 8 || hour >= 18) return 'noon';
  return 'morning';
}

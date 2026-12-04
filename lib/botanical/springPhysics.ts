/**
 * Lightweight spring-damper physics, multi-harmonic wind synthesis,
 * and proximity field math for organic botanical animation.
 */

export interface SpringState {
  value: number;
  velocity: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

/**
 * Advances a 1D damped harmonic oscillator using clamped sub-steps so
 * high-refresh displays (120Hz) and slower tabs remain unconditionally stable.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const clampedDt = clamp(dt, 0.001, 0.045);
  const subSteps = clampedDt > 0.02 ? 2 : 1;
  const h = clampedDt / subSteps;

  for (let i = 0; i < subSteps; i++) {
    const force = (target - state.value) * stiffness;
    const accel = force - state.velocity * damping;
    state.velocity += accel * h;
    state.value += state.velocity * h;
  }

  return state.value;
}

export interface WindSample {
  /** Primary lateral displacement (-1..~1.3 scale). */
  sway: number;
  /** Derivative / gust surge for secondary follow-through & flutter. */
  gust: number;
  /** High-frequency flutter component for leaves and petals. */
  flutter: number;
}

/**
 * Evaluates a continuous, non-repeating botanical wind field at a given
 * horizontal meadow coordinate `xNorm` (0..1) and elapsed `time` (seconds).
 * Combines 3 incommensurate frequencies with a traveling gust envelope so
 * plants respond asynchronously across the landscape.
 */
export function sampleOrganicWind(
  time: number,
  xNorm: number,
  phaseOffset = 0,
  out: WindSample = { sway: 0, gust: 0, flutter: 0 }
): WindSample {
  const wavePhase = time * 1.15 - xNorm * 2.6 + phaseOffset;

  const primary = Math.sin(wavePhase * 0.62) * 0.65;
  const secondary = Math.sin(wavePhase * 1.37 + 1.1) * 0.25;
  const gustEnvelope = 0.72 + 0.38 * Math.sin(time * 0.27 - xNorm * 1.4 + phaseOffset * 0.5);
  const micro = Math.sin(time * 2.55 - xNorm * 3.8 + phaseOffset * 1.7) * 0.1;

  out.sway = (primary + secondary) * gustEnvelope + micro;
  out.gust =
    Math.cos(wavePhase * 0.62) * 0.62 * 0.65 * gustEnvelope +
    Math.cos(wavePhase * 1.37 + 1.1) * 1.37 * 0.25;
  out.flutter =
    Math.sin(time * 2.85 + xNorm * 4.2 + phaseOffset * 2.3) * 0.6 +
    Math.sin(time * 4.35 - xNorm * 2.1 + phaseOffset * 3.1) * 0.4;

  return out;
}

/**
 * Computes smooth Gaussian-falloff cursor displacement vector for a botanical element.
 * Returns normalized horizontal & vertical deflection scaled by proximity.
 */
export function computeProximityImpulse(
  pointerX: number,
  pointerY: number,
  pointerVx: number,
  pointerVy: number,
  targetX: number,
  targetY: number,
  radius: number,
  mode: 'repel' | 'attract' = 'repel'
): { x: number; y: number; intensity: number } {
  const dx = targetX - pointerX;
  const dy = targetY - pointerY;
  const distSq = dx * dx + dy * dy;
  const rSq = radius * radius;

  if (distSq > rSq * 3.5) {
    return { x: 0, y: 0, intensity: 0 };
  }

  const intensity = Math.exp(-distSq / (2 * rSq * 0.42));
  const dist = Math.sqrt(distSq) || 1;
  const sign = mode === 'repel' ? 1 : -1;

  const nx = (dx / dist) * sign;
  const ny = (dy / dist) * sign;

  const wakeX = clamp(pointerVx * 0.00055, -1, 1);
  const wakeY = clamp(pointerVy * 0.00055, -1, 1);

  return {
    x: (nx * 0.85 + wakeX * 0.45) * intensity,
    y: (ny * 0.65 + wakeY * 0.35) * intensity,
    intensity,
  };
}

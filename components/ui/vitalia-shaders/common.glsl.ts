/**
 * Shared GLSL utilities for Vitalia organic shaders.
 * Includes quintic gradient noise, 4/5-octave fBm, domain warping,
 * soft subsurface scattering (SSS), Mascot-derived Vitalia color palette,
 * and static blue-noise color-matched stippling with organic clustering.
 */

export const GLSL_COMMON = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

#define PI 3.14159265359
#define TAU 6.28318530718

// ── Mascot Palette (legacy defaults, kept for shader compatibility) ──
const vec3 COL_DEEP_VIOLET = vec3(0.32, 0.10, 0.56);
const vec3 COL_VIOLET      = vec3(0.52, 0.19, 0.78);
const vec3 COL_MAGENTA     = vec3(0.78, 0.24, 0.68);
const vec3 COL_PERIWINKLE  = vec3(0.45, 0.48, 0.92);
const vec3 COL_TURQUOISE   = vec3(0.24, 0.83, 0.78);
const vec3 COL_CORAL       = vec3(0.95, 0.43, 0.46);
const vec3 COL_ORANGE      = vec3(0.98, 0.60, 0.35);
const vec3 COL_PEACH       = vec3(0.99, 0.80, 0.66);
const vec3 COL_IVORY       = vec3(1.00, 0.96, 0.91);

// Smooth 2D gradient hash
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

// Unsigned hash in [0, 1] for jittered blue-noise cell placement
vec3 hash32(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

// Quintic-interpolated gradient noise in [0, 1]
float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  float a = dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));

  return 0.5 + 0.5 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// 3-octave fBm (sufficient for smooth low-frequency domain warping)
float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * gnoise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

// 4-octave fBm
float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * gnoise(p);
    p = rot * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

// Compute smooth domain-warp vector without an extra fBm field pass
void warpField(vec2 p, float t, out vec2 warpVec) {
  vec2 q = vec2(
    fbm3(p + vec2(0.0, 0.0) + vec2(t * 0.05, -t * 0.03)),
    fbm3(p + vec2(5.2, 1.3) + vec2(-t * 0.04, t * 0.05))
  );
  vec2 r = vec2(
    fbm3(p + 1.8 * q + vec2(1.7, 9.2) + vec2(t * 0.03, t * 0.02)),
    fbm3(p + 1.8 * q + vec2(8.3, 2.8) + vec2(-t * 0.02, -t * 0.04))
  );
  warpVec = (q - 0.5) * 0.6 + (r - 0.5) * 0.4;
}

// Subtle domain-warped fBm preserving smooth botanical silhouettes
float warpedFbm(vec2 p, float t, out vec2 warpVec) {
  vec2 q = vec2(
    fbm3(p + vec2(0.0, 0.0) + vec2(t * 0.05, -t * 0.03)),
    fbm3(p + vec2(5.2, 1.3) + vec2(-t * 0.04, t * 0.05))
  );
  vec2 r = vec2(
    fbm3(p + 1.8 * q + vec2(1.7, 9.2) + vec2(t * 0.03, t * 0.02)),
    fbm3(p + 1.8 * q + vec2(8.3, 2.8) + vec2(-t * 0.02, -t * 0.04))
  );
  warpVec = (q - 0.5) * 0.6 + (r - 0.5) * 0.4;
  return fbm4(p + 1.5 * r);
}

float radialMask(vec2 uv, vec2 center, float radius, float softness) {
  float d = length(uv - center);
  return 1.0 - smoothstep(radius - softness, radius + softness, d);
}

vec3 blendScreen(vec3 base, vec3 light, float amount) {
  vec3 s = 1.0 - (1.0 - base) * (1.0 - light);
  return mix(base, s, clamp(amount, 0.0, 1.0));
}

// Soft subsurface scattering: thin regions transmit warm luminous light
vec3 applySSS(vec3 baseCol, vec3 scatterCol, float thickness, float lightProx, float strength) {
  float transmittance = pow(clamp(1.0 - thickness, 0.0, 1.0), 1.6) * clamp(lightProx, 0.0, 1.0);
  return blendScreen(baseCol, scatterCol, transmittance * strength);
}

// High-frequency Interleaved Gradient Noise (blue-noise micro-dither)
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

// Hue-aware, color-coherent stipple color: varies within the local hue/sat/luma field.
vec3 sampleLocalPaletteHue(vec3 col, float selector, float shiftDir, float hueKey) {
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float maxC = max(col.r, max(col.g, col.b));
  float minC = min(col.r, min(col.g, col.b));
  float sat = (maxC - minC) / max(maxC, 0.001);

  // Hue-aware local nudge (keeps dots inside the same color family / patch).
  float warm = smoothstep(-0.10, 0.35, col.r - col.b);
  float aqua = smoothstep(0.05, 0.45, col.g - col.r);
  vec3 warmShift = mix(vec3(1.00, 0.72, 0.58), vec3(1.00, 0.88, 0.68), selector);
  vec3 coolShift = mix(vec3(0.34, 0.84, 0.86), vec3(0.66, 0.58, 0.96), selector);
  vec3 hueShift = mix(coolShift, warmShift, warm);
  hueShift = mix(hueShift, vec3(0.36, 0.92, 0.84), aqua * (1.0 - warm) * 0.45);

  float hueLuma = max(dot(hueShift, vec3(0.2126, 0.7152, 0.0722)), 0.001);
  hueShift *= (luma / hueLuma);

  // Small, hue-keyed variation (spatially coherent) instead of random jumps.
  float localMix = 0.10 + 0.18 * sat + 0.08 * (selector - 0.5);
  vec3 localHue = mix(col, hueShift, clamp(localMix, 0.06, 0.32));
  localHue = mix(localHue, col * vec3(1.02, 0.99, 0.97), (1.0 - hueKey) * 0.08);

  float valueMod = mix(0.76, 1.24, shiftDir);
  vec3 tinted = mix(col, localHue, 0.62);
  return clamp(tinted * valueMod, 0.02, 0.99);
}

// Animated blue-noise jittered stipple layer with adaptive size/spacing.
vec3 blueNoiseStippleLayer(vec3 col, vec2 fragCoord, float scale, float clusterField, float strength, float t, float hueKey, float density) {
  // Slow animated drift (keeps blue-noise feel, no flicker)
  vec2 anim = vec2(t * 0.14, t * 0.10);
  vec2 sp = fragCoord * scale + anim;
  vec2 i = floor(sp);
  vec2 f = fract(sp);

  float dotAccum = 0.0;
  float bestHue = 0.5;
  float bestVal = 0.5;
  float minD = 10.0;

  // Spatially correlated cell noise -> natural spacing/size variation
  float cellField = gnoise(i * 0.35 + vec2(hueKey * 2.0, density * 1.5));

  // Nearest 2x2 neighborhood around f (guarantees coverage for radius <= 0.42
  // when cell offsets are bounded to [0.18, 0.82]) — cuts 9 lookups down to 4.
  vec2 anchorOffset = step(0.5, f) - 1.0;

  for (int y = 0; y <= 1; y++) {
    for (int x = 0; x <= 1; x++) {
      vec2 neighbor = anchorOffset + vec2(float(x), float(y));
      vec2 cell = i + neighbor;
      vec3 rnd = hash32(cell);

      // Jittered center with minimum separation (blue-noise-like)
      vec2 offset = 0.18 + 0.64 * rnd.xy;
      vec2 diff = neighbor + offset - f;
      float d = length(diff);

      // Adaptive dot size: varies by local field, but smoothly
      float radius = mix(0.16, 0.40, rnd.z) * mix(0.88, 1.12, cellField);
      // Hue-aware clustering: group similar colors into cohesive patches
      float field = clusterField * 0.70 + density * 0.35 + cellField * 0.20;
      float presence = smoothstep(0.18, 0.70, field + (rnd.z - 0.5) * 0.38);
      float edge = 0.09 + 0.08 * rnd.x;
      float w = (1.0 - smoothstep(radius - edge, radius + edge * 0.35, d)) * presence;

      if (d < minD) {
        minD = d;
        bestHue = rnd.x;
        bestVal = rnd.y;
      }
      dotAccum = max(dotAccum, w);
    }
  }

  vec3 dotColor = sampleLocalPaletteHue(col, bestHue, bestVal, hueKey);
  // Keep dot inside the same color family (prevents speckles jumping across boundaries)
  dotColor = mix(col, dotColor, 0.72);
  return mix(col, dotColor, clamp(dotAccum * strength, 0.0, 0.90));
}

// Highly visible, lightweight pointillist stippling:
// hue-aware clusters, spatially correlated noise, adaptive density.
vec3 coloredBlueNoiseStipple(vec3 col, vec2 fragCoord, float intensity, float t, float grain) {
  if (grain <= 0.01) return col;
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float maxC = max(col.r, max(col.g, col.b));
  float minC = min(col.r, min(col.g, col.b));
  float sat = (maxC - minC) / max(maxC, 0.001);
  float warmth = smoothstep(-0.18, 0.30, col.r - col.b);
  float aqua = smoothstep(0.05, 0.45, col.g - col.r);
  float hueKey = fract(warmth * 0.62 + aqua * 0.38 + luma * 0.12);

  // Spatially correlated noise in color-field space (smooth boundaries, cohesive patches)
  float fieldA = gnoise(fragCoord * 0.024 + vec2(hueKey * 2.4, luma * 1.6));
  float fieldB = gnoise(fragCoord * 0.068 + vec2(warmth * 2.0, sat * 1.8) + vec2(4.2, 1.7));
  float colorField = fieldA * 0.62 + fieldB * 0.38;

  // Adaptive particle density by local hue/sat/luma (smoothly varying)
  float density = mix(0.62, 1.08, smoothstep(0.06, 0.55, sat));
  density *= mix(0.92, 1.06, smoothstep(0.10, 0.85, luma));
  density *= mix(0.95, 1.08, smoothstep(0.25, 0.75, colorField));

  float cluster = colorField * 0.80 + fieldB * 0.20;

  float toneWeight = mix(0.90, 0.64, smoothstep(0.58, 0.98, luma));
  float amount = clamp(grain, 0.0, 2.0);
  float intScale = clamp(0.85 + 0.20 * intensity, 0.70, 1.30);

  // Primary visible pigment dots
  col = blueNoiseStippleLayer(col, fragCoord, 0.34, cluster, toneWeight * amount * intScale * density, t, hueKey, density);

  // Secondary smaller dots (rotated, different scale) for rich pointillist texture
  mat2 rot = mat2(0.866, -0.5, 0.5, 0.866);
  col = blueNoiseStippleLayer(col, rot * fragCoord + vec2(37.0, 19.0), 0.62, cluster * 0.94 + 0.03, toneWeight * 0.82 * amount * intScale * density, t * 0.8 + 1.7, hueKey, density);

  // Micro color dither to keep gradients rich (small, color-coherent)
  float n1 = ign(fragCoord + vec2(t * 2.0, -t * 1.5)) - 0.5;
  float n2 = ign(fragCoord + vec2(17.0, 31.0) + vec2(-t * 1.5, t * 2.0)) - 0.5;
  vec3 fineTint = sampleLocalPaletteHue(col, n1 + 0.5, n2 + 0.5, hueKey);
  col = mix(col, fineTint, 0.05 * clamp(amount, 0.0, 1.5));

  return col;
}

vec3 finishColor(vec3 col, vec2 fragCoord, float intensity, float t, float grain) {
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, mix(1.18, 1.38, clamp(intensity * 0.5, 0.0, 1.0)));

  // Dreamy golden-hour overexposed bloom on bright areas
  float highKey = pow(clamp(luma, 0.0, 1.0), 2.1);
  col = blendScreen(col, mix(COL_PEACH, COL_IVORY, 0.68), highKey * 0.32 * intensity);

  col = col / (1.0 + max(col - 0.88, 0.0) * 0.25);
  col = clamp(col, 0.0, 1.0);
  col = coloredBlueNoiseStipple(col, fragCoord, intensity, t, grain);
  return clamp(col, 0.0, 1.0);
}
`;

export const VERTEX_SHADER = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

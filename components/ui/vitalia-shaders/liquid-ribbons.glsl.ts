import { GLSL_COMMON } from './common.glsl';

/**
 * Preset 4: Liquid Ribbons
 * Sculptural fanning bundle of 6 palm-like curved ribs arching from
 * bottom-left to top-right, with open creamy negative space in the
 * top-left corner. Unified botanical light (soft troughs, luminous ridges).
 *
 * Palette is intentionally reduced and mapped to real Vitalia tokens:
 * - Cream / ivory ground:   #FCFBFD
 * - Turquoise (brand):      #58AFBD
 * - Purple (brand):         #7B46B8
 * - Soft orange (brand):    #F4A261
 * - Deep plum (shadow):     #693A87
 */
export const LIQUID_RIBBONS_FRAGMENT = /* glsl */ `
${GLSL_COMMON}

uniform float uTime;
uniform vec2 uResolution;
uniform float uIntensity;
uniform float uGrain;
uniform float uZoom;
uniform vec2 uOffset;
uniform float uColorShift;
uniform float uShape;
uniform float uSpread;
uniform float uWaveAmp;

// Palette uniforms (set from TS): 0=deep/shadow, 1=cool/primary, 2=accent/mid, 3=warm/highlight, 4=light/cream
uniform vec3 uPal0;
uniform vec3 uPal1;
uniform vec3 uPal2;
uniform vec3 uPal3;
uniform vec3 uPal4;

varying vec2 vUv;

// Evaluate a single sculpted curved rib arching from bottom-left to upper-right.
// Returns vec3(alphaMask, crossGrad [0=trough .. 1=ridge], ridgeGlow)
vec3 evalRib(
  vec2 wp,
  float yOffset,
  float slope,
  float bend,
  float halfW,
  float topBlur,
  float botBlur,
  float phase,
  float wobble,
  float t
) {
  float localSlope = slope + 2.0 * bend * wp.x;

  // Whimsy but slow: a gentle traveling undulation + a soft breathing lift.
  // Amplitude is noticeable, frequency stays low so motion feels calm/playful.
  float breathe = 0.034 * sin(t * 0.8 + phase * 1.1);
  float undulate = wobble * 1.35 * sin(t * 0.85 + wp.x * 1.7 + phase);
  float flutter = wobble * 0.70 * sin(t * 1.25 + wp.x * 2.8 + phase * 0.65);

  float curve = yOffset + breathe + slope * wp.x + bend * wp.x * wp.x + undulate + flutter;
  float d = (wp.y - curve) * inversesqrt(1.0 + localSlope * localSlope);

  // Crisp-soft lower trough tuck, softer upper ridge rolloff (sculptural rib)
  float lowerEdge = smoothstep(-halfW - botBlur, -halfW + botBlur, d);
  float upperEdge = 1.0 - smoothstep(halfW - topBlur, halfW + topBlur, d);
  float mask = lowerEdge * upperEdge;

  float grad = clamp((d + halfW) / (2.0 * halfW), 0.0, 1.0);
  // Highlight ridge near upper-middle of each rib (grad ~ 0.72)
  float ridgeGlow = exp(-pow((grad - 0.72) * 3.0, 2.0));

  return vec3(mask, grad, ridgeGlow);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  float zoom = max(uZoom, 0.01);
  vec2 p = ((vUv - 0.5) * aspect) / zoom + uOffset;

  // Slow master time (noticeable motion comes from amplitude, not speed)
  float t = uTime * 0.62;

  // Shape controls (clamped for symmetry/good looks).
  // uShape: 0..1 blends between tighter/softer and wider/bolder while staying symmetric.
  float shape = clamp(uShape, 0.0, 1.0);
  float spreadCtl = clamp(uSpread, 0.0, 1.0);
  float waveCtl = clamp(uWaveAmp, 0.0, 1.0);
  float spacing = mix(0.17, 0.25, mix(shape, spreadCtl, 0.5));      // more space between ribs
  float width = mix(0.112, 0.148, shape * 0.85 + 0.15);              // bigger ribs, bounded
  float twist = mix(0.060, 0.100, shape);                            // progressive rotation amount
  float wave = mix(0.040, 0.095, mix(shape, waveCtl, 0.5));          // playful wobble amplitude (evident, still smooth)

  // Gentle whole-bundle sway for a playful, living feel
  float sway = (0.055 + 0.025 * shape) * sin(t * 0.7);
  float swayY = (0.032 + 0.018 * shape) * cos(t * 0.55 + 0.4);
  vec2 sp = p + vec2(sway * (0.3 + p.y), swayY * (0.2 - p.x));

  vec2 warpVec;
  // Slow-moving domain warp so the mist/ribbons breathe organically
  warpedFbm(sp * 1.0 + vec2(-0.8, 0.45) + vec2(t * 0.28, -t * 0.20), t * 0.9, warpVec);
  vec2 wp = sp + warpVec * (0.095 * uIntensity);

  // Palette mapping (reduced, 5 colors) with safe fallback to Vitalia token defaults.
  float palOk = step(0.001, uPal0.r + uPal0.g + uPal0.b + uPal4.r + uPal4.g + uPal4.b);
  vec3 C_DEEP   = mix(vec3(0.412, 0.227, 0.529), uPal0, palOk); // #693A87
  vec3 C_COOL   = mix(vec3(0.345, 0.686, 0.741), uPal1, palOk); // #58AFBD
  vec3 C_ACCENT = mix(vec3(0.482, 0.275, 0.722), uPal2, palOk); // #7B46B8
  vec3 C_WARM   = mix(vec3(0.957, 0.635, 0.380), uPal3, palOk); // #F4A261
  vec3 C_LIGHT  = mix(vec3(0.988, 0.984, 0.992), uPal4, palOk); // #FCFBFD

  // Small colorShift bias stays within the selected palette
  float cs = clamp(uColorShift, -1.0, 1.0);
  vec3 warmHi = mix(C_WARM, mix(C_WARM, C_LIGHT, 0.25), clamp(-cs * 0.35, 0.0, 1.0));
  vec3 warmSoft = mix(C_WARM, C_ACCENT, clamp(0.18 + cs * 0.18, 0.0, 0.45));
  vec3 coolMid = mix(C_COOL, mix(C_COOL, C_ACCENT, 0.35), clamp(cs * 0.35, 0.0, 1.0));
  vec3 shadow = mix(C_DEEP, C_ACCENT, clamp(0.35 + cs * 0.2, 0.0, 1.0));

  // ── Soft creamy background mist (kept airy, but not empty) ──
  vec3 bg = C_LIGHT;
  float mistField = smoothstep(0.0, 0.90, vUv.x + warpVec.x * 0.10);
  bg = mix(bg, mix(C_LIGHT, C_COOL, 0.28), mistField * 0.92);
  bg = mix(bg, mix(C_LIGHT, C_ACCENT, 0.10), smoothstep(0.90, 0.05, vUv.y + warpVec.y * 0.06) * 0.55);
  // keep a small airy corner, but pull color/coverage closer to top-left
  bg = mix(C_LIGHT, bg, smoothstep(-0.10, 0.45, length((vUv - vec2(0.08, 0.88)) * vec2(1.0, 0.9))));

  vec3 col = bg;

  // Global harmonious palette field across the bundle (no rainbow striping)
  vec3 globalMid = mix(coolMid, mix(C_COOL, C_LIGHT, 0.25), smoothstep(-0.30, 0.55, wp.x - wp.y * 0.4));
  globalMid = mix(globalMid, warmSoft, smoothstep(0.15, -0.50, wp.y) * 0.30);
  globalMid = mix(globalMid, warmHi, smoothstep(-0.05, 0.70, wp.x) * smoothstep(0.20, -0.35, wp.y) * 0.28);
  globalMid = mix(globalMid, C_COOL, 0.12); // keep cool/verde-agua visibly present

  // ── 6 Sculpted Fanning Ribs (back-to-front, rainbow-like symmetry) ──
  // Even spacing + uniform size for symmetry; each rib progressively rotates more.
  // Shifted up/left coverage and stronger curve to reduce empty top-left space.
  float topY = 0.28;
  float slope0 = 0.82;
  float bend0 = -0.34;

  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float yOff = topY - spacing * fi;
    float slope = slope0 - twist * fi;
    float bend = bend0 + 0.04 * fi;
    float phase = fi * 0.95;
    float wob = wave + fi * 0.003;

    // Keep rib silhouettes stable/symmetric; motion is in wobble/sway only.
    vec3 r = evalRib(wp, yOff, slope, bend, width, 0.034, 0.019, phase, wob, t);

    float pos = fi / 5.0;
    vec3 troughCol = mix(shadow * (0.92 - 0.08 * pos), C_ACCENT, 0.22 + 0.10 * pos);
    vec3 rCol = mix(troughCol, mix(globalMid, C_COOL, 0.42 * (1.0 - pos)), smoothstep(0.0, 0.54, r.y));
    rCol = mix(rCol, mix(warmHi, C_LIGHT, 0.38 - 0.16 * pos), smoothstep(0.54, 0.96, r.y) * (0.74 + 0.10 * pos));
    rCol = mix(rCol, C_COOL, 0.10 * (1.0 - pos)); // keep cool source color rich
    // First rib is slightly softer, but still present (avoid empty corner)
    float alpha = mix(0.84, 0.98, smoothstep(0.0, 0.35, pos));
    alpha = mix(alpha, 0.96, smoothstep(0.75, 1.0, pos));
    rCol = blendScreen(rCol, C_LIGHT, r.z * (0.28 + 0.06 * (1.0 - abs(pos - 0.5) * 2.0)) * uIntensity);
    col = mix(col, rCol, r.x * alpha);
  }

  // Soft diffused mist glow (reduced so top-left isn't too blank)
  float mistGlow = radialMask(wp, vec2(-0.22, 0.22), 0.52, 0.42);
  col = blendScreen(col, C_LIGHT * 0.28, mistGlow * 0.22 * uIntensity);

  // Subtle warm bloom near the lower-right where ribbons catch light
  float warmGlow = radialMask(wp, vec2(0.42, -0.28), 0.55, 0.40);
  col = blendScreen(col, C_WARM * 0.22, warmGlow * 0.18 * uIntensity);

  // Boost source color intensity
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, 1.22);

  col = finishColor(col, gl_FragCoord.xy, uIntensity, uTime, uGrain);
  gl_FragColor = vec4(col, 1.0);
}
`;

import { GLSL_COMMON } from './common.glsl';

/**
 * Preset 2: Flowing Folds
 * Thick, sculptural draped folds sweeping across the frame like layered silk.
 * Folds progressively thicken along their length, overlap with soft contact
 * shadows, and catch light with a diffuse+specular ridge model.
 *
 * Controls:
 * - uShape:     fold curvature / S-bend character (0..1)
 * - uSpread:    spacing between folds (0..1)
 * - uWaveAmp:   animation amplitude (0..1)
 * - uThickness: overall fold thickness multiplier
 * - uDepth:     shadow/occlusion strength
 */
export const FLOWING_FOLDS_FRAGMENT = /* glsl */ `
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
uniform float uThickness;
uniform float uDepth;

uniform vec3 uPal0;
uniform vec3 uPal1;
uniform vec3 uPal2;
uniform vec3 uPal3;
uniform vec3 uPal4;

varying vec2 vUv;

// Evaluate a single draped fold.
// Returns: x = mask, y = grad (0 = inner trough/shadow, 1 = outer lit ridge),
//          z = ridge highlight factor, w = axis position along fold (0..1, for thickening)
vec4 evalFold(
  vec2 wp,
  float yOffset,
  float slope,
  float bend,
  float sBend,
  float baseHalfW,
  float thicken,      // how much width grows along the fold
  float phase,
  float wobble,
  float t,
  float thickAxis     // 0..1 where thickness should be maximum (1 = thicker)
) {
  float axis = clamp(thickAxis, 0.0, 1.0);

  // Calm layered motion: slow breathe + traveling wave + gentle flutter
  float breathe  = 0.026 * sin(t * 0.55 + phase * 1.3);
  float travel   = wobble * 1.8 * sin(t * 0.70 + wp.x * 1.35 + phase);
  float travel2  = wobble * 0.75 * sin(t * 1.05 + wp.x * 2.4 + phase * 0.7 + 0.8);
  float swayY    = 0.022 * cos(t * 0.40 + phase * 0.9);

  float curve = yOffset + breathe + swayY
              + slope * wp.x
              + bend * wp.x * wp.x
              + sBend * sin(wp.x * 2.1 + phase * 0.6 + t * 0.25)
              + travel + travel2;

  float localSlope = slope + 2.0 * bend * wp.x + sBend * 2.1 * cos(wp.x * 2.1 + phase * 0.6 + t * 0.25);
  float d = (wp.y - curve) * inversesqrt(1.0 + localSlope * localSlope);

  // Progressive thickening: narrow near the "origin" side, fuller toward the sweep end
  float grow = mix(1.0 - thicken * 0.55, 1.0 + thicken * 0.90, smoothstep(0.0, 1.0, axis));
  // Extra body in the middle for a plush drape feel + gentle breathing
  grow *= 1.0 + 0.10 * sin(axis * PI) + 0.03 * sin(t * 0.6 + phase * 0.8);
  float halfW = baseHalfW * grow;

  // Softer top roll, firmer underside tuck, with subtle macro DOF toward the outer sweep
  float dof = mix(0.88, 1.24, smoothstep(0.2, 1.0, axis));
  float topBlur = halfW * 0.60 * dof;
  float botBlur = halfW * 0.25 * dof;
  float lowerEdge = smoothstep(-halfW - botBlur, -halfW + botBlur * 0.50, d);
  float upperEdge = 1.0 - smoothstep(halfW - topBlur, halfW + topBlur * 0.48, d);
  float mask = lowerEdge * upperEdge;

  float grad = clamp((d + halfW) / (2.0 * halfW), 0.0, 1.0);

  // Ridge highlight sits toward the lit upper face
  float ridge = exp(-pow((grad - 0.78) * 3.2, 2.0));

  return vec4(mask, grad, ridge, axis);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  float zoom = max(uZoom, 0.01);
  vec2 p = ((vUv - 0.5) * aspect) / zoom + uOffset;

  float t = uTime * 0.68;

  // Controls
  float shape    = clamp(uShape, 0.0, 1.0);
  float spread   = clamp(uSpread, 0.0, 1.0);
  float wave     = clamp(uWaveAmp, 0.0, 1.0);
  float thickMul = clamp(uThickness, 0.2, 2.2);
  float depthCtl = clamp(uDepth, 0.0, 2.0);

  // Global gentle sway so the whole drape breathes
  float swayX = (0.038 + 0.024 * wave) * sin(t * 0.45);
  float swayY = (0.026 + 0.018 * wave) * cos(t * 0.35 + 0.6);
  vec2 sp = p + vec2(swayX * (0.4 + p.y * 0.3), swayY);

  // Domain warp for organic silk-like distortion (kept subtle so folds read clearly)
  vec2 warpVec;
  warpedFbm(sp * 0.95 + vec2(0.8, -0.6) + vec2(t * 0.16, -t * 0.12), t * 0.70, warpVec);
  vec2 wp = sp + warpVec * (0.065 * uIntensity);

  // Palette mapping with safe fallback
  float palOk = step(0.001, uPal0.r + uPal0.g + uPal0.b + uPal4.r + uPal4.g + uPal4.b);
  vec3 C_DEEP  = mix(vec3(0.412, 0.227, 0.529), uPal0, palOk);
  vec3 C_COOL  = mix(vec3(0.345, 0.686, 0.741), uPal1, palOk);
  vec3 C_ACCENT= mix(vec3(0.482, 0.275, 0.722), uPal2, palOk);
  vec3 C_WARM  = mix(vec3(0.957, 0.635, 0.380), uPal3, palOk);
  vec3 C_LIGHT = mix(vec3(0.988, 0.984, 0.992), uPal4, palOk);

  float cs = clamp(uColorShift, -1.0, 1.0);
  vec3 warmHi = mix(C_WARM, mix(C_WARM, C_LIGHT, 0.30), clamp(-cs * 0.25, 0.0, 1.0));
  vec3 warmSoft = mix(C_WARM, C_ACCENT, clamp(0.12 + cs * 0.20, 0.0, 0.50));
  vec3 coolMid = mix(C_COOL, C_ACCENT, clamp(0.15 + cs * 0.25, 0.0, 0.55));
  vec3 shadowCol = mix(C_DEEP, C_ACCENT, clamp(0.28 + cs * 0.18, 0.0, 0.70));

  // ── Airy luminous background (cool aqua upper sky, warm creamy-peach lower horizon) ──
  vec3 bg = mix(C_LIGHT, mix(C_LIGHT, C_COOL, 0.14), 1.0 - smoothstep(0.28, 0.88, vUv.y + warpVec.y * 0.05));
  bg = mix(bg, mix(C_LIGHT, warmHi, 0.28), 1.0 - smoothstep(-0.05, 0.42, vUv.y + warpVec.x * 0.04));
  float bgGlow = exp(-pow((vUv.y - 0.50 + warpVec.y * 0.04) * 3.0, 2.0));
  bg = blendScreen(bg, mix(coolMid, C_LIGHT, 0.58) * 0.36, bgGlow * 0.48);

  // Soft distant haze behind folds for depth
  float haze = exp(-pow((wp.y + 0.15 - wp.x * 0.25) * 1.4, 2.0)) * 0.18;
  bg = blendScreen(bg, mix(warmSoft, C_LIGHT, 0.6), haze);

  vec3 col = bg;
  // Accumulate a soft shadow field from folds above (for contact shadows)
  float castShadow = 0.0;

  // Shared fold parameters
  float spacing = mix(0.155, 0.235, spread);          // distance between fold centers
  float baseW   = mix(0.105, 0.160, 0.55) * thickMul;  // base half-width (thick)
  float bendAmt = mix(0.22, 0.48, shape);              // exaggerated quadratic curvature
  float sAmt    = mix(0.05, 0.14, shape);              // exaggerated S-bend amount
  float wobble  = mix(0.018, 0.065, wave);             // motion amplitude
  float thicken = mix(0.55, 0.95, clamp(0.35 + shape * 0.65, 0.0, 1.0)); // progressive thickening along fold

  // Light direction (from upper-left) for consistent shading
  vec2 lightDir = normalize(vec2(-0.45, 0.85));

  // Define 4 folds back-to-front. Same material family, but each has its own
  // direction/rotation/curvature so the composition feels ordered, not repetitive.
  const int FOLD_COUNT = 4;
  for (int i = 0; i < FOLD_COUNT; i++) {
    float fi = float(i);
    float fN = fi / float(FOLD_COUNT - 1); // 0 = back, 1 = front

    // Per-fold configuration (direction, curve, placement)
    float yOff = 0.0;
    float slope = 0.9;
    float bend = 0.0;
    float sb = sAmt;
    float wMul = 1.0;
    float phase = fi * 1.37 + 0.4;
    float rot = 0.0;
    vec2 fwp = wp;

    if (i == 0) {
      // Back fold: upper sweep, gentle diagonal up-right
      yOff = 0.50;
      slope = 0.58;
      bend = bendAmt * (0.65 + 0.18 * sin(t * 0.65 + 0.4));
      sb = sAmt * (0.85 + 0.25 * cos(t * 0.50));
      wMul = 0.84;
      phase = 0.4;
      rot = 0.0;
      fwp = wp + vec2(0.12, 0.06);
    } else if (i == 1) {
      // Mid-back fold: opposite tilt, placed in its own band (minimal crossing)
      yOff = 0.04;
      slope = -0.48;
      bend = -bendAmt * (0.78 + 0.20 * cos(t * 0.58 + 1.2));
      sb = sAmt * (1.05 + 0.25 * sin(t * 0.45 + 0.8));
      wMul = 0.96;
      phase = 1.9;
      rot = 0.0;
      fwp = wp + vec2(-0.06, -0.02);
    } else if (i == 2) {
      // Front fold: mostly straight vertical (rotated into place)
      yOff = 0.06;
      slope = 0.04;
      bend = bendAmt * (0.42 + 0.16 * sin(t * 0.52 + 2.1));
      sb = sAmt * (0.58 + 0.22 * cos(t * 0.62 + 1.5));
      wMul = 1.14;
      phase = 3.2;
      rot = 1.18; // near-vertical orientation
      fwp = wp + vec2(0.34, 0.0);
    } else {
      // Front fold: mostly straight vertical, opposite side, thick anchor
      yOff = -0.08;
      slope = -0.03;
      bend = -bendAmt * (0.38 + 0.16 * cos(t * 0.48 + 3.0));
      sb = sAmt * (0.52 + 0.22 * sin(t * 0.55 + 2.4));
      wMul = 1.32;
      phase = 4.6;
      rot = -1.10; // near-vertical, opposite lean
      fwp = wp + vec2(-0.36, -0.02);
    }

    // Rotate local coords for folds that need different orientation
    float ca = cos(rot);
    float sa = sin(rot);
    fwp = vec2(ca * fwp.x - sa * fwp.y, sa * fwp.x + ca * fwp.y);

    // Spread control pushes folds apart/together while preserving their own bands
    float spreadOff = (fi - 1.5) * spacing * 0.95;
    yOff += spreadOff * (1.0 - abs(sin(rot)) * 0.65);
    // For rotated (vertical) folds, spread shifts them sideways via yOff in local space
    if (i >= 2) {
      yOff = (i == 2 ? 0.20 : -0.24) + (spread - 0.5) * 0.14;
    }
    // Shape control subtly amplifies each fold's own curvature
    bend *= mix(0.75, 1.20, shape);
    sb *= mix(0.75, 1.20, shape);

    // Thicker toward the top of the composition
    float thickAxis = clamp(wp.y * 0.95 + 0.55, 0.0, 1.0);
    vec4 fr = evalFold(fwp, yOff, slope, bend, sb, baseW * wMul, thicken, phase, wobble, t, thickAxis);
    float mask  = fr.x;
    float grad  = fr.y;
    float ridge = fr.z;
    float axis  = fr.w;

    // ── Color composition per fold (palette-driven) ──
    if (mask > 0.001) {
    // Back folds: cooler/lighter. Front folds: richer, warmer accents.
    vec3 coolBase = mix(coolMid, C_COOL, 0.25);
    vec3 warmBase = mix(warmSoft, C_WARM, 0.35);
    vec3 midTone  = mix(C_ACCENT, coolMid, 0.25 + 0.15 * sin(fi * 1.2));

    // Base color varies across the fold width (trough -> ridge)
    vec3 fCol = mix(shadowCol, midTone, smoothstep(0.0, 0.38, grad));
    fCol = mix(fCol, mix(coolBase, C_LIGHT, 0.35), smoothstep(0.32, 0.72, grad));
    fCol = mix(fCol, mix(warmHi, C_LIGHT, 0.45), smoothstep(0.68, 0.98, grad));

    // Per-fold hue personality (subtle variety, stays in palette)
    float foldTint = fract(fi * 0.37 + 0.1);
    vec3 tintA = mix(coolMid, C_ACCENT, foldTint);
    vec3 tintB = mix(warmSoft, coolBase, foldTint);
    fCol = mix(fCol, mix(tintA, tintB, smoothstep(0.2, 0.8, axis)), 0.18 * (0.6 + 0.4 * fN));

    // Front folds get a bit more saturation/body
    float satBoost = mix(0.96, 1.10, fN);
    float luma = dot(fCol, vec3(0.2126, 0.7152, 0.0722));
    fCol = mix(vec3(luma), fCol, satBoost);

    // ── Light / shadow treatment ──
    // Pseudo normal from fold gradient: lit face points "up/out" near ridge
    float facing = smoothstep(0.05, 0.95, grad);
    // Diffuse-like term shaped by a soft light from upper-left
    float diffuse = mix(0.36, 1.0, pow(facing, 0.82));
    // Soft specular ridge (silk sheen)
    float spec = pow(ridge, 1.35) * mix(0.42, 0.78, uIntensity);
    // Broad highlight lobe for silky material
    float sheen = exp(-pow((grad - 0.72) * 2.1, 2.0)) * 0.22 * uIntensity;

    // Inner shadow / ambient occlusion in trough (thicker folds = deeper shadow)
    float troughAO = (1.0 - smoothstep(0.0, 0.34, grad)) * (0.62 + 0.28 * fN);
    troughAO *= mix(0.55, 1.25, depthCtl);

    // Contact shadow: darken where this fold sits over previous ones (near its lower edge)
    float contact = (1.0 - smoothstep(0.0, 0.30, grad)) * mask;

    // Apply shading
    fCol *= diffuse;
    fCol = mix(fCol, shadowCol * 0.45, troughAO * 0.62);
    fCol = blendScreen(fCol, mix(C_LIGHT, warmHi, 0.30), spec);
    fCol = blendScreen(fCol, mix(C_LIGHT, coolMid, 0.18), sheen);

    // Subsurface/translucency near the thinner ridge edge (light passes through)
    float thinness = (1.0 - abs(grad - 0.82) * 2.5);
    float sss = clamp(thinness, 0.0, 1.0) * (1.0 - fN * 0.3);
    fCol = applySSS(fCol, mix(warmHi, C_LIGHT, 0.4), 1.0 - sss * 0.6, 0.55 + 0.35 * facing, 0.28 * uIntensity);

    // Depth cue: back folds slightly hazier/lighter
    vec3 depthHaze = mix(bg, C_LIGHT, 0.25);
    fCol = mix(fCol, depthHaze, (1.0 - fN) * 0.10);

    // Contact shadow: darken the backdrop beneath this fold's trough/underside
    float contactShadow = contact * mix(0.30, 0.70, depthCtl);
    col = mix(col, col * mix(0.86, 0.52, depthCtl), contactShadow * 0.75);

    // Composite fold
    col = mix(col, fCol, mask * 0.985);

    // Keep a small shadow memory for layered depth
    castShadow = max(castShadow * 0.6, contactShadow);
    }
  }

  // ── Top ambient bloom / soft light wash ──
  float topLight = 1.0 - smoothstep(0.15, 0.95, length((wp - vec2(-0.35, 0.45)) * vec2(0.9, 1.1)));
  col = blendScreen(col, mix(C_LIGHT, warmHi, 0.45) * 0.38, topLight * 0.30 * uIntensity);

  // Gentle bottom fill to keep folds grounded
  float bottomFill = (1.0 - smoothstep(-0.85, 0.35, wp.y)) * 0.10;
  col = mix(col, mix(col, shadowCol, 0.18), bottomFill * depthCtl);

  // Color shift (palette-consistent hue wander)
  float cs2 = clamp(uColorShift, -1.0, 1.0);
  col = mix(col, mix(col.bgr, col.grb, clamp(cs2 * 0.5 + 0.5, 0.0, 1.0)), abs(cs2) * 0.10);

  // Hue-aware palette remap (preserves cool vs warm contrast)
  {
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float warmth = clamp((col.r - col.b) * 1.4 + 0.5, 0.0, 1.0);
    vec3 pDark = mix(C_DEEP, C_COOL, 0.22);
    vec3 pCool = mix(C_COOL, C_ACCENT, 0.35);
    vec3 pWarm = mix(C_ACCENT, C_WARM, 0.65);
    vec3 pMid  = mix(pCool, pWarm, warmth);
    vec3 pLite = mix(mix(C_COOL, C_WARM, warmth), C_LIGHT, 0.72);
    vec3 pCol = mix(pDark, pMid, smoothstep(0.05, 0.44, l));
    pCol = mix(pCol, pWarm, smoothstep(0.40, 0.76, l) * 0.65);
    pCol = mix(pCol, pLite, smoothstep(0.72, 0.98, l));
    col = mix(col, mix(vec3(l), pCol, 0.98), 0.95 * palOk);
  }

  col = finishColor(col, gl_FragCoord.xy, uIntensity, uTime, uGrain);
  gl_FragColor = vec4(col, 1.0);
}
`;

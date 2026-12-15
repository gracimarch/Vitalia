import { GLSL_COMMON } from './common.glsl';

/**
 * Preset 1: Organic Bloom
 * Sculptural four-leaf pinwheel bloom with plump, softly rounded botanical lobes,
 * crisp radial fold creases meeting at a pinpoint center, progressive outer-edge
 * depth-of-field blur, and luminous subsurface/rim glow.
 *
 * Tunable uniforms:
 * - uShape:   petal fullness & lobe roundness (0 = sleek/tapered, 1 = plump/broad)
 * - uSpread:  radial reach & outer-edge softness (0 = compact, 1 = expansive/misty)
 * - uWaveAmp: organic breathing & gentle petal-sway amplitude
 */
export const ORGANIC_BLOOM_FRAGMENT = /* glsl */ `
${GLSL_COMMON}

uniform float uTime;
uniform vec2 uResolution;
uniform float uIntensity;
uniform float uGrain;
uniform float uZoom;
uniform vec2 uOffset;
uniform float uColorShift;

// Palette/shape uniforms (available for panel-driven variations)
uniform float uShape;
uniform float uSpread;
uniform float uWaveAmp;
uniform vec3 uPal0;
uniform vec3 uPal1;
uniform vec3 uPal2;
uniform vec3 uPal3;
uniform vec3 uPal4;

varying vec2 vUv;

float angleDiff(float a, float b) {
  return mod(a - b + PI, TAU) - PI;
}

// Sculpt a plump, softly rounded botanical lobe anchored at center (0, 0).
// Returns vec4(alphaMask, crossU [0..1], rNorm [0..1], dome3D [0..1])
vec4 cloverLeaflet(
  vec2 p,
  float angle,
  float span,
  float reach,
  float lobePower,
  float notchDepth,
  float seamCurve,
  float outerBlur
) {
  float r = length(p);
  float curvedAngle = atan(p.y, p.x) + seamCurve * smoothstep(0.015, 0.52, r) * sin(r * 2.8);

  float dSigned = angleDiff(curvedAngle, angle);
  float halfSpan = 0.5 * span;
  float dAng = abs(dSigned);

  // Crisp pinpoint radial seams at center, softening outward
  float arcDist = (dAng - halfSpan) * r;
  float seamWidth = mix(0.0022, 0.016, smoothstep(0.015, 0.48, r));
  float sectorMask = 1.0 - smoothstep(-seamWidth, seamWidth, arcDist);

  float u = clamp(0.5 + dSigned / max(span, 0.001), 0.0, 1.0);

  // Smooth, plump rounded-fan contour (subtle optional tip dimple)
  float lobe = pow(max(sin(u * PI), 0.0), lobePower);
  float softNotch = 1.0 - notchDepth * exp(-pow((u - 0.5) * 3.8, 2.0));
  float targetR = reach * lobe * softNotch;

  // Progressive depth-of-field blur toward outer rim
  float rBlur = mix(0.008, outerBlur, smoothstep(0.10, max(reach * 0.95, 0.12), r));
  float rMask = 1.0 - smoothstep(targetR - rBlur, targetR + rBlur, r);

  float rNorm = clamp(r / max(targetR, 0.001), 0.0, 1.0);
  // 3D convex pillow dome
  float dome = sin(u * PI) * sin(rNorm * PI * 0.88);

  return vec4(sectorMask * rMask, u, rNorm, clamp(dome, 0.0, 1.0));
}

// Directional 3D fold shading: shadow along one radial crease, luminous highlight across the lobe
vec3 shadeLobe(
  vec3 baseCol,
  vec3 shadowCol,
  vec3 highlightCol,
  float u,
  float rNorm,
  float dome,
  float flipFold,
  float intensity
) {
  float foldU = mix(u, 1.0 - u, flipFold);
  // Crease shadow near foldU = 0, lifting into midtone and bright rim
  float creaseShadow = smoothstep(0.38, 0.0, foldU) * smoothstep(0.02, 0.45, rNorm);
  vec3 c = mix(baseCol, shadowCol, creaseShadow * 0.52);

  // Pillowy 3D highlight on the lit side
  float lit = smoothstep(0.32, 0.92, foldU) * (0.45 + 0.55 * dome);
  c = blendScreen(c, highlightCol, lit * 0.34 * intensity);

  // Soft subsurface glow near center & outer rim
  c = applySSS(c, highlightCol, 1.0 - rNorm * 0.75, 0.78, 0.38 * intensity);
  return c;
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  float zoom = max(uZoom, 0.01);
  vec2 p = ((vUv - 0.5) * aspect) / zoom + uOffset;

  float t = uTime * 0.42;
  float shape = clamp(uShape, 0.0, 1.0);
  float spread = clamp(uSpread, 0.0, 1.0);
  float waveAmp = clamp(uWaveAmp, 0.0, 1.5);

  // Derived prop settings
  float lobePower = mix(0.52, 0.34, shape);
  float notchDepth = mix(0.06, 0.0, shape);
  float reachPulse = 1.0 + 0.06 * waveAmp * sin(t * 0.95) + 0.03 * waveAmp * cos(t * 1.6 + 0.7);
  float reachScale = mix(0.86, 1.18, spread) * reachPulse;
  float blurScale = mix(0.75, 1.25, spread);

  vec2 warpVec;
  float nField = warpedFbm(p * 1.12 + vec2(0.25, -0.18), t * (0.7 + 0.5 * waveAmp), warpVec);

  // Exaggerated organic breathing & center drift
  float breath = 1.0 + 0.075 * waveAmp * sin(t * 0.85) + 0.02 * waveAmp * sin(t * 1.55 + 0.4);
  vec2 center = vec2(0.02, 0.03) + vec2(sin(t * 0.52), cos(t * 0.44)) * (0.040 * waveAmp);
  vec2 rawBp = ((p - center) * 0.48) / breath;
  float rRaw = length(rawBp);
  vec2 bp = rawBp + warpVec * (0.060 * uIntensity * (0.5 + 0.7 * waveAmp) * smoothstep(0.03, 0.44, rRaw));

  float rot = (0.11 * sin(t * 0.42) + (nField - 0.5) * 0.07) * (0.4 + 0.8 * waveAmp);
  float cr = cos(rot), sr = sin(rot);
  bp = mat2(cr, -sr, sr, cr) * bp;

  // ── Atmospheric pastel sky background ──
  vec3 bg = mix(
    COL_PERIWINKLE * 0.42 + COL_IVORY * 0.58,
    COL_TURQUOISE * 0.44 + COL_IVORY * 0.56,
    smoothstep(0.95, 0.20, vUv.y + warpVec.y * 0.06)
  );
  bg = mix(bg, COL_IVORY * 0.95, smoothstep(0.12, 0.82, 1.0 - length(bp) * 1.02) * 0.46);
  float bottomCorner = (1.0 - smoothstep(0.0, 0.24, vUv.y)) * smoothstep(0.18, 0.62, abs(p.x));
  bg = mix(bg, mix(COL_DEEP_VIOLET, COL_PERIWINKLE, 0.48), bottomCorner * 0.58);

  vec3 col = bg;

  // ── Layer 1: Deep out-of-focus background echo lobes ──
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float sway = 0.11 * waveAmp * sin(t * 0.72 + fi * 1.57);
    float ang = fi * (PI * 0.5) + 0.76 + sway;
    vec4 leaf = cloverLeaflet(bp, ang, 1.44, 0.58 * reachScale, lobePower + 0.04, notchDepth, 0.04, 0.095 * blurScale);
    vec3 lCol = mix(COL_PERIWINKLE, COL_PEACH, leaf.y);
    lCol = mix(lCol, COL_IVORY, 0.54);
    col = mix(col, lCol, leaf.x * 0.42);
  }

  // ── Layer 2: Midground translucent offset lobes (upper-right & lower-left depth) ──
  {
    // Upper-right luminous pale lobe
    float swayUR = 0.09 * waveAmp * sin(t * 0.85 + 0.6);
    vec4 leafUR = cloverLeaflet(bp, 0.72 + swayUR, 1.32, 0.54 * reachScale, lobePower, 0.0, -0.04, 0.078 * blurScale);
    vec3 colUR = mix(COL_TURQUOISE, COL_IVORY, smoothstep(0.15, 0.85, leafUR.y));
    colUR = blendScreen(colUR, COL_IVORY, leafUR.z * 0.55 * uIntensity);
    col = mix(col, colUR, leafUR.x * 0.64);

    // Lower-left soft aqua-ivory lobe
    float swayLL = 0.09 * waveAmp * cos(t * 0.78 + 1.1);
    vec4 leafLL = cloverLeaflet(bp, -2.38 + swayLL, 1.38, 0.52 * reachScale, lobePower, 0.0, 0.04, 0.082 * blurScale);
    vec3 colLL = mix(COL_PERIWINKLE, COL_TURQUOISE, smoothstep(0.1, 0.7, leafLL.y));
    colLL = mix(colLL, COL_IVORY, smoothstep(0.45, 0.95, leafLL.z) * 0.55);
    col = mix(col, colLL, leafLL.x * 0.56);
  }

  // ── Layer 3: Foreground Hero 4-Leaf Pinwheel (asymmetrical, crisp center, soft outer DOF) ──
  // 1) Top lobe (deep violet/magenta crease -> coral/peach highlight)
  {
    float sway = 0.10 * waveAmp * sin(t * 0.92 + 0.2);
    vec4 leaf = cloverLeaflet(bp, 1.52 + sway, 1.36, 0.54 * reachScale, lobePower, notchDepth, 0.06, 0.072 * blurScale);
    vec3 lCol = mix(COL_DEEP_VIOLET, COL_MAGENTA, smoothstep(0.0, 0.45, leaf.y));
    lCol = mix(lCol, COL_CORAL, smoothstep(0.38, 0.78, leaf.y));
    lCol = mix(lCol, mix(COL_PEACH, COL_IVORY, 0.72), smoothstep(0.70, 0.98, leaf.y));
    lCol = shadeLobe(lCol, COL_DEEP_VIOLET, COL_IVORY, leaf.y, leaf.z, leaf.w, 0.0, uIntensity);
    col = mix(col, lCol, leaf.x * 0.94);
  }

  // 2) Bottom lobe (narrower fan: deep violet -> periwinkle -> turquoise -> ivory)
  {
    float sway = 0.09 * waveAmp * cos(t * 0.88 + 1.7);
    vec4 leaf = cloverLeaflet(bp, -1.62 + sway, 1.28, 0.50 * reachScale, lobePower + 0.06, notchDepth, -0.05, 0.075 * blurScale);
    vec3 lCol = mix(COL_DEEP_VIOLET, COL_PERIWINKLE, smoothstep(0.0, 0.44, leaf.y));
    lCol = mix(lCol, COL_TURQUOISE, smoothstep(0.38, 0.80, leaf.y));
    lCol = mix(lCol, mix(COL_PEACH, COL_IVORY, 0.68), smoothstep(0.74, 1.0, leaf.y));
    lCol = shadeLobe(lCol, COL_DEEP_VIOLET, COL_IVORY, leaf.y, leaf.z, leaf.w, 1.0, uIntensity);
    col = mix(col, lCol, leaf.x * 0.95);
  }

  // 3) Right lobe (broad plump fan: magenta/coral -> warm orange -> luminous peach/ivory)
  {
    float sway = 0.10 * waveAmp * sin(t * 0.84 + 3.1);
    vec4 leaf = cloverLeaflet(bp, -0.06 + sway, 1.56, 0.60 * reachScale, lobePower - 0.02, notchDepth * 0.5, -0.06, 0.068 * blurScale);
    vec3 lCol = mix(COL_DEEP_VIOLET, COL_MAGENTA, smoothstep(0.0, 0.32, leaf.y));
    lCol = mix(lCol, COL_CORAL, smoothstep(0.28, 0.66, leaf.y));
    lCol = mix(lCol, mix(COL_ORANGE, COL_PEACH, 0.58), smoothstep(0.60, 0.95, leaf.y));
    lCol = shadeLobe(lCol, COL_DEEP_VIOLET, mix(COL_PEACH, COL_IVORY, 0.6), leaf.y, leaf.z, leaf.w, 0.0, uIntensity);
    col = mix(col, lCol, leaf.x * 0.96);
  }

  // 4) Left lobe (soft, dreamy out-of-focus bloom with glowing ivory outer crescent)
  {
    float sway = 0.095 * waveAmp * cos(t * 0.80 + 4.4);
    vec4 leaf = cloverLeaflet(bp, 3.16 + sway, 1.48, 0.58 * reachScale, lobePower, notchDepth * 0.5, 0.06, 0.088 * blurScale);
    vec3 lCol = mix(COL_PERIWINKLE, COL_TURQUOISE, smoothstep(0.05, 0.52, leaf.y));
    lCol = mix(lCol, mix(COL_TURQUOISE, COL_IVORY, 0.55), smoothstep(0.46, 0.88, leaf.y));
    lCol = shadeLobe(lCol, COL_PERIWINKLE, COL_IVORY, leaf.y, leaf.z, leaf.w, 1.0, uIntensity);
    float outerCrescent = smoothstep(0.52, 0.98, leaf.z) * smoothstep(0.16, 0.86, leaf.y);
    lCol = blendScreen(lCol, COL_IVORY, outerCrescent * 0.84 * uIntensity);
    col = mix(col, lCol, leaf.x * 0.96);
  }

  // Soft diffused radial bloom at pinwheel center
  float centerPin = exp(-dot(bp, bp) * 38.0);
  col = blendScreen(col, mix(COL_PEACH, COL_IVORY, 0.78), centerPin * 0.24 * uIntensity);

  float cs = clamp(uColorShift, -1.0, 1.0);
  col = mix(col, mix(col.bgr, col.grb, clamp(cs * 0.5 + 0.5, 0.0, 1.0)), abs(cs) * 0.18);

  // Hue-aware palette remap (preserves cool vs warm contrast from the shader)
  {
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float warmth = clamp((col.r - col.b) * 1.4 + 0.5, 0.0, 1.0);
    vec3 pDark = mix(uPal0, uPal1, 0.22);
    vec3 pCool = mix(uPal1, uPal2, 0.35);
    vec3 pWarm = mix(uPal2, uPal3, 0.65);
    vec3 pMid  = mix(pCool, pWarm, warmth);
    vec3 pLite = mix(mix(uPal1, uPal3, warmth), uPal4, 0.72);
    vec3 pCol = mix(pDark, pMid, smoothstep(0.05, 0.44, l));
    pCol = mix(pCol, pWarm, smoothstep(0.40, 0.76, l) * 0.65);
    pCol = mix(pCol, pLite, smoothstep(0.72, 0.98, l));
    float palOk = step(0.001, uPal0.r+uPal0.g+uPal0.b+uPal4.r+uPal4.g+uPal4.b);
    col = mix(col, mix(vec3(l), pCol, 0.98), palOk);
  }
  col = finishColor(col, gl_FragCoord.xy, uIntensity, uTime, uGrain);
  gl_FragColor = vec4(col, 1.0);
}
`;

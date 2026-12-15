import { GLSL_COMMON } from './common.glsl';

/**
 * Preset 3: Living Waves
 * Layered lotus-chalice waves: a warm glowing heart, scalloped petal crowns,
 * and rolling velvet hills with playful slow motion.
 */
export const LIVING_WAVES_FRAGMENT = /* glsl */ `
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

// Rolling asymmetrical botanical wave: convex rounded domes with crisp downward cusps
float rollingHill(float x, float t, float baseDip, float rise, float freqL, float freqR, float phase, float amp) {
  float side = smoothstep(-0.10, 0.10, x);
  float ax = abs(x);
  float cup = pow(smoothstep(0.0, 0.45, ax), 1.25) * rise * 1.15;
  float sL = sin(ax * freqL * 0.55 - t * 0.65 + phase);
  float sR = sin(ax * freqR * 0.55 + t * 0.58 - phase * 0.8);
  // Convex dome-arches (+abs) with soft-sharp downward cusps between domes
  float domeL = sqrt(sL * sL + 0.018);
  float domeR = sqrt(sR * sR + 0.018);
  float wave = mix(domeL, domeR, side) * (amp * 1.65) * smoothstep(0.02, 0.28, ax);
  return baseDip + cup + wave;
}

// Graceful S-curved scalloped lotus petal contour rising from central valley
float lotusContour(float x, float baseY, float widthScale, float heightScale, float cuspAmp, float asym, float t) {
  float side = smoothstep(-0.15, 0.15, x);
  float ax = abs(x) / max(widthScale, 0.01);
  float arch = pow(clamp(ax, 0.0, 1.45), 1.08) * heightScale * 1.15 * mix(1.0 - asym, 1.0 + asym, side);
  float s = sin(ax * 3.4 + 0.35 + 0.10 * sin(t * 0.7));
  float softCusp = sqrt(s * s + 0.035);
  float scallop = -cuspAmp * softCusp * smoothstep(0.12, 0.88, ax);
  return baseY + arch + scallop;
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  float zoom = max(uZoom, 0.01);
  vec2 p = ((vUv - 0.5) * aspect) / zoom + uOffset;

  // Slow, playful motion (noticeable amplitude, calm tempo)
  float t = uTime * 0.24;

  float shape = clamp(uShape, 0.0, 1.0);
  float spreadCtl = clamp(uSpread, 0.0, 1.0);
  float waveCtl = clamp(uWaveAmp, 0.0, 1.0);
  float petalW = mix(0.92, 1.18, spreadCtl);
  float petalH = mix(0.88, 1.18, shape);
  float motion = mix(0.70, 1.40, waveCtl);

  vec2 warpVec;
  warpedFbm(p * 1.10 + vec2(-0.2, -0.8) + vec2(t * 0.10, -t * 0.06), t * 0.6, warpVec);
  vec2 wp = p + warpVec * (0.040 * uIntensity);

  // Gentle playful sway of the whole composition
  float sway = 0.022 * sin(t * 0.8) * motion;
  float bob = 0.012 * cos(t * 0.65 + 0.3) * motion;
  float cx = wp.x + sway + warpVec.x * 0.14;

  // ── Exaggerated misty pastel sky / background ──
  vec3 bg = mix(
    COL_PERIWINKLE * 0.62 + COL_IVORY * 0.38,
    COL_TURQUOISE * 0.58 + COL_IVORY * 0.42,
    smoothstep(0.98, 0.28, vUv.y + warpVec.y * 0.08)
  );
  bg = mix(bg, mix(COL_PEACH, COL_IVORY, 0.50), smoothstep(0.76, 0.14, vUv.y) * 0.72);
  bg = blendScreen(bg, COL_IVORY, radialMask(wp, vec2(0.0, 0.08), 0.60, 0.48) * 0.20);

  vec3 col = bg;

  // ── 5 Layered Scalloped Lotus Crown Petals rising from the central valley ──
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float breathe = 0.010 * sin(t * 0.9 + fi * 0.8) * motion;
    float baseY  = -0.36 + fi * 0.062 + breathe;
    float wScale = (0.22 + fi * 0.105) * petalW;
    float hScale = (0.26 + fi * 0.052) * petalH;
    float cusp   = 0.026 + fi * 0.008;
    float asym   = (fi - 2.0) * 0.018 + 0.012 * sin(t * 0.35);

    float yC = lotusContour(cx, baseY, wScale, hScale, cusp, asym, t + fi * 0.7);
    // subtle ripple so petals feel alive
    yC += (0.008 + 0.002 * fi) * sin(cx * (4.5 + fi * 0.5) - t * 1.1 * motion + fi) * motion;
    float d = (wp.y - bob) - yC;

    float rimLine = exp(-pow(d / (0.017 + fi * 0.006), 2.0));
    float innerVeil = 1.0 - smoothstep(-0.035, 0.11, d);
    float fadeWing = 1.0 - smoothstep(0.32 + fi * 0.11, 0.72 + fi * 0.13, abs(cx));

    vec3 petalEdgeCol = mix(COL_TURQUOISE, COL_PERIWINKLE, 0.28 + fi * 0.16);
    petalEdgeCol = mix(petalEdgeCol, COL_CORAL, smoothstep(0.20, 0.58, abs(cx)) * 0.28);
    petalEdgeCol = mix(petalEdgeCol, COL_IVORY, 0.42);

    vec3 veilCol = mix(COL_IVORY, mix(COL_PEACH, COL_TURQUOISE, 0.12), 0.34);

    col = mix(col, veilCol, innerVeil * fadeWing * (0.16 - fi * 0.022));
    col = mix(col, petalEdgeCol, rimLine * fadeWing * (0.50 - fi * 0.075));
  }

  // ── Central Warm Radiant Teardrop Glow (heart of the chalice) ──
  vec2 glowPos = vec2(-0.01 * sin(t * 0.55), -0.11 + 0.012 * sin(t * 0.7) + bob * 0.4);
  vec2 gd = (wp - glowPos) * vec2(1.38, 0.76);
  float coreGlow = exp(-dot(gd, gd) * 12.5);
  float midGlow  = exp(-dot(gd, gd) * 3.4);
  float wideGlow = exp(-dot(gd, gd) * 1.25);

  col = blendScreen(col, mix(COL_ORANGE, COL_PEACH, 0.58), wideGlow * 0.34 * uIntensity);
  col = blendScreen(col, mix(COL_ORANGE, COL_PEACH, 0.68), midGlow * 0.78 * uIntensity);
  col = blendScreen(col, COL_IVORY, coreGlow * 1.02 * uIntensity);

  // ── Flowing Background Wavy Crest ──
  {
    float yBackWave = -0.15 + 0.055 * sin(cx * 6.2 - t * 0.9 * motion) + 0.028 * cos(cx * 10.5 + t * 0.55 * motion);
    yBackWave += 0.010 * sin(t * 0.7 + cx * 2.0) * motion;
    float mask = 1.0 - smoothstep(yBackWave - 0.060, yBackWave + 0.055, wp.y);
    float rim = exp(-pow((wp.y - yBackWave) * 18.0, 2.0));
    vec3 bwCol = mix(COL_PERIWINKLE * 0.85, COL_TURQUOISE * 0.82, smoothstep(-0.5, 0.5, wp.x));
    bwCol = blendScreen(bwCol, COL_IVORY, rim * 0.40 * uIntensity);
    col = mix(col, bwCol, mask * 0.42);
  }

  // ── Midground Rolling Botanical Wave (sunlit rim facing glow) ──
  {
    float yHill = rollingHill(cx, t * motion, -0.31, 0.22, 8.8, 7.6, 0.5, 0.085 * motion);
    float mask = 1.0 - smoothstep(yHill - 0.034, yHill + 0.034, wp.y);
    float rim = exp(-pow((wp.y - yHill) * 22.0, 2.0));

    vec3 hCol = mix(mix(COL_DEEP_VIOLET, COL_PERIWINKLE, 0.35), COL_PERIWINKLE, smoothstep(-0.48, yHill, wp.y));
    hCol = mix(hCol, COL_TURQUOISE, smoothstep(0.18, 0.72, abs(cx)) * 0.46);
    hCol = applySSS(hCol, mix(COL_PEACH, COL_CORAL, 0.40), 1.0 - rim, 0.95, 0.76 * uIntensity);
    vec3 rimCol = mix(COL_PEACH, COL_IVORY, 0.42);
    hCol = blendScreen(hCol, rimCol, rim * 0.36 * uIntensity);
    col = mix(col, hCol, mask * 0.92);
  }

  // ── Foreground Deep Velvety Undulating Wave Silhouette ──
  {
    float yWave = rollingHill(cx, t * motion, -0.46, 0.26, 9.8, 8.4, 1.8, 0.095 * motion);
    float mask = 1.0 - smoothstep(yWave - 0.020, yWave + 0.028, wp.y);
    float depth = clamp((yWave - wp.y) / 0.30, 0.0, 1.0);
    float rim = exp(-pow((wp.y - yWave) * 24.0, 2.0));

    // Soft contact shadow cast onto the midground hill just above the foreground crest
    float castShadow = exp(-pow((wp.y - (yWave + 0.025)) * 18.0, 2.0)) * (1.0 - mask);
    col = mix(col, col * 0.90, castShadow * 0.18);

    vec3 wCol = mix(COL_MAGENTA, mix(COL_DEEP_VIOLET, COL_PERIWINKLE, 0.40), smoothstep(0.0, 0.64, depth));
    wCol = mix(wCol, COL_PERIWINKLE * 0.72, smoothstep(0.28, 0.85, abs(cx)) * 0.42);
    wCol = blendScreen(wCol, mix(COL_PEACH, COL_IVORY, 0.58), rim * (1.0 - smoothstep(0.0, 0.55, abs(cx))) * 0.65 * uIntensity);

    col = mix(col, wCol, mask * 0.97);
  }

  // extra soft bottom mist
  col = mix(col, mix(COL_DEEP_VIOLET, COL_PERIWINKLE, 0.35) * 0.55 + COL_IVORY * 0.10, smoothstep(0.18, -0.05, vUv.y) * 0.18);

  col = blendScreen(col, COL_IVORY * 0.72, exp(-dot(gd, gd) * 20.0) * 0.40 * uIntensity);

  float cs = clamp(uColorShift, -1.0, 1.0);
  col = mix(col, mix(col.bgr, col.grb, clamp(cs * 0.5 + 0.5, 0.0, 1.0)), abs(cs) * 0.12);

  // Hue-aware palette remap (preserves cool vs warm contrast from the shader)
  {
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float warmth = clamp((col.r - col.b) * 1.4 + 0.5, 0.0, 1.0);
    vec3 pDark = mix(mix(uPal0, uPal1, 0.45), uPal4, 0.18);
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

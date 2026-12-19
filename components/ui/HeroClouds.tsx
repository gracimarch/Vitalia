"use client";

import React, { useEffect, useRef } from "react";
import { SKY_PALETTES, type SkyPeriod } from "@/lib/sky";
import {
  SHADER_GROUP_LIMITS,
  detectShaderCapability,
  getShaderBudget,
} from "@/lib/shader-runtime";
import { useReducedVisualEffects } from "@/lib/visual-effects";

export interface HeroCloudsProps {
  /** Where the cloud clusters are anchored vertically (default 'top'). */
  anchor?: "top" | "bottom" | "full";
  /** Horizontal wind drift speed multiplier (default 0.25). */
  wind?: number;
  /** Organic billowing speed/intensity multiplier (default 0.45). */
  billow?: number;
  /** Internal WebGL resolution scale relative to CSS viewport size (default 0.18). */
  resolution?: number;
  /** Whether pointer movement subtly influences the clouds (default false). */
  interactive?: boolean;
  /** Time-of-day sky palette (default 'noon'). */
  skyPeriod?: SkyPeriod;
  className?: string;
  style?: React.CSSProperties;
}

const VERT_SHADER_GL2 = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const VERT_SHADER_GL1 = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

function buildFragmentShader(isWebGL2: boolean): string {
  const header = isWebGL2
    ? `#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
in vec2 vUv;
out vec4 fragColor;
`
    : `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
`;

  const outAssign = isWebGL2 ? "fragColor" : "gl_FragColor";

  return `${header}
uniform vec2 uResolution;
uniform float uTime;
uniform float uWind;
uniform float uBillow;
uniform float uAnchorMode; // 0.0 = top, 1.0 = bottom, 2.0 = full
uniform vec2 uPointer;
uniform vec3 uSkyTop;
uniform vec3 uSkyMid;
uniform vec3 uSkyBottom;

// Lightweight 2D hash & value noise for normalized 4-octave FBM
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Normalized 4-octave FBM (~0..1) with per-octave rotation to prevent grid artifacts
float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    sum += amp * valueNoise(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return sum * 1.06667;
}

void main() {
  // Time-of-day sky gradient (richer at top for crisp white text contrast)
  vec3 skyColor = mix(uSkyBottom, uSkyMid, smoothstep(0.0, 0.55, vUv.y));
  skyColor = mix(skyColor, uSkyTop, smoothstep(0.55, 1.0, vUv.y));

  // Vertical anchor mask evaluated before FBM so clear-sky pixels skip noise completely
  float anchorMask = 1.0;
  float verticalBias = 0.0;
  float topHeaderFade = 1.0;
  if (uAnchorMode < 0.5) {
    float distFromTop = 1.0 - vUv.y;
    verticalBias = smoothstep(0.18, 0.64, distFromTop) * 0.22;
    anchorMask = smoothstep(0.72, 0.08, distFromTop);
    // Softly tone down clouds in the top header band so white nav links stay crisp
    topHeaderFade = mix(0.32, 1.0, smoothstep(0.0, 0.16, distFromTop));
  } else if (uAnchorMode < 1.5) {
    float distFromBottom = vUv.y;
    verticalBias = smoothstep(0.18, 0.64, distFromBottom) * 0.22;
    anchorMask = smoothstep(0.72, 0.08, distFromBottom);
  }

  vec3 finalColor = skyColor;

  if (anchorMask > 0.002) {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2(vUv.x * aspect, vUv.y) + uPointer * 0.04;

    // Slow horizontal wind drift and gentle organic billowing
    float windShift = uTime * uWind * 0.085;
    float billowPhase = uTime * uBillow * 0.06;

    // Macro cluster noise (creates separated cloud islands with open sky gaps)
    vec2 macroUv = p * vec2(1.18, 1.68) - vec2(windShift * 0.75, billowPhase * 0.15);
    float macro = fbm(macroUv + vec2(3.1, 7.6));

    // Domain-warped detail FBM for rounded cumulus puffs
    vec2 warp = vec2(
      fbm(p * 1.40 - vec2(windShift * 0.45, -billowPhase * 0.30)),
      fbm(p * 1.40 + vec2(4.7 - windShift * 0.35, billowPhase * 0.25))
    );
    vec2 detailUv = p * vec2(3.20, 3.80) - vec2(windShift, billowPhase * 0.20) + (warp - 0.5) * 0.95;
    float detail = fbm(detailUv);

    float density = mix(macro, detail, 0.68);
    float field = density - verticalBias;
    float cloudAlpha = smoothstep(0.50, 0.68, field) * anchorMask;
    cloudAlpha = smoothstep(0.0, 1.0, cloudAlpha);

    if (cloudAlpha > 0.002) {
      vec3 cloudWhite = vec3(1.000, 1.000, 1.000);
      vec3 cloudLavender = vec3(0.961, 0.84, 0.8);
      float shadeSample = fbm(detailUv + vec2(0.08, 0.15));
      float litTop = clamp(0.54 + (detail - shadeSample) * 2.6 + (vUv.y - 0.55) * 0.42, 0.0, 1.0);
      vec3 cloudColor = mix(cloudLavender, cloudWhite, smoothstep(0.24, 0.82, litTop) * topHeaderFade);
      finalColor = mix(skyColor, cloudColor, cloudAlpha * 0.62 * topHeaderFade);
    }
  }

  ${outAssign} = vec4(finalColor, 1.0);
}
`;
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(
      "[HeroClouds] Shader compile error:",
      gl.getShaderInfoLog(shader),
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function HeroClouds({
  anchor = "top",
  wind = 0.25,
  billow = 0.45,
  resolution = 0.18,
  interactive = false,
  skyPeriod = "noon",
  className = "",
  style,
}: HeroCloudsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderFrameRef = useRef<(() => void) | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const reducedEffects = useReducedVisualEffects();
  const propsRef = useRef({
    anchor,
    wind,
    billow,
    resolution,
    interactive,
    skyPeriod,
  });

  useEffect(() => {
    propsRef.current = {
      anchor,
      wind,
      billow,
      resolution,
      interactive,
      skyPeriod,
    };
  }, [anchor, wind, billow, resolution, interactive, skyPeriod]);

  // Repaint with the new palette when the time-of-day period changes.
  useEffect(() => {
    renderFrameRef.current?.();
  }, [skyPeriod]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || reducedEffects) return;

    const capability = detectShaderCapability();
    if (!capability.supported) return;

    // The hero is the highest-priority surface: it always claims the first
    // slot when a context is available. If the budget is exhausted or the
    // context is lost, the CSS sky gradient on the wrapper remains visible.
    let released = false;
    let stopLoop = () => {};
    let canvas: HTMLCanvasElement | null = null;
    const budget = getShaderBudget();
    const slot = budget.acquire(
      "hero",
      () => {
        released = true;
        stopLoop();
        if (canvas && canvas.parentNode === container) {
          container.removeChild(canvas);
        }
      },
      "hero",
      SHADER_GROUP_LIMITS.hero,
    );
    if (!slot) {
      // Budget can be momentarily full during route transitions.
      // Retry when a slot is released while keeping the CSS gradient visible.
      const unsubscribe = budget.subscribeWaiter(() => {
        unsubscribe();
        setReloadKey((k) => k + 1);
      });
      return () => unsubscribe();
    }

    const releaseSlot = () => {
      if (released) return;
      released = true;
      getShaderBudget().release(slot);
    };

    // Create a fresh canvas per lifecycle so React StrictMode remounts or
    // context retries never inherit a previously lost WebGL canvas bitmap.
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";

    const contextOptions: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    };

    let isWebGL2 = true;
    let gl: WebGL2RenderingContext | WebGLRenderingContext | null =
      canvas.getContext("webgl2", contextOptions);
    if (!gl) {
      isWebGL2 = false;
      gl =
        (canvas.getContext(
          "webgl",
          contextOptions,
        ) as WebGLRenderingContext | null) ||
        (canvas.getContext(
          "experimental-webgl",
          contextOptions,
        ) as WebGLRenderingContext | null);
    }

    if (!gl || gl.isContextLost()) {
      releaseSlot();
      return;
    }

    const vertSrc = isWebGL2 ? VERT_SHADER_GL2 : VERT_SHADER_GL1;
    const fragSrc = buildFragmentShader(isWebGL2);

    const vertShader = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vertShader || !fragShader) {
      if (vertShader) gl.deleteShader(vertShader);
      if (fragShader) gl.deleteShader(fragShader);
      releaseSlot();
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
      releaseSlot();
      return;
    }

    gl.attachShader(program, vertShader);
    gl.attachShader(program, fragShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(
        "[HeroClouds] Program link error:",
        gl.getProgramInfoLog(program),
      );
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
      releaseSlot();
      return;
    }

    // Fullscreen triangle covering clip space [-1, 1]
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );

    const aPositionLoc = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPositionLoc);
    gl.vertexAttribPointer(aPositionLoc, 2, gl.FLOAT, false, 0, 0);

    const uResolutionLoc = gl.getUniformLocation(program, "uResolution");
    const uTimeLoc = gl.getUniformLocation(program, "uTime");
    const uWindLoc = gl.getUniformLocation(program, "uWind");
    const uBillowLoc = gl.getUniformLocation(program, "uBillow");
    const uAnchorModeLoc = gl.getUniformLocation(program, "uAnchorMode");
    const uPointerLoc = gl.getUniformLocation(program, "uPointer");
    const uSkyTopLoc = gl.getUniformLocation(program, "uSkyTop");
    const uSkyMidLoc = gl.getUniformLocation(program, "uSkyMid");
    const uSkyBottomLoc = gl.getUniformLocation(program, "uSkyBottom");

    gl.useProgram(program);

    let cssW = 1;
    let cssH = 1;
    let docLeft = 0;
    let docTop = 0;
    const syncSize = (): boolean => {
      if (!canvas || !gl) return false;
      const rect = container.getBoundingClientRect();
      docLeft = rect.left + window.scrollX;
      docTop = rect.top + window.scrollY;
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      const tierCap =
        capability.tier === "low" ? 0.12 : capability.tier === "medium" ? 0.16 : 0.18;
      const scale = Math.min(
        1,
        Math.max(0.1, Math.min(propsRef.current.resolution, tierCap)),
      );
      const targetW = Math.max(1, Math.round(cssW * scale));
      const targetH = Math.max(1, Math.round(cssH * scale));
      const resized = canvas.width !== targetW || canvas.height !== targetH;
      if (resized) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      return resized;
    };
    syncSize();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const viewLeft = docLeft - window.scrollX;
      const viewTop = docTop - window.scrollY;
      pointer.tx =
        ((e.clientX - viewLeft) / Math.max(1, cssW) - 0.5) * 2;
      pointer.ty =
        ((e.clientY - viewTop) / Math.max(1, cssH) - 0.5) * -2;
    };
    if (interactive) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let cancelled = false;
    let isVisible = true;
    let rafId = 0;
    let simTime = 0;
    let lastNow = performance.now();
    let lastDrawTime = 0;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    stopLoop = () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      stopLoop();
      // Remove the lost canvas immediately so Chromium never shows its
      // white sad-canvas overlay; the CSS sky gradient underneath stays crisp.
      if (canvas && canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      releaseSlot();
      gl = null;
      window.setTimeout(() => {
        if (container.isConnected) setReloadKey((k) => k + 1);
      }, 1500);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    const renderFrame = () => {
      if (cancelled || !gl || gl.isContextLost()) return;
      const {
        anchor: a,
        wind: w,
        billow: b,
        interactive: inter,
        skyPeriod: period,
      } = propsRef.current;
      const anchorCode = a === "top" ? 0.0 : a === "bottom" ? 1.0 : 2.0;
      const palette = SKY_PALETTES[period];

      if (inter) {
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
      } else {
        pointer.x = 0;
        pointer.y = 0;
      }

      gl.uniform2f(uResolutionLoc, cssW, cssH);
      gl.uniform1f(uTimeLoc, simTime);
      gl.uniform1f(uWindLoc, w);
      gl.uniform1f(uBillowLoc, b);
      gl.uniform1f(uAnchorModeLoc, anchorCode);
      gl.uniform2f(uPointerLoc, pointer.x, pointer.y);
      gl.uniform3f(uSkyTopLoc, palette.top[0], palette.top[1], palette.top[2]);
      gl.uniform3f(uSkyMidLoc, palette.mid[0], palette.mid[1], palette.mid[2]);
      gl.uniform3f(
        uSkyBottomLoc,
        palette.bottom[0],
        palette.bottom[1],
        palette.bottom[2],
      );

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    renderFrameRef.current = renderFrame;

    // Draw the initial frame before attaching the canvas to the DOM so an
    // unrendered WebGL buffer is never presented to the compositor.
    renderFrame();
    if (!gl || gl.isContextLost()) {
      releaseSlot();
      return;
    }
    container.appendChild(canvas);

    const tick = (now: number) => {
      if (cancelled || !isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      // Clouds drift slowly; 30fps is visually identical while halving GPU shader cost
      if (now - lastDrawTime < 32) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawTime = now;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      simTime += dt;
      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (
        !reducedMotion &&
        !rafId &&
        isVisible &&
        !document.hidden &&
        !cancelled
      ) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const resizeObs = new ResizeObserver(() => {
      const resized = syncSize();
      if (resized || reducedMotion || !rafId) {
        renderFrame();
      }
    });
    resizeObs.observe(container);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const intersectionObs = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
        }
      },
      { threshold: 0.01 },
    );
    intersectionObs.observe(container);

    startLoop();

    return () => {
      cancelled = true;
      renderFrameRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      intersectionObs.disconnect();
      resizeObs.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (canvas) {
        canvas.removeEventListener("webglcontextlost", handleContextLost);
        if (canvas.parentNode === container) container.removeChild(canvas);
      }
      if (gl && !gl.isContextLost()) {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vertShader);
        gl.deleteShader(fragShader);
      }
      releaseSlot();
    };
  }, [interactive, reloadKey, reducedEffects]);

  const palette = SKY_PALETTES[skyPeriod];

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        backgroundColor: palette.cssMid,
        backgroundImage: `linear-gradient(180deg, ${palette.cssTop} 0%, ${palette.cssMid} 48%, ${palette.cssBottom} 100%)`,
        ...style,
      }}
    />
  );
}

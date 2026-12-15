'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { Mesh, Program, Renderer, Triangle } from 'ogl';
import { VERTEX_SHADER } from './vitalia-shaders/common.glsl';
import {
  VITALIA_SHADER_PALETTES,
  VITALIA_SHADER_PRESETS,
  type VitaliaShaderPaletteId,
  type VitaliaShaderVariant,
} from './vitalia-shaders';
import './VitaliaShader.css';

export type { VitaliaShaderPaletteId, VitaliaShaderVariant };

export interface VitaliaShaderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Which of the four Vitalia organic shader presets to render. */
  variant?: VitaliaShaderVariant;
  /** Color palette applied by shaders that support palette uniforms. */
  palette?: VitaliaShaderPaletteId;
  /** Animation speed multiplier (1 = default calm organic drift, 0 = paused). */
  speed?: number;
  /** Visual intensity multiplier for bloom, warp depth, and color richness. */
  intensity?: number;
  /** Zoom level (1 = default framing, >1 zooms in, <1 zooms out). */
  zoom?: number;
  /** Horizontal spatial offset in UV units (shifts the composition). */
  offsetX?: number;
  /** Vertical spatial offset in UV units (shifts the composition). */
  offsetY?: number;
  /** Color variation shift (-1..1) to bias the palette toward different Vitalia tones. */
  colorShift?: number;
  /** Shape/detail variation for supported shaders (0..1). */
  shape?: number;
  /** Ribbon spacing/spread for liquid-ribbons (0..1). */
  spread?: number;
  /** Ribbon motion amplitude for liquid-ribbons (0..1). */
  waveAmp?: number;
  /** Fold/ribbon thickness multiplier (0.2..2, default 1). Used by flowing-folds. */
  thickness?: number;
  /** Shadow/depth strength (0..2, default 1). Used by flowing-folds. */
  depth?: number;
  /** Stipple/grain strength (0 = off, 1 = strong default). */
  grain?: number;
  /** Maximum devicePixelRatio cap (defaults to 2). */
  maxDpr?: number;
  className?: string;
  style?: CSSProperties;
}

const toVec3 = (rgb: [number, number, number]) =>
  new Float32Array([rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]);

const INITIAL_PHASE_SECONDS = 3.2;

const isDarkTheme = () =>
  typeof document !== 'undefined' &&
  document.documentElement.getAttribute('data-theme') === 'dark';

const resolvePaletteId = (id: VitaliaShaderPaletteId): VitaliaShaderPaletteId =>
  id === 'white' && isDarkTheme() ? 'white-dark' : id;

export function VitaliaShader({
  variant = 'organic-bloom',
  palette = 'warm-cool-duo',
  speed = 1,
  intensity = 1,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  colorShift = 0,
  shape = 0.5,
  spread = 0.5,
  waveAmp = 0.5,
  thickness = 1.0,
  depth = 1.0,
  grain = 1.0,
  maxDpr = 2,
  className = '',
  style,
  ...rest
}: VitaliaShaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Live refs so prop updates apply smoothly without recreating the WebGL context
  const speedRef = useRef(speed);
  const intensityRef = useRef(intensity);
  const zoomRef = useRef(zoom);
  const offsetXRef = useRef(offsetX);
  const offsetYRef = useRef(offsetY);
  const colorShiftRef = useRef(colorShift);
  const shapeRef = useRef(shape);
  const spreadRef = useRef(spread);
  const waveAmpRef = useRef(waveAmp);
  const thicknessRef = useRef(thickness);
  const depthRef = useRef(depth);
  const grainRef = useRef(grain);
  const paletteRef = useRef(palette);
  const renderFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    speedRef.current = speed;
    intensityRef.current = intensity;
    zoomRef.current = zoom;
    offsetXRef.current = offsetX;
    offsetYRef.current = offsetY;
    colorShiftRef.current = colorShift;
    shapeRef.current = shape;
    spreadRef.current = spread;
    waveAmpRef.current = waveAmp;
    thicknessRef.current = thickness;
    depthRef.current = depth;
    grainRef.current = grain;
    paletteRef.current = palette;
    renderFrameRef.current?.();
  }, [speed, intensity, zoom, offsetX, offsetY, colorShift, shape, spread, waveAmp, thickness, depth, grain, palette]);

  const preset = VITALIA_SHADER_PRESETS[variant] ?? VITALIA_SHADER_PRESETS['organic-bloom'];

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: Renderer | null = null;
    let gl: Renderer['gl'] | null = null;
    let program: Program | null = null;
    let geometry: Triangle | null = null;
    let mesh: Mesh | null = null;
    let canvas: HTMLCanvasElement | null = null;

    let rafId: number | null = null;
    let isDisposed = false;
    let isInViewport = true;
    let isDocumentVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let prefersReducedMotion = false;

    let simTime = INITIAL_PHASE_SECONDS;
    let lastTimestamp = 0;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    prefersReducedMotion = motionQuery?.matches ?? false;

    const getDpr = () =>
      typeof window !== 'undefined'
        ? Math.min(window.devicePixelRatio || 1, Math.max(1, maxDpr))
        : 1;

    try {
      renderer = new Renderer({
        alpha: false,
        antialias: true,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        dpr: getDpr(),
      });
      gl = renderer.gl;
      canvas = gl.canvas as HTMLCanvasElement;
    } catch {
      return;
    }

    if (!gl || !canvas) {
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (canvas && canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    try {
      geometry = new Triangle(gl);
      const pal = VITALIA_SHADER_PALETTES[resolvePaletteId(paletteRef.current)] ?? VITALIA_SHADER_PALETTES['warm-cool-duo'];
      program = new Program(gl, {
        vertex: VERTEX_SHADER,
        fragment: preset.fragment,
        uniforms: {
          uTime: { value: simTime },
          uResolution: { value: new Float32Array([1, 1]) },
          uIntensity: { value: intensityRef.current },
          uZoom: { value: zoomRef.current },
          uOffset: { value: new Float32Array([offsetXRef.current, offsetYRef.current]) },
          uColorShift: { value: colorShiftRef.current },
          uShape: { value: shapeRef.current },
          uSpread: { value: spreadRef.current },
          uWaveAmp: { value: waveAmpRef.current },
          uThickness: { value: thicknessRef.current },
          uDepth: { value: depthRef.current },
          uGrain: { value: grainRef.current },
          uPal0: { value: toVec3(pal.colors[0]) },
          uPal1: { value: toVec3(pal.colors[1]) },
          uPal2: { value: toVec3(pal.colors[2]) },
          uPal3: { value: toVec3(pal.colors[3]) },
          uPal4: { value: toVec3(pal.colors[4]) },
        },
        depthTest: false,
        depthWrite: false,
      });
      mesh = new Mesh(gl, { geometry, program });
    } catch {
      return;
    }

    container.appendChild(canvas);

    let lastWidth = 0;
    let lastHeight = 0;
    let lastDpr = 0;

    const syncSize = () => {
      if (!renderer || !program || !container || isDisposed) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = getDpr();
      if (width === lastWidth && height === lastHeight && dpr === lastDpr) return false;
      lastWidth = width;
      lastHeight = height;
      lastDpr = dpr;
      renderer.dpr = dpr;
      renderer.setSize(width, height);
      const res = program.uniforms.uResolution.value as Float32Array;
      res[0] = gl!.drawingBufferWidth;
      res[1] = gl!.drawingBufferHeight;
      return true;
    };

    const renderFrame = () => {
      if (!renderer || !mesh || !program || isDisposed) return;
      program.uniforms.uTime.value = simTime;
      program.uniforms.uIntensity.value = intensityRef.current;
      program.uniforms.uZoom.value = zoomRef.current;
      const offset = program.uniforms.uOffset.value as Float32Array;
      offset[0] = offsetXRef.current;
      offset[1] = offsetYRef.current;
      program.uniforms.uColorShift.value = colorShiftRef.current;
      if (program.uniforms.uShape) program.uniforms.uShape.value = shapeRef.current;
      if (program.uniforms.uSpread) program.uniforms.uSpread.value = spreadRef.current;
      if (program.uniforms.uWaveAmp) program.uniforms.uWaveAmp.value = waveAmpRef.current;
      if (program.uniforms.uThickness) program.uniforms.uThickness.value = thicknessRef.current;
      if (program.uniforms.uDepth) program.uniforms.uDepth.value = depthRef.current;
      if (program.uniforms.uGrain) program.uniforms.uGrain.value = grainRef.current;
      const pal = VITALIA_SHADER_PALETTES[resolvePaletteId(paletteRef.current)] ?? VITALIA_SHADER_PALETTES['warm-cool-duo'];
      const palKeys = ['uPal0', 'uPal1', 'uPal2', 'uPal3', 'uPal4'] as const;
      for (let i = 0; i < palKeys.length; i++) {
        const u = program.uniforms[palKeys[i]];
        if (u) u.value = toVec3(pal.colors[i] as [number, number, number]);
      }
      renderer.render({ scene: mesh });
    };
    renderFrameRef.current = renderFrame;

    const shouldAnimate = () =>
      !isDisposed &&
      isInViewport &&
      isDocumentVisible &&
      !prefersReducedMotion;

    const tick = (now: number) => {
      if (!shouldAnimate()) {
        rafId = null;
        return;
      }
      if (lastTimestamp > 0) {
        // Clamp dt to 100ms to avoid jumps after tab switches or throttling
        const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
        simTime += dt * speedRef.current;
      }
      lastTimestamp = now;
      renderFrame();
      rafId = requestAnimationFrame(tick);
    };

    const updateLoopState = () => {
      if (shouldAnimate()) {
        if (rafId === null) {
          lastTimestamp = 0;
          rafId = requestAnimationFrame(tick);
        }
      } else {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        // Ensure a crisp static frame is rendered for reduced-motion or initial pause
        renderFrame();
      }
    };

    syncSize();
    renderFrame();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncSize();
            renderFrame();
          })
        : null;
    resizeObserver?.observe(container);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isInViewport = entry.isIntersecting;
              updateLoopState();
            },
            { threshold: 0.01 }
          )
        : null;
    intersectionObserver?.observe(container);

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      updateLoopState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      updateLoopState();
    };
    motionQuery?.addEventListener('change', handleMotionChange);

    const themeObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            renderFrame();
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    updateLoopState();

    return () => {
      isDisposed = true;
      renderFrameRef.current = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener('change', handleMotionChange);
      canvas?.removeEventListener('webglcontextlost', handleContextLost);

      if (canvas && canvas.parentNode === container) {
        container.removeChild(canvas);
      }

      // Dispose WebGL resources cleanly
      if (program && gl) {
        if (program.program) gl.deleteProgram(program.program);
      }
      if (geometry && gl) {
        Object.values(geometry.attributes).forEach((attr) => {
          if (attr.buffer) gl?.deleteBuffer(attr.buffer);
        });
      }
      if (gl) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }, [preset.fragment, maxDpr]);

  return (
    <div
      ref={containerRef}
      className={`vitalia-shader ${className}`.trim()}
      style={{ background: preset.fallbackGradient, ...style }}
      role={rest.role ?? 'img'}
      aria-label={rest['aria-label'] ?? `${preset.name} ambient shader`}
      {...rest}
    />
  );
}

export default VitaliaShader;

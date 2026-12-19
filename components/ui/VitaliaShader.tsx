'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import type { Mesh, Program, Renderer, Triangle } from 'ogl';
import {
  VITALIA_SHADER_PALETTES,
  VITALIA_SHADER_PRESETS,
  buildPaletteFallbackGradient,
  loadVitaliaShaderSources,
  type VitaliaShaderPaletteId,
  type VitaliaShaderVariant,
} from './vitalia-shaders';
import {
  AdaptiveDprController,
  SHADER_FRAME_INTERVAL_MS,
  SHADER_GROUP_LIMITS,
  detectShaderCapability,
  getShaderBudget,
  type ShaderBudgetSlot,
  type ShaderGroup,
  type ShaderPriority,
} from '@/lib/shader-runtime';
import { useReducedVisualEffects } from '@/lib/visual-effects';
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
  /** Maximum devicePixelRatio cap (clamped again by the device capability tier). */
  maxDpr?: number;
  /** Priority used by the shared WebGL context budget. */
  priority?: ShaderPriority;
  /** Optional per-section group cap (pricing, resource cards, footer, ...). */
  budgetGroup?: ShaderGroup;
  /** Distance outside the viewport at which a surface may request a context. */
  mountMargin?: number;
  /** Whether this surface may acquire a WebGL context (false keeps static fallback). */
  enabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const toVec3 = (rgb: [number, number, number]) =>
  new Float32Array([rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]);

const writeVec3 = (out: Float32Array, rgb: [number, number, number]) => {
  out[0] = rgb[0] / 255;
  out[1] = rgb[1] / 255;
  out[2] = rgb[2] / 255;
};

let oglPromise: Promise<typeof import('ogl')> | null = null;
function loadOgl() {
  if (!oglPromise) oglPromise = import('ogl');
  return oglPromise;
}

const themeListeners = new Set<() => void>();
let sharedThemeObserver: MutationObserver | null = null;
function subscribeThemeChange(listener: () => void): () => void {
  themeListeners.add(listener);
  if (
    !sharedThemeObserver &&
    typeof MutationObserver !== 'undefined' &&
    typeof document !== 'undefined'
  ) {
    sharedThemeObserver = new MutationObserver(() => {
      for (const fn of themeListeners) fn();
    });
    sharedThemeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
  return () => {
    themeListeners.delete(listener);
    if (themeListeners.size === 0 && sharedThemeObserver) {
      sharedThemeObserver.disconnect();
      sharedThemeObserver = null;
    }
  };
}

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
  priority = 'content',
  budgetGroup,
  mountMargin = 240,
  enabled = true,
  className = '',
  style,
  ...rest
}: VitaliaShaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [fallbackPalette, setFallbackPalette] = useState(palette);
  const reducedVisualEffects = useReducedVisualEffects();
  const enabledRef = useRef(enabled);
  const reducedVisualEffectsRef = useRef(reducedVisualEffects);

  // Live refs so prop updates apply smoothly without recreating the context.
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

  const liveRef = useRef(false);
  const visibleRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const failedRef = useRef(false);
  const slotRef = useRef<ShaderBudgetSlot | null>(null);
  const releaseSlotRef = useRef<() => void>(() => {});
  const evaluateRef = useRef<() => void>(() => {});
  const loopControlRef = useRef<(() => void) | null>(null);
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
    enabledRef.current = enabled;
    reducedVisualEffectsRef.current = reducedVisualEffects;
    renderFrameRef.current?.();
    loopControlRef.current?.();
    evaluateRef.current?.();
  }, [
    speed,
    intensity,
    zoom,
    offsetX,
    offsetY,
    colorShift,
    shape,
    spread,
    waveAmp,
    thickness,
    depth,
    grain,
    palette,
    enabled,
    reducedVisualEffects,
  ]);

  // Keep the static fallback in sync with the light/dark palette resolution.
  useEffect(() => {
    const update = () => setFallbackPalette(resolvePaletteId(palette));
    update();
    if (palette !== 'white') return;
    return subscribeThemeChange(update);
  }, [palette]);

  const preset =
    VITALIA_SHADER_PRESETS[variant] ??
    VITALIA_SHADER_PRESETS['organic-bloom'];

  /**
   * Lifecycle owner: decides whether this surface may own a live context.
   * It reacts to viewport proximity, document visibility, reduced motion and
   * budget preemption, and releases the slot as soon as the surface is idle.
   */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const capability = detectShaderCapability();
    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    reducedMotionRef.current = motionQuery?.matches ?? false;

    let visible = false;
    let documentVisible = !document.hidden;
    let disposed = false;

    const release = () => {
      if (slotRef.current) {
        getShaderBudget().release(slotRef.current);
        slotRef.current = null;
      }
    };
    releaseSlotRef.current = release;

    const evaluate = () => {
      if (disposed) return;

      // Paused surfaces still get a single static frame when the budget has
      // room (lowest priority), preserving their exact look without looping.
      const canUseGpu =
        enabledRef.current &&
        !reducedVisualEffectsRef.current &&
        capability.supported &&
        !reducedMotionRef.current &&
        !failedRef.current;
      const shouldRequest = canUseGpu && visible && documentVisible;

      if (shouldRequest) {
        if (!slotRef.current) {
          slotRef.current = getShaderBudget().acquire(
            priority,
            () => {
              // A higher-priority surface needs the slot: stop rendering and
              // keep the static fallback visible.
              slotRef.current = null;
              liveRef.current = false;
              setLive(false);
            },
            budgetGroup,
            budgetGroup ? SHADER_GROUP_LIMITS[budgetGroup] : undefined,
          );
        }
        const nextLive = Boolean(slotRef.current);
        if (nextLive !== liveRef.current) {
          liveRef.current = nextLive;
          setLive(nextLive);
        }
      } else {
        release();
        if (liveRef.current) {
          liveRef.current = false;
          setLive(false);
        }
      }

      loopControlRef.current?.();
    };

    evaluateRef.current = evaluate;
    const unsubscribeWaiter = getShaderBudget().subscribeWaiter(() => {
      if (!disposed) evaluate();
    });

    // IntersectionObserver callbacks are async; prime the state synchronously
    // so above-the-fold hero shaders do not flash their fallback first.
    const rect = container.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 0;
    visible =
      rect.bottom > -mountMargin && rect.top < viewportHeight + mountMargin;
    visibleRef.current = visible;
    evaluate();

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              visible = entry.isIntersecting;
              visibleRef.current = visible;
              evaluate();
            },
            { threshold: 0, rootMargin: `${mountMargin}px 0px` },
          )
        : null;
    intersectionObserver?.observe(container);

    const handleVisibilityChange = () => {
      documentVisible = !document.hidden;
      evaluate();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      evaluate();
    };
    motionQuery?.addEventListener('change', handleMotionChange);

    return () => {
      disposed = true;
      unsubscribeWaiter();
      evaluateRef.current = () => {};
      releaseSlotRef.current = () => {};
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionQuery?.removeEventListener('change', handleMotionChange);
      release();
      liveRef.current = false;
    };
  }, [priority, budgetGroup, mountMargin]);

  /**
   * GPU owner: only mounted while the lifecycle effect holds a budget slot.
   * Every exit path (unmount, preemption, context loss, creation failure)
   * disposes the program, buffers, observers, RAF and context.
   */
  useEffect(() => {
    if (!live) return;

    const container = containerRef.current;
    if (!container) return;

    const capability = detectShaderCapability();
    const maxAllowedDpr = Math.max(1, Math.min(maxDpr, capability.maxDpr));
    const initialDpr = Math.min(window.devicePixelRatio || 1, maxAllowedDpr);
    const dprController = new AdaptiveDprController({
      min: 1,
      max: maxAllowedDpr,
      initial: initialDpr,
    });

    let renderer: Renderer | null = null;
    let gl: Renderer['gl'] | null = null;
    let program: Program | null = null;
    let geometry: Triangle | null = null;
    let mesh: Mesh | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let unsubscribeTheme: (() => void) | null = null;
    let rafId: number | null = null;
    let disposed = false;
    let currentDpr = initialDpr;
    let lastTimestamp = 0;
    let lastDrawTime = 0;
    let simTime = INITIAL_PHASE_SECONDS;
    let lastWidth = 0;
    let lastHeight = 0;

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      loopControlRef.current = null;
      renderFrameRef.current = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver?.disconnect();
      unsubscribeTheme?.();
      unsubscribeTheme = null;
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        if (canvas.parentNode === container) container.removeChild(canvas);
      }
      if (program && gl) {
        gl.deleteProgram(program.program);
      }
      if (geometry && gl) {
        Object.values(geometry.attributes).forEach((attribute) => {
          if (attribute.buffer) gl?.deleteBuffer(attribute.buffer);
        });
      }
      renderer = null;
      gl = null;
      program = null;
      geometry = null;
      mesh = null;
      canvas = null;
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      failedRef.current = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      releaseSlotRef.current();
      setLive(false);
      // Transient context loss can happen when the browser reclaims contexts.
      // Allow a retry after cooldown so the shader comes back.
      window.setTimeout(() => {
        failedRef.current = false;
        evaluateRef.current();
      }, 1500);
    };

    void (async () => {
      let oglModule: typeof import('ogl');
      let sources: Awaited<ReturnType<typeof loadVitaliaShaderSources>>;
      try {
        [oglModule, sources] = await Promise.all([
          loadOgl(),
          loadVitaliaShaderSources(variant),
        ]);
      } catch {
        if (!disposed) {
          failedRef.current = true;
          releaseSlotRef.current();
          evaluateRef.current?.();
        }
        return;
      }

      if (disposed) return;

      const { Mesh, Program, Renderer, Triangle } = oglModule;

      try {
        renderer = new Renderer({
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference:
            capability.tier === 'low' ? 'low-power' : 'high-performance',
          dpr: currentDpr,
        });
        gl = renderer.gl;
        canvas = gl.canvas as HTMLCanvasElement;
      } catch {
        failedRef.current = true;
        releaseSlotRef.current();
        evaluateRef.current?.();
        return;
      }

      if (!gl || !canvas) {
        dispose();
        releaseSlotRef.current();
        evaluateRef.current?.();
        return;
      }

      canvas.addEventListener('webglcontextlost', handleContextLost, false);

      const pal =
        VITALIA_SHADER_PALETTES[resolvePaletteId(paletteRef.current)] ??
        VITALIA_SHADER_PALETTES['warm-cool-duo'];
      const palVectors = pal.colors.map((c) => toVec3(c));

      try {
        geometry = new Triangle(gl);
        program = new Program(gl, {
          vertex: sources.vertex,
          fragment: sources.fragment,
          uniforms: {
            uTime: { value: simTime },
            uResolution: { value: new Float32Array([1, 1]) },
            uIntensity: { value: intensityRef.current },
            uZoom: { value: zoomRef.current },
            uOffset: {
              value: new Float32Array([offsetXRef.current, offsetYRef.current]),
            },
            uColorShift: { value: colorShiftRef.current },
            uShape: { value: shapeRef.current },
            uSpread: { value: spreadRef.current },
            uWaveAmp: { value: waveAmpRef.current },
            uThickness: { value: thicknessRef.current },
            uDepth: { value: depthRef.current },
            uGrain: { value: grainRef.current },
            uPal0: { value: palVectors[0] },
            uPal1: { value: palVectors[1] },
            uPal2: { value: palVectors[2] },
            uPal3: { value: palVectors[3] },
            uPal4: { value: palVectors[4] },
          },
          depthTest: false,
          depthWrite: false,
        });
        mesh = new Mesh(gl, { geometry, program });
      } catch {
        failedRef.current = true;
        dispose();
        releaseSlotRef.current();
        evaluateRef.current?.();
        return;
      }

      container.appendChild(canvas);

      const syncSize = () => {
        if (!renderer || !program || disposed) return false;
        const rect = container.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        if (width === lastWidth && height === lastHeight) return false;
        lastWidth = width;
        lastHeight = height;
        renderer.dpr = currentDpr;
        renderer.setSize(width, height);
        const res = program.uniforms.uResolution.value as Float32Array;
        res[0] = gl!.drawingBufferWidth;
        res[1] = gl!.drawingBufferHeight;
        return true;
      };

      const applyDpr = (nextDpr: number) => {
        if (!renderer || !program || disposed) return;
        currentDpr = nextDpr;
        renderer.dpr = nextDpr;
        renderer.setSize(Math.max(1, lastWidth), Math.max(1, lastHeight));
        const res = program.uniforms.uResolution.value as Float32Array;
        res[0] = gl!.drawingBufferWidth;
        res[1] = gl!.drawingBufferHeight;
      };

      const renderFrame = () => {
        if (!renderer || !mesh || !program || disposed) return;
        program.uniforms.uTime.value = simTime;
        program.uniforms.uIntensity.value = intensityRef.current;
        program.uniforms.uZoom.value = zoomRef.current;
        const offset = program.uniforms.uOffset.value as Float32Array;
        offset[0] = offsetXRef.current;
        offset[1] = offsetYRef.current;
        program.uniforms.uColorShift.value = colorShiftRef.current;
        if (program.uniforms.uShape) {
          program.uniforms.uShape.value = shapeRef.current;
        }
        if (program.uniforms.uSpread) {
          program.uniforms.uSpread.value = spreadRef.current;
        }
        if (program.uniforms.uWaveAmp) {
          program.uniforms.uWaveAmp.value = waveAmpRef.current;
        }
        if (program.uniforms.uThickness) {
          program.uniforms.uThickness.value = thicknessRef.current;
        }
        if (program.uniforms.uDepth) {
          program.uniforms.uDepth.value = depthRef.current;
        }
        if (program.uniforms.uGrain) {
          program.uniforms.uGrain.value = grainRef.current;
        }
        const activePal =
          VITALIA_SHADER_PALETTES[resolvePaletteId(paletteRef.current)] ??
          VITALIA_SHADER_PALETTES['warm-cool-duo'];
        for (let i = 0; i < palVectors.length; i++) {
          writeVec3(palVectors[i], activePal.colors[i] as [number, number, number]);
        }
        renderer.render({ scene: mesh });
      };
      renderFrameRef.current = renderFrame;

      const shouldAnimate = () =>
        !disposed &&
        visibleRef.current &&
        !document.hidden &&
        !reducedMotionRef.current &&
        speedRef.current !== 0;

      const tick = (now: number) => {
        if (!shouldAnimate()) {
          rafId = null;
          return;
        }
        // Cap 120Hz/144Hz displays at 60fps; the shaders are slow ambient motion.
        if (lastDrawTime > 0 && now - lastDrawTime < SHADER_FRAME_INTERVAL_MS) {
          rafId = requestAnimationFrame(tick);
          return;
        }
        const frameMs = lastTimestamp > 0 ? now - lastTimestamp : 16.67;
        const dt = Math.min(frameMs / 1000, 0.1);
        simTime += dt * speedRef.current;
        lastTimestamp = now;
        lastDrawTime = now;

        const nextDpr = dprController.sample(frameMs);
        if (nextDpr !== null) applyDpr(nextDpr);

        renderFrame();
        rafId = requestAnimationFrame(tick);
      };

      const updateLoopState = () => {
        if (shouldAnimate()) {
          if (rafId === null) {
            lastTimestamp = 0;
            lastDrawTime = 0;
            rafId = requestAnimationFrame(tick);
          }
        } else {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          // Static frame for reduced motion or paused content surfaces.
          renderFrame();
        }
      };
      loopControlRef.current = updateLoopState;

      syncSize();
      renderFrame();

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          syncSize();
          renderFrame();
        });
        resizeObserver.observe(container);
      }

      unsubscribeTheme = subscribeThemeChange(() => {
        renderFrame();
      });

      updateLoopState();
    })();

    return dispose;
  }, [live, variant, maxDpr]);

  const fallbackGradient = buildPaletteFallbackGradient(
    fallbackPalette,
    variant,
  );
  const transparentBackground =
    style?.background === 'transparent' ||
    style?.backgroundColor === 'transparent';

  return (
    <div
      ref={containerRef}
      className={`vitalia-shader ${live ? 'vitalia-shader--live' : 'vitalia-shader--fallback'} ${className}`.trim()}
      style={{ background: preset.fallbackGradient, ...style }}
      role={rest.role ?? 'img'}
      aria-label={rest['aria-label'] ?? `${preset.name} ambient shader`}
      {...rest}
      data-shader-state={live ? 'live' : 'fallback'}
    >
      {!transparentBackground && (
        <div
          className="vitalia-shader__fallback"
          style={{ background: fallbackGradient }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default VitaliaShader;

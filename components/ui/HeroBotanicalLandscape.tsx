'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BotanicalPlantId,
  computeAuthLayout,
  computeHeroLayout,
  createPlantSim,
  drawPlantOnCanvas,
  HERO_BAKED_LAND_ASSETS,
  HeroLayoutRects,
  loadAtlasTexture,
  loadCanvasTexture,
  PlantSim,
  PointerFieldState,
  stepPlantSim,
} from '@/lib/botanical/canvasRenderer';
import { HERO_BAKED_ATLASES } from '@/lib/botanical/spriteAtlas';
import { clamp, SpringState, stepSpring } from '@/lib/botanical/springPhysics';
import { useSkyPeriod } from '@/lib/hooks/use-sky-period';
import HeroClouds from '@/components/ui/HeroClouds';

export type HeroBotanicalVariant = 'hero' | 'auth';

export interface HeroBotanicalLandscapeProps {
  /** Composition tuned for the landing Hero or the auth visual panel. */
  variant?: HeroBotanicalVariant;
  /** Whether plants lean away ('repel') or toward ('attract') the cursor. */
  cursorMode?: 'repel' | 'attract';
  /** Overall ambient wind intensity (default 1). */
  windStrength?: number;
  className?: string;
}

const MAX_DPR = 1.5;

interface PlantConfig {
  id: BotanicalPlantId;
  meadowX: number;
  phaseSeed: number;
  maxWindDeg: number;
  maxPointerDeg: number;
}

const HERO_PLANT_CONFIGS: PlantConfig[] = [
  { id: 'tulip-small', meadowX: 0.37, phaseSeed: 0.95, maxWindDeg: 3.5, maxPointerDeg: 6.2 },
  { id: 'bell-flower-left', meadowX: 0.14, phaseSeed: 0.15, maxWindDeg: 2.9, maxPointerDeg: 5.0 },
  { id: 'daisy-center', meadowX: 0.52, phaseSeed: 1.85, maxWindDeg: 3.4, maxPointerDeg: 6.0 },
  { id: 'tulip-large', meadowX: 0.73, phaseSeed: 2.55, maxWindDeg: 3.1, maxPointerDeg: 5.5 },
  { id: 'bell-flower-right', meadowX: 0.915, phaseSeed: 3.25, maxWindDeg: 2.8, maxPointerDeg: 4.8 },
];

/**
 * Auth scene: one bell flower and one water lily (Asset 9) reusing the Hero
 * rigs, wind physics, pointer interaction and baked sprite atlases.
 */
const AUTH_PLANT_CONFIGS: PlantConfig[] = [
  { id: 'bell-flower-left', meadowX: 0.24, phaseSeed: 0.15, maxWindDeg: 2.9, maxPointerDeg: 5.0 },
  { id: 'daisy-center', meadowX: 0.74, phaseSeed: 1.85, maxWindDeg: 3.4, maxPointerDeg: 6.0 },
];

/** Plants drawn behind the right hill in the Hero composition. */
const BEHIND_LAND_IDS = new Set<BotanicalPlantId>(['tulip-small']);

export default function HeroBotanicalLandscape({
  variant = 'hero',
  cursorMode = 'repel',
  windStrength = 1,
  className = '',
}: HeroBotanicalLandscapeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  // The landing Hero follows the visitor's local time; the auth panel keeps
  // the original warm sky.
  const skyPeriod = useSkyPeriod(variant === 'hero');

  const pointerRef = useRef<PointerFieldState>({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    mode: cursorMode,
    strength: 1,
  });

  useEffect(() => {
    pointerRef.current.mode = cursorMode;
  }, [cursorMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let texturesReady = false;

    let landLeftTex: CanvasImageSource | null = null;
    let landRightTex: CanvasImageSource | null = null;
    const plantTextures = new Map<BotanicalPlantId, CanvasImageSource>();

    const plantConfigs = variant === 'auth' ? AUTH_PLANT_CONFIGS : HERO_PLANT_CONFIGS;
    const computeLayout = variant === 'auth' ? computeAuthLayout : computeHeroLayout;

    const sims: PlantSim[] = plantConfigs.map((cfg) =>
      createPlantSim(
        cfg.id,
        {
          meadowX: cfg.meadowX,
          phaseSeed: cfg.phaseSeed,
          windStrength,
          maxWindDeg: cfg.maxWindDeg,
          maxPointerDeg: cfg.maxPointerDeg,
        }
      )
    );
    const behindLandSims = sims.filter((sim) => BEHIND_LAND_IDS.has(sim.id));
    const foregroundSims = sims.filter((sim) => !BEHIND_LAND_IDS.has(sim.id));

    const landSprings: {
      lx: SpringState;
      ly: SpringState;
      rx: SpringState;
      ry: SpringState;
    } = {
      lx: { value: 0, velocity: 0 },
      ly: { value: 0, velocity: 0 },
      rx: { value: 0, velocity: 0 },
      ry: { value: 0, velocity: 0 },
    };

    const viewportOffset = { x: 0, y: 0 };
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let layout: HeroLayoutRects = computeLayout(1440, 900);

    const pendingLoads = new Set<BotanicalPlantId>();
    const failedLoads = new Set<BotanicalPlantId>();
    const ensureVisiblePlantTextures = () => {
      if (!texturesReady) return;
      for (const cfg of plantConfigs) {
        if (
          layout.plants[cfg.id].hidden ||
          plantTextures.has(cfg.id) ||
          pendingLoads.has(cfg.id) ||
          failedLoads.has(cfg.id)
        ) {
          continue;
        }
        pendingLoads.add(cfg.id);
        loadAtlasTexture(HERO_BAKED_ATLASES[cfg.id])
          .then((tex) => {
            pendingLoads.delete(cfg.id);
            if (cancelled) return;
            plantTextures.set(cfg.id, tex);
          })
          .catch((err) => {
            pendingLoads.delete(cfg.id);
            failedLoads.add(cfg.id);
            if (!cancelled) console.error('[HeroBotanicalLandscape]', err);
          });
      }
    };

    const syncSizeAndLayout = () => {
      const cr = container.getBoundingClientRect();
      viewportOffset.x = cr.left;
      viewportOffset.y = cr.top;

      const nextW = Math.max(1, Math.round(cr.width));
      const nextH = Math.max(1, Math.round(cr.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      if (nextW !== cssW || nextH !== cssH || nextDpr !== dpr) {
        cssW = nextW;
        cssH = nextH;
        dpr = nextDpr;
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        layout = computeLayout(cssW, cssH);
        ensureVisiblePlantTextures();
      }
    };
    syncSizeAndLayout();

    const syncViewportOffsetOnly = () => {
      if (!isVisible) return;
      const cr = container.getBoundingClientRect();
      viewportOffset.x = cr.left;
      viewportOffset.y = cr.top;
    };

    let lastPtrTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.clientY > viewportOffset.y + cssH + 120) {
        pointerRef.current.active = false;
        return;
      }

      const now = performance.now();
      const ptr = pointerRef.current;
      const dtPtr = Math.max(0.008, (now - lastPtrTime) / 1000);
      if (lastPtrTime > 0 && ptr.active) {
        const rawVx = (e.clientX - ptr.x) / dtPtr;
        const rawVy = (e.clientY - ptr.y) / dtPtr;
        ptr.vx = ptr.vx * 0.4 + rawVx * 0.6;
        ptr.vy = ptr.vy * 0.4 + rawVy * 0.6;
      }
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = true;
      ptr.strength = e.pointerType === 'touch' ? 0.68 : 1;
      lastPtrTime = now;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if (e.clientY > viewportOffset.y + cssH) return;
      const ptr = pointerRef.current;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.vx = 0;
      ptr.vy = 0;
      ptr.active = true;
      ptr.strength = 0.72;
      lastPtrTime = performance.now();
    };

    const onPointerReset = () => {
      pointerRef.current.active = false;
      pointerRef.current.vx = 0;
      pointerRef.current.vy = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerReset, { passive: true });
    window.addEventListener('pointercancel', onPointerReset, { passive: true });
    document.addEventListener('mouseleave', onPointerReset, { passive: true });

    const drawScene = () => {
      if (!texturesReady || cssW <= 0 || cssH <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Z1: Left teal hill (pre-baked depth blur + grain + color grade)
      if (landLeftTex) {
        const l = layout.landLeft;
        ctx.drawImage(
          landLeftTex,
          l.x + landSprings.lx.value,
          l.y + landSprings.ly.value,
          l.width,
          l.height
        );
      }

      // Z2: Plants tucked behind the terracotta hill (Hero tulip only)
      for (const sim of behindLandSims) {
        const plantRect = layout.plants[sim.id];
        if (plantRect.hidden) continue;
        const tex = plantTextures.get(sim.id);
        if (tex) {
          drawPlantOnCanvas(ctx, sim, tex, plantRect);
        }
      }

      // Z3: Right terracotta hill
      if (landRightTex) {
        const r = layout.landRight;
        ctx.drawImage(
          landRightTex,
          r.x + landSprings.rx.value,
          r.y + landSprings.ry.value,
          r.width,
          r.height
        );
      }

      // Z4: Foreground plants (Hero meadow, or bell + lily in the auth panel)
      for (const sim of foregroundSims) {
        const plantRect = layout.plants[sim.id];
        if (plantRect.hidden) continue;
        const tex = plantTextures.get(sim.id);
        if (tex) {
          drawPlantOnCanvas(ctx, sim, tex, plantRect);
        }
      }
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastFrameTime = performance.now();
    let lastDrawTime = 0;
    let simTime = 0;

    const tick = (now: number) => {
      if (cancelled || !isVisible || document.hidden || !texturesReady) {
        rafId = 0;
        return;
      }

      // Cap canvas redraws at ~60fps on 120Hz/144Hz displays while keeping dt accurate
      if (now - lastDrawTime < 15.5) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawTime = now;

      const dt = Math.min(0.045, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      simTime += dt;

      const ptr = pointerRef.current;
      ptr.vx *= 0.88;
      ptr.vy *= 0.88;

      let normPtrX = 0;
      let normPtrY = 0;
      if (ptr.active) {
        normPtrX = clamp(((ptr.x - viewportOffset.x) / cssW - 0.5) * 2, -1, 1);
        normPtrY = clamp(((ptr.y - viewportOffset.y) / cssH - 0.5) * 2, -1, 1);
      }

      const breezeDriftX = Math.sin(simTime * 0.28) * 1.4 * windStrength;
      stepSpring(landSprings.lx, normPtrX * -7 + breezeDriftX * 0.6, 26, 7, dt);
      stepSpring(landSprings.ly, normPtrY * -3.5, 26, 7, dt);
      stepSpring(landSprings.rx, normPtrX * -12 + breezeDriftX, 24, 6.8, dt);
      stepSpring(landSprings.ry, normPtrY * -5.5, 24, 6.8, dt);

      for (let i = 0; i < sims.length; i++) {
        const sim = sims[i];
        const plantRect = layout.plants[sim.id];
        if (plantRect.hidden) continue;
        stepPlantSim(sim, plantRect, viewportOffset, ptr, simTime, dt);
      }

      drawScene();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!reducedMotion && !rafId && isVisible && !document.hidden && texturesReady && !cancelled) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const resizeObs = new ResizeObserver(() => {
      syncSizeAndLayout();
      if (reducedMotion) drawScene();
    });
    resizeObs.observe(container);
    window.addEventListener('scroll', syncViewportOffsetOnly, { passive: true });

    const onVisChange = () => {
      if (!document.hidden) startLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    const intersectionObs = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) startLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObs.observe(container);

    // Load only visible pre-baked WebP textures (skip hidden mobile plants until needed)
    const initialPlantConfigs = plantConfigs.filter((cfg) => !layout.plants[cfg.id].hidden);

    // Load every texture independently: one corrupt/stale atlas must hide only
    // that plant, never blank the entire hero.
    const landLeftLoad = loadCanvasTexture(HERO_BAKED_LAND_ASSETS.left.src).then(
      (tex) => {
        landLeftTex = tex;
      }
    );
    const landRightLoad = loadCanvasTexture(HERO_BAKED_LAND_ASSETS.right.src).then(
      (tex) => {
        landRightTex = tex;
      }
    );

    Promise.allSettled([
      landLeftLoad,
      landRightLoad,
      ...initialPlantConfigs.map((cfg) =>
        loadAtlasTexture(HERO_BAKED_ATLASES[cfg.id])
          .then((tex) => {
            plantTextures.set(cfg.id, tex);
          })
          .catch((error) => {
            failedLoads.add(cfg.id);
            throw error;
          })
      ),
    ]).then((results) => {
      for (const result of results) {
        if (result.status === 'rejected' && !cancelled) {
          console.error('[HeroBotanicalLandscape]', result.reason);
        }
      }
      if (cancelled) return;
      texturesReady = true;
      syncSizeAndLayout();
      drawScene();
      setReady(true);
      startLoop();
    });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      intersectionObs.disconnect();
      resizeObs.disconnect();
      window.removeEventListener('scroll', syncViewportOffsetOnly);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerReset);
      window.removeEventListener('pointercancel', onPointerReset);
      document.removeEventListener('mouseleave', onPointerReset);
    };
  }, [variant, windStrength]);

  return (
    <div
      ref={containerRef}
      className={`hero-botanical ${className}`.trim()}
      data-sky-period={skyPeriod}
      aria-hidden="true"
    >
      {/* Soft, painterly drifting-cloud WebGL sky backdrop */}
      <HeroClouds
        anchor="top"
        wind={0.25}
        billow={0.45}
        resolution={0.18}
        interactive={false}
        skyPeriod={skyPeriod}
      />

      {/* Single DPR-capped (<= 1.5) 2D Canvas rendering hills & skeletal-rigged plants */}
      <canvas
        ref={canvasRef}
        className={`hero-botanical-canvas${ready ? ' is-ready' : ''}`}
      />
    </div>
  );
}

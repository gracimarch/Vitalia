'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BotanicalPlantId,
  createPlantSim,
  drawPlantOnCanvas,
  loadCanvasTexture,
  PLANT_VIEWBOXES,
  PointerFieldState,
  Rect2D,
  stepPlantSim,
} from '@/lib/botanical/canvasRenderer';
import { PLANT_ATLASES } from '@/lib/botanical/spriteAtlas';

export interface BotanicalPlantProps {
  plant: BotanicalPlantId;
  className?: string;
  style?: React.CSSProperties;
  /** Normalized horizontal coordinate across a meadow (0..1) for traveling wind wave phase. */
  meadowX?: number;
  /** Phase offset seed in radians for asynchronous motion. */
  phaseSeed?: number;
  /** Wind amplitude multiplier (default 1). */
  windStrength?: number;
  /** Max cumulative stem bend under wind (deg). */
  maxWindDeg?: number;
  /** Max stem bend from cursor proximity (deg). */
  maxPointerDeg?: number;
  /** Interaction radius in CSS pixels (0 = auto from element height). */
  interactionRadius?: number;
  /** Lean away ('repel') or toward ('attract') pointer. */
  cursorMode?: 'repel' | 'attract';
  /** Disable pointer interaction (keeps ambient breeze only). */
  interactive?: boolean;
}

const MAX_DPR = 1.5;
const BLEED_RATIO = 0.08;

/**
 * Reusable standalone animated botanical plant rendered on a DPR-capped 2D canvas
 * backed by pre-extracted transparent WebP sprite atlases.
 */
export default function BotanicalPlant({
  plant,
  className = '',
  style,
  meadowX = 0.5,
  phaseSeed = 0,
  windStrength = 1,
  maxWindDeg = 3.2,
  maxPointerDeg = 5.4,
  interactionRadius = 0,
  cursorMode = 'repel',
  interactive = true,
}: BotanicalPlantProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  const vb = PLANT_VIEWBOXES[plant];

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let texture: CanvasImageSource | null = null;

    const sim = createPlantSim(plant, {
      meadowX,
      phaseSeed,
      windStrength,
      maxWindDeg,
      maxPointerDeg,
      interactionRadius,
    });

    const hostOffset = { x: 0, y: 0 };
    const drawRect: Rect2D = { x: 0, y: 0, width: 0, height: 0 };
    let canvasCssW = 0;
    let canvasCssH = 0;
    let currentDpr = 1;

    const syncMetrics = () => {
      const r = host.getBoundingClientRect();
      const padX = r.width * BLEED_RATIO;
      const padY = r.height * BLEED_RATIO;
      hostOffset.x = r.left - padX;
      hostOffset.y = r.top - padY;
      drawRect.x = padX;
      drawRect.y = padY;
      drawRect.width = r.width;
      drawRect.height = r.height;

      const targetCssW = Math.max(1, Math.round(r.width + padX * 2));
      const targetCssH = Math.max(1, Math.round(r.height + padY * 2));
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      if (targetCssW !== canvasCssW || targetCssH !== canvasCssH || dpr !== currentDpr) {
        canvasCssW = targetCssW;
        canvasCssH = targetCssH;
        currentDpr = dpr;
        canvas.width = Math.round(targetCssW * dpr);
        canvas.height = Math.round(targetCssH * dpr);
      }
    };
    syncMetrics();

    const pointer: PointerFieldState = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      mode: cursorMode,
      strength: 1,
    };

    let lastPtrTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const now = performance.now();
      const dtPtr = Math.max(0.008, (now - lastPtrTime) / 1000);
      if (lastPtrTime > 0 && pointer.active) {
        pointer.vx = (e.clientX - pointer.x) / dtPtr;
        pointer.vy = (e.clientY - pointer.y) / dtPtr;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.strength = e.pointerType === 'touch' ? 0.65 : 1;
      lastPtrTime = now;
    };

    const onPointerReset = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerReset, { passive: true });
      window.addEventListener('pointercancel', onPointerReset, { passive: true });
      document.addEventListener('mouseleave', onPointerReset, { passive: true });
    }

    const renderFrame = () => {
      if (!texture || canvasCssW <= 0 || canvasCssH <= 0) return;
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.clearRect(0, 0, canvasCssW, canvasCssH);
      drawPlantOnCanvas(ctx, sim, texture, drawRect);
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastFrameTime = performance.now();
    let simTime = phaseSeed;

    const tick = (now: number) => {
      if (cancelled || !isVisible || document.hidden || !texture) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.045, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      simTime += dt;

      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      stepPlantSim(sim, drawRect, hostOffset, pointer, simTime, dt);
      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!reducedMotion && !rafId && isVisible && !document.hidden && texture && !cancelled) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const resizeObs = new ResizeObserver(() => {
      syncMetrics();
      if (reducedMotion) renderFrame();
    });
    resizeObs.observe(host);

    const onScroll = () => {
      const r = host.getBoundingClientRect();
      hostOffset.x = r.left - r.width * BLEED_RATIO;
      hostOffset.y = r.top - r.height * BLEED_RATIO;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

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
    intersectionObs.observe(host);

    loadCanvasTexture(PLANT_ATLASES[plant].src)
      .then((tex) => {
        if (cancelled) return;
        texture = tex;
        syncMetrics();
        renderFrame();
        setReady(true);
        startLoop();
      })
      .catch((err) => {
        if (!cancelled) console.error('[BotanicalPlant]', err);
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      intersectionObs.disconnect();
      resizeObs.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisChange);
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerReset);
        window.removeEventListener('pointercancel', onPointerReset);
        document.removeEventListener('mouseleave', onPointerReset);
      }
    };
  }, [plant, meadowX, phaseSeed, windStrength, maxWindDeg, maxPointerDeg, interactionRadius, cursorMode, interactive]);

  return (
    <div
      ref={hostRef}
      className={`botanical-plant ${ready ? 'is-ready' : ''} ${className}`.trim()}
      style={{
        position: 'relative',
        aspectRatio: `${vb.width} / ${vb.height}`,
        opacity: ready ? 1 : 0,
        transition: 'opacity 0.35s ease-out',
        pointerEvents: 'none',
        ...style,
      }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: `-${BLEED_RATIO * 100}%`,
          width: `${(1 + BLEED_RATIO * 2) * 100}%`,
          height: `${(1 + BLEED_RATIO * 2) * 100}%`,
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

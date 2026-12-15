'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { useIconHover } from '@animateicons/react';
import './Pill.css';
import './ToggleSelection.css';

/**
 * Icon renderer for a {@link ToggleSelection} item.
 * Pass a ReactNode directly, or a function that receives the `useIconHover` ref
 * so the icon animates when the entire toggle item is hovered.
 */
export type ToggleSelectionIcon =
  | ReactNode
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | ((ref: any) => ReactNode);

export interface ToggleSelectionItem<T extends string = string> {
  /** Unique identifier for the item. */
  id: T;
  /** Visible label text. */
  label: string;
  /** Optional icon or render function receiving the animated-icon hover ref. */
  icon?: ToggleSelectionIcon;
  /** Whether this item is currently selected/active. */
  active?: boolean;
  /** When provided, renders a Next.js `Link` instead of a `<button>`. */
  href?: string;
  /** Optional DOM `id` attribute (e.g. `"tab-btn-hoy"` for `aria-labelledby`). */
  domId?: string;
  /** Optional extra CSS class(es) for this specific item. */
  className?: string;
  /** Optional click handler. */
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

export interface RubberSegmentOptions {
  /** Enable the rubber-stretching sliding thumb (default: `true`). */
  enabled?: boolean;
  /** Pixels the trailing edge overshoots past the target slot before relaxing (default: `3`). */
  squash?: number;
  /** Velocity multiplier for drag-flick slot projection (default: `75`, `0` = nearest slot). */
  glide?: number;
  /** Animation speed multiplier (default: `1`). */
  speed?: number;
  /** Allow grabbing and dragging/flicking the active thumb across slots (default: `true`). */
  draggable?: boolean;
  /** Optional extra CSS class for the sliding thumb element. */
  thumbClassName?: string;
}

export interface ToggleSelectionProps<T extends string = string> {
  /** Ordered list of toggleable items. */
  items: ToggleSelectionItem<T>[];
  /** Accessible label for the `<nav>` container. */
  ariaLabel: string;
  /** Optional ARIA role for the `<nav>` container (e.g. `"tablist"`). */
  role?: 'tablist' | 'navigation';
  /** CSS class applied to the `<nav>` container. */
  className?: string;
  /** Base CSS class applied to every item (e.g. `"header-nav-link"` or `"me-tab"`). */
  itemClassName?: string;
  /** CSS class appended when `item.active` is `true` (default: `"active"`). */
  activeClassName?: string;
  /** RubberSegment micro-interaction options. */
  rubber?: RubberSegmentOptions;
}

interface SlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function ToggleSelectionRow<T extends string>({
  item,
  isTablist,
  itemClassName,
  activeClassName,
  rubberEnabled,
  itemRef,
}: {
  item: ToggleSelectionItem<T>;
  isTablist: boolean;
  itemClassName: string;
  activeClassName: string;
  rubberEnabled: boolean;
  itemRef: (el: HTMLAnchorElement | HTMLButtonElement | null) => void;
}) {
  const hover = useIconHover();
  const iconNode =
    typeof item.icon === 'function' ? item.icon(hover.ref) : item.icon;

  const classes = [
    itemClassName,
    rubberEnabled ? 'ts-rubber-item' : '',
    item.className,
    item.active ? activeClassName : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (item.href) {
    return (
      <Link
        ref={itemRef as (el: HTMLAnchorElement | null) => void}
        id={item.domId}
        href={item.href}
        className={classes}
        onClick={item.onClick}
        aria-current={item.active ? 'page' : undefined}
        {...hover.triggerProps}
      >
        {iconNode}
        {item.label}
      </Link>
    );
  }

  return (
    <button
      ref={itemRef as (el: HTMLButtonElement | null) => void}
      type="button"
      id={item.domId}
      role={isTablist ? 'tab' : undefined}
      aria-selected={isTablist ? Boolean(item.active) : undefined}
      aria-pressed={!isTablist ? Boolean(item.active) : undefined}
      className={classes}
      onClick={item.onClick}
      {...hover.triggerProps}
    >
      {iconNode}
      {item.label}
    </button>
  );
}

/**
 * Reusable segmented toggle / navigation bar supporting both route links
 * (e.g. navbar `"Inicio"`, `"Blog"`, `"Mi espacio"`) and interactive tab buttons
 * (e.g. `"Hoy"`, `"Mi plan"`, `"Progreso"`), with built-in animated icon hover
 * bridging and React Bits `RubberSegment` physics.
 */
export function ToggleSelection<T extends string = string>({
  items,
  ariaLabel,
  role,
  className,
  itemClassName = '',
  activeClassName = 'active',
  rubber,
}: ToggleSelectionProps<T>) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const rubberEnabled = rubber?.enabled ?? true;
  const squash = rubber?.squash ?? 3;
  const glide = rubber?.glide ?? 75;
  const speed = rubber?.speed ?? 1;
  const draggable = rubber?.draggable ?? true;

  const isTablist = role === 'tablist';
  const activeIndex = items.findIndex((item) => item.active);

  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | HTMLButtonElement | null)[]>([]);
  const prevIndexRef = useRef<number>(activeIndex);
  const hasMeasuredRef = useRef(false);

  const [thumbReady, setThumbReady] = useState(false);

  const thumbX = useMotionValue(0);
  const thumbY = useMotionValue(0);
  const thumbWidth = useMotionValue(0);
  const thumbHeight = useMotionValue(0);

  const measureSlot = useCallback((index: number): SlotRect | null => {
    const nav = navRef.current;
    const el = itemRefs.current[index];
    if (!nav || !el) return null;
    return {
      x: el.offsetLeft,
      y: el.offsetTop,
      width: el.offsetWidth,
      height: el.offsetHeight,
    };
  }, []);

  const snapThumb = useCallback(
    (rect: SlotRect) => {
      thumbX.set(rect.x);
      thumbY.set(rect.y);
      thumbWidth.set(rect.width);
      thumbHeight.set(rect.height);
    },
    [thumbHeight, thumbWidth, thumbX, thumbY],
  );

  // Animate thumb with rubber stretch & squash when activeIndex changes
  useLayoutEffect(() => {
    if (!rubberEnabled || activeIndex < 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset thumb visibility when selection is inactive
      setThumbReady(false);
      hasMeasuredRef.current = false;
      prevIndexRef.current = activeIndex;
      return;
    }

    const target = measureSlot(activeIndex);
    if (!target || target.width === 0) return;

    if (!hasMeasuredRef.current || prefersReducedMotion) {
      snapThumb(target);
      hasMeasuredRef.current = true;
      prevIndexRef.current = activeIndex;
      setThumbReady(true);
      return;
    }

    const prevIndex = prevIndexRef.current;
    prevIndexRef.current = activeIndex;
    setThumbReady(true);

    if (prevIndex === activeIndex || prevIndex < 0) {
      const spring = {
        type: 'spring' as const,
        stiffness: 420 * speed,
        damping: 32,
        mass: 0.8,
      };
      animate(thumbX, target.x, spring);
      animate(thumbY, target.y, spring);
      animate(thumbWidth, target.width, spring);
      animate(thumbHeight, target.height, spring);
      return;
    }

    const currentX = thumbX.get();
    const currentWidth = thumbWidth.get();
    const movingRight = target.x > currentX;

    // Stretch across the gap, overshoot by `squash`, then relax to target
    const stretchX = movingRight
      ? currentX
      : Math.max(0, target.x - squash);
    const stretchWidth = movingRight
      ? target.x + target.width + squash - currentX
      : currentX + currentWidth - Math.max(0, target.x - squash);

    const totalDuration = 0.36 / speed;
    const smoothEase: [number, number, number, number] = [0.22, 1, 0.36, 1];
    const settleSpring = {
      type: 'spring' as const,
      stiffness: 340 * speed,
      damping: 30,
      mass: 0.85,
    };

    animate(thumbY, target.y, settleSpring);
    animate(thumbHeight, target.height, settleSpring);

    animate(thumbX, [currentX, stretchX, target.x], {
      duration: totalDuration,
      times: [0, 0.35, 1],
      ease: smoothEase,
    });
    animate(thumbWidth, [currentWidth, stretchWidth, target.width], {
      duration: totalDuration,
      times: [0, 0.35, 1],
      ease: smoothEase,
    });
  }, [
    activeIndex,
    measureSlot,
    prefersReducedMotion,
    rubberEnabled,
    snapThumb,
    speed,
    squash,
    thumbHeight,
    thumbWidth,
    thumbX,
    thumbY,
  ]);

  // Keep thumb aligned on container/viewport resize
  useEffect(() => {
    if (!rubberEnabled || activeIndex < 0) return;
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      const rect = measureSlot(activeIndex);
      if (rect && rect.width > 0) {
        snapThumb(rect);
      }
    });
    ro.observe(nav);
    return () => ro.disconnect();
  }, [activeIndex, measureSlot, rubberEnabled, snapThumb]);

  // Drag / flick support on the container
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    dragging: boolean;
    baseRect: SlotRect;
  } | null>(null);

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!rubberEnabled || !draggable || activeIndex < 0 || e.button !== 0) {
      return;
    }
    const baseRect = measureSlot(activeIndex);
    if (!baseRect) return;

    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      dragging: false,
      baseRect,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    if (!state.dragging && Math.abs(dx) < 6) return;

    if (!state.dragging) {
      state.dragging = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocityX = ((e.clientX - state.lastX) / dt) * 1000;
    state.lastX = e.clientX;
    state.lastTime = now;

    const navWidth = navRef.current?.clientWidth ?? 0;
    const maxX = Math.max(0, navWidth - state.baseRect.width);
    const clampedX = Math.min(maxX, Math.max(0, state.baseRect.x + dx));
    thumbX.set(clampedX);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    dragStateRef.current = null;

    if (!state.dragging) return;

    const projectedCenter =
      thumbX.get() +
      state.baseRect.width / 2 +
      (state.velocityX * glide) / 1000;

    let bestIndex = activeIndex;
    let bestDist = Infinity;

    items.forEach((_, idx) => {
      const rect = measureSlot(idx);
      if (!rect) return;
      const center = rect.x + rect.width / 2;
      const dist = Math.abs(projectedCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = idx;
      }
    });

    if (bestIndex !== activeIndex) {
      const targetItem = items[bestIndex];
      if (targetItem?.href) {
        router.push(targetItem.href);
      } else {
        itemRefs.current[bestIndex]?.click();
      }
    } else {
      const spring = {
        type: 'spring' as const,
        stiffness: 420 * speed,
        damping: 32,
      };
      animate(thumbX, state.baseRect.x, spring);
    }
  };

  const navClasses = [
    className,
    rubberEnabled ? 'ts-rubber-container' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <nav
      ref={navRef}
      className={navClasses}
      role={role}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {rubberEnabled && thumbReady && activeIndex >= 0 && (
        <motion.div
          aria-hidden="true"
          className={[
            'ts-rubber-thumb',
            'ui-atom-pill',
            'ui-atom-pill--thumb',
            rubber?.thumbClassName,
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            x: thumbX,
            y: thumbY,
            width: thumbWidth,
            height: thumbHeight,
          }}
        />
      )}
      {items.map((item, idx) => (
        <ToggleSelectionRow
          key={item.id}
          item={item}
          isTablist={isTablist}
          itemClassName={itemClassName}
          activeClassName={activeClassName}
          rubberEnabled={rubberEnabled}
          itemRef={(el) => {
            itemRefs.current[idx] = el;
          }}
        />
      ))}
    </nav>
  );
}

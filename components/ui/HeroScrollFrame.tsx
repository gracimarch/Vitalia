"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useReducedVisualEffects } from "@/lib/visual-effects";

type HeroScrollFrameProps = {
  children: React.ReactNode;
};

/**
 * Pulls the hero into a white, rounded frame while the page scrolls past it.
 * The page never locks: the scale and the scroll move together.
 */
export default function HeroScrollFrame({ children }: HeroScrollFrameProps) {
  const reduceMotion = useReducedMotion();
  const reducedEffects = useReducedVisualEffects();
  const { scrollY } = useScroll();

  // Finish the pull-back over roughly the first 40% of the viewport, so the
  // effect stays responsive without pinning or slowing the scroll.
  const rawProgress = useTransform(scrollY, (latest) => {
    const viewport = typeof window === "undefined" ? 800 : window.innerHeight;
    const distance = Math.max(220, viewport * 0.4);
    return Math.min(1, Math.max(0, latest / distance));
  });

  // Softens the raw scroll value so the pull-back feels weighted rather than
  // mechanically tied to every wheel tick.
  const progress = useSpring(rawProgress, {
    stiffness: 150,
    damping: 30,
    mass: 0.4,
    restDelta: 0.001,
  });

  const scale = useTransform(progress, [0, 1], [1, 0.92]);
  const borderRadius = useTransform(progress, [0, 1], [0, 40]);

  if (reduceMotion || reducedEffects) {
    return <div className="hero-scroll-stage">{children}</div>;
  }

  return (
    <div className="hero-scroll-stage">
      <motion.div className="hero-scroll-card" style={{ scale, borderRadius }}>
        {children}
      </motion.div>
    </div>
  );
}

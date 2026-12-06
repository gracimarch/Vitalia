"use client";

import { motion } from "framer-motion";
import { SPRING_LAYOUT } from "@/lib/ease";

export interface MenuItemHighlightProps {
  layoutId: string;
  tone?: "default" | "destructive";
  reduce: boolean;
  instant?: boolean;
}

/** Shared-layout highlight pill behind the active option row. */
export function MenuItemHighlight({
  layoutId,
  tone = "default",
  reduce,
  instant = false,
}: MenuItemHighlightProps) {
  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      className={
        tone === "destructive"
          ? "vitalia-menu-highlight is-destructive"
          : "vitalia-menu-highlight"
      }
      transition={reduce || instant ? { duration: 0 } : SPRING_LAYOUT}
    />
  );
}

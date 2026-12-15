"use client";

import { AnimatePresence } from "motion/react";
import { LayoutHighlight } from "@/components/ui/motion-primitives";

export interface MenuItemHighlightProps {
  layoutId: string;
  tone?: "default" | "destructive";
  reduce: boolean;
  instant?: boolean;
  active?: boolean;
}

/** Highlight pill behind the active option row (morphs in/out). */
export function MenuItemHighlight({
  layoutId,
  tone = "default",
  reduce,
  instant = false,
  active = true,
}: MenuItemHighlightProps) {
  return (
    <AnimatePresence initial={false}>
      {active ? (
        <LayoutHighlight
          layoutId={layoutId}
          reduce={reduce}
          instant={instant}
          className={
            tone === "destructive"
              ? "vitalia-menu-highlight is-destructive"
              : "vitalia-menu-highlight"
          }
        />
      ) : null}
    </AnimatePresence>
  );
}

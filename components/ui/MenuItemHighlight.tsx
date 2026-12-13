"use client";

import { LayoutHighlight } from "@/components/ui/motion-primitives";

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
  );
}

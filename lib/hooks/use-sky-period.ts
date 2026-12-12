"use client";

import { useSyncExternalStore } from "react";
import { getSkyPeriod, type SkyPeriod } from "@/lib/sky";

const RECHECK_INTERVAL_MS = 60_000;
const NOON: SkyPeriod = "noon";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, RECHECK_INTERVAL_MS);
  return () => window.clearInterval(id);
}

function noopSubscribe() {
  return () => {};
}

/**
 * Returns the visitor's time-of-day sky period, re-checking once a minute.
 *
 * Rendering "noon" on the server and during hydration keeps the markup stable;
 * React then swaps in the visitor's local period right after hydration.
 */
export function useSkyPeriod(enabled = true): SkyPeriod {
  return useSyncExternalStore(
    enabled ? subscribe : noopSubscribe,
    () => (enabled ? getSkyPeriod() : NOON),
    () => NOON,
  );
}

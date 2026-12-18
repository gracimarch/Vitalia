/**
 * Shared runtime policy for WebGL shader surfaces.
 *
 * The Vitalia shader family is decorative, so it must never compete with the
 * app's real work for GPU contexts or main-thread frames. This module keeps the
 * policy in one place:
 *
 * - device capability detection (WebGL support, coarse pointers, memory/cores)
 * - a global context budget with priority preemption and per-surface groups
 * - an adaptive device-pixel-ratio controller that reacts to measured frame time
 *
 * The module is intentionally DOM-light at import time so it can be unit
 * benchmarked in Node. Browser globals are only touched inside functions.
 */

export type ShaderPriority = 'hero' | 'content' | 'ambient';

export type ShaderTier = 'high' | 'medium' | 'low' | 'none';

export type ShaderGroup =
  | 'hero'
  | 'pricing'
  | 'resource-cards'
  | 'page-hero'
  | 'audio'
  | 'footer';

export interface ShaderCapability {
  /** WebGL is available and a context could be created. */
  supported: boolean;
  tier: ShaderTier;
  /** Maximum number of live WebGL contexts shared by all shader surfaces. */
  maxContexts: number;
  /** Maximum devicePixelRatio the shader should render at. */
  maxDpr: number;
  /** Coarse pointer / narrow viewport. */
  mobile: boolean;
}

export const SHADER_PRIORITY_WEIGHT: Record<ShaderPriority, number> = {
  hero: 3,
  content: 2,
  ambient: 1,
};

/**
 * Per-group caps prevent a single page section from monopolising the global
 * context budget. Limits are sized to real page layouts so visible shaders can
 * render while offscreen release + global budget keep GPU/memory bounded.
 */
export const SHADER_GROUP_LIMITS: Record<ShaderGroup, number> = {
  hero: 1,
  pricing: 3,
  'resource-cards': 6,
  'page-hero': 1,
  audio: 4,
  footer: 1,
};

export interface ShaderBudgetSlot {
  readonly id: number;
  readonly priority: ShaderPriority;
  readonly group?: ShaderGroup;
}

interface ShaderBudgetEntry {
  priority: ShaderPriority;
  group?: ShaderGroup;
  onRevoke: () => void;
}

export class ShaderBudget {
  private readonly slots = new Map<number, ShaderBudgetEntry>();
  private readonly waiters = new Set<() => void>();
  private readonly capacity: number;
  private nextId = 1;
  private notifyScheduled = false;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  get activeCount(): number {
    return this.slots.size;
  }

  get capacityValue(): number {
    return this.capacity;
  }

  activeCountForGroup(group: ShaderGroup): number {
    let count = 0;
    for (const entry of this.slots.values()) {
      if (entry.group === group) count += 1;
    }
    return count;
  }

  /**
   * Registers a callback for surfaces that are visible but waiting for a slot.
   * Waiters are notified after a release, in a microtask, so a slot freed by
   * scrolling/unmounting can be picked up by the next visible surface.
   */
  subscribeWaiter(listener: () => void): () => void {
    this.waiters.add(listener);
    return () => {
      this.waiters.delete(listener);
    };
  }

  /**
   * Requests a live slot. Returns `null` when the surface should stay on its
   * static fallback. A higher-priority request may revoke a lower-priority
   * surface, which is expected to stop rendering and show its fallback.
   */
  acquire(
    priority: ShaderPriority,
    onRevoke: () => void,
    group?: ShaderGroup,
    groupLimit?: number,
  ): ShaderBudgetSlot | null {
    if (this.capacity <= 0) return null;

    const weight = SHADER_PRIORITY_WEIGHT[priority];
    const revokedCallbacks: Array<() => void> = [];

    if (group && groupLimit && groupLimit > 0) {
      const groupEntries = [...this.slots.entries()].filter(
        ([, entry]) => entry.group === group,
      );
      if (groupEntries.length >= groupLimit) {
        const victim = this.lowestPriority(groupEntries);
        if (!victim || weight <= SHADER_PRIORITY_WEIGHT[victim[1].priority]) {
          return null;
        }
        this.slots.delete(victim[0]);
        revokedCallbacks.push(victim[1].onRevoke);
      }
    }

    if (this.slots.size >= this.capacity) {
      const victim = this.lowestPriority([...this.slots.entries()]);
      if (!victim || weight <= SHADER_PRIORITY_WEIGHT[victim[1].priority]) {
        // The group victim (if any) is already out of the map, so its surface
        // must still be told to stop even though this request is declined.
        for (const callback of revokedCallbacks) callback();
        return null;
      }
      this.slots.delete(victim[0]);
      revokedCallbacks.push(victim[1].onRevoke);
    }

    const id = this.nextId++;
    this.slots.set(id, { priority, group, onRevoke });
    // The new slot is installed before notifying victims, so a revoked surface
    // cannot immediately re-acquire the slot it just lost.
    for (const callback of revokedCallbacks) callback();
    return { id, priority, group };
  }

  release(slot: ShaderBudgetSlot | null | undefined): boolean {
    if (!slot) return false;
    const removed = this.slots.delete(slot.id);
    if (removed && this.waiters.size > 0) this.scheduleWaiterNotification();
    return removed;
  }

  private scheduleWaiterNotification(): void {
    if (this.notifyScheduled) return;
    this.notifyScheduled = true;
    const flush = () => {
      this.notifyScheduled = false;
      for (const listener of [...this.waiters]) listener();
    };
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(flush);
    } else {
      Promise.resolve().then(flush);
    }
  }

  private lowestPriority(
    entries: Array<[number, ShaderBudgetEntry]>,
  ): [number, ShaderBudgetEntry] | null {
    let victim: [number, ShaderBudgetEntry] | null = null;
    let victimWeight = Infinity;
    for (const entry of entries) {
      const entryWeight = SHADER_PRIORITY_WEIGHT[entry[1].priority];
      if (entryWeight < victimWeight) {
        victim = entry;
        victimWeight = entryWeight;
      }
    }
    return victim;
  }
}

let capabilityCache: ShaderCapability | null = null;
let sharedBudget: ShaderBudget | null = null;

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext)
      .getExtension('WEBGL_lose_context')
      ?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects a conservative shader budget. The result is cached for the lifetime
 * of the page because GPU/context limits do not change while it is open.
 */
export function detectShaderCapability(): ShaderCapability {
  if (capabilityCache) return capabilityCache;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    capabilityCache = {
      supported: false,
      tier: 'none',
      maxContexts: 0,
      maxDpr: 1,
      mobile: false,
    };
    return capabilityCache;
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const connection = nav.connection;
  const saveData = connection?.saveData === true;
  const slowNetwork = /(^|-)2g$/.test(connection?.effectiveType ?? '');
  const mobile =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches ||
        window.innerWidth <= 768
      : window.innerWidth <= 768;
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  const supported = detectWebGL();

  let tier: ShaderTier = 'high';
  if (!supported) {
    tier = 'none';
  } else if (saveData || slowNetwork || cores <= 2 || memory <= 2) {
    tier = 'low';
  } else if (mobile || cores <= 4 || memory <= 4) {
    tier = 'medium';
  }

  const maxContexts =
    tier === 'none' ? 0 : tier === 'low' ? 3 : tier === 'medium' ? 6 : 8;
  const maxDpr = tier === 'low' ? 1 : tier === 'medium' ? 1.5 : 2;

  capabilityCache = { supported, tier, maxContexts, maxDpr, mobile };
  return capabilityCache;
}

export function getShaderBudget(): ShaderBudget {
  if (!sharedBudget) {
    sharedBudget = new ShaderBudget(detectShaderCapability().maxContexts);
  }
  return sharedBudget;
}

/** Test/benchmark hook: clears cached capability and the shared budget. */
export function resetShaderRuntimeForTests(): void {
  capabilityCache = null;
  sharedBudget = null;
}

export interface AdaptiveDprOptions {
  min?: number;
  max?: number;
  initial: number;
  /** Frame time that triggers a resolution step down. */
  downgradeMs?: number;
  /** Frame time that allows a resolution step up. */
  upgradeMs?: number;
  /** Number of frames averaged before a decision. */
  sampleSize?: number;
  /** Windows to wait after a change before changing again. */
  cooldownWindows?: number;
  /** Consecutive fast windows required before stepping up. */
  upgradeWindows?: number;
}

/**
 * Small hysteresis controller for shader resolution. It only reacts to
 * sustained frame-time pressure, so a single slow frame does not visibly
 * change the composition.
 */
export class AdaptiveDprController {
  private readonly min: number;
  private readonly max: number;
  private readonly downgradeMs: number;
  private readonly upgradeMs: number;
  private readonly sampleSize: number;
  private readonly cooldownWindows: number;
  private readonly upgradeWindows: number;
  private readonly samples: number[] = [];
  private current: number;
  private cooldown = 0;
  private fastWindows = 0;

  constructor(options: AdaptiveDprOptions) {
    this.min = Math.max(1, options.min ?? 1);
    this.max = Math.max(this.min, options.max ?? 2);
    this.current = Math.min(this.max, Math.max(this.min, options.initial));
    this.downgradeMs = options.downgradeMs ?? 22;
    this.upgradeMs = options.upgradeMs ?? 13;
    this.sampleSize = Math.max(4, options.sampleSize ?? 30);
    this.cooldownWindows = Math.max(0, options.cooldownWindows ?? 2);
    this.upgradeWindows = Math.max(1, options.upgradeWindows ?? 3);
  }

  get dpr(): number {
    return this.current;
  }

  /**
   * Feeds one measured frame duration. Returns the new DPR when a change is
   * warranted, otherwise `null`.
   */
  sample(frameMs: number): number | null {
    if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 200) return null;

    this.samples.push(frameMs);
    if (this.samples.length < this.sampleSize) return null;

    const average =
      this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
    this.samples.length = 0;

    if (this.cooldown > 0) {
      this.cooldown -= 1;
      return null;
    }

    if (average > this.downgradeMs && this.current > this.min) {
      this.current = Math.max(this.min, roundDpr(this.current - 0.25));
      this.cooldown = this.cooldownWindows;
      this.fastWindows = 0;
      return this.current;
    }

    if (average < this.upgradeMs && this.current < this.max) {
      this.fastWindows += 1;
      if (this.fastWindows >= this.upgradeWindows) {
        this.current = Math.min(this.max, roundDpr(this.current + 0.25));
        this.cooldown = this.cooldownWindows;
        this.fastWindows = 0;
        return this.current;
      }
    } else {
      this.fastWindows = 0;
    }

    return null;
  }
}

function roundDpr(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Target frame interval for shader surfaces. Caps 120Hz/144Hz displays at 60. */
export const SHADER_FRAME_INTERVAL_MS = 15.5;

#!/usr/bin/env node
/**
 * Deterministic benchmark for the shared shader runtime.
 *
 * Usage:
 *   node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON \
 *     scripts/benchmark-shader-runtime.mts
 *
 * The "before" rows model the previous unbounded behaviour (every visible
 * surface owns a context). The "after" rows use the same ShaderBudget class
 * the UI uses at runtime, including per-section group caps.
 */

import {
  AdaptiveDprController,
  SHADER_GROUP_LIMITS,
  ShaderBudget,
  type ShaderGroup,
  type ShaderPriority,
} from '../lib/shader-runtime.ts';

interface Surface {
  label: string;
  priority: ShaderPriority;
  group?: ShaderGroup;
  animated: boolean;
}

interface Scenario {
  name: string;
  surfaces: Surface[];
}

const surface = (
  label: string,
  priority: ShaderPriority,
  group?: ShaderGroup,
  animated = true,
): Surface => ({ label, priority, group, animated });

const scenarios: Scenario[] = [
  {
    name: 'landing (hero + 3 pricing + footer)',
    surfaces: [
      surface('hero clouds', 'hero', 'hero'),
      surface('pricing essential', 'ambient', 'pricing'),
      surface('pricing balance', 'ambient', 'pricing'),
      surface('pricing integral', 'content', 'pricing'),
      surface('footer', 'ambient', 'footer', false),
    ],
  },
  {
    name: 'mi-espacio (today hero + 12 cards + audio + footer)',
    surfaces: [
      surface('today hero', 'content', 'page-hero'),
      surface('today nutrition', 'ambient', 'resource-cards'),
      ...Array.from({ length: 12 }, (_, index) =>
        surface(`resource card ${index + 1}`, 'ambient', 'resource-cards'),
      ),
      surface('audio player', 'content', 'audio'),
      surface('footer', 'ambient', 'footer', false),
    ],
  },
  {
    name: 'blog (hero + footer)',
    surfaces: [
      surface('blog hero', 'content', 'page-hero'),
      surface('footer', 'ambient', 'footer', false),
    ],
  },
  {
    name: 'profile (hero + footer)',
    surfaces: [
      surface('profile hero', 'content', 'page-hero'),
      surface('footer', 'ambient', 'footer', false),
    ],
  },
];

interface SimulationResult {
  contexts: number;
  animatedLoops: number;
  staticFallbacks: number;
  revocations: number;
}

function simulate(
  surfaces: Surface[],
  capacity: number,
  useGroups: boolean,
): SimulationResult {
  const budget = new ShaderBudget(capacity);
  const entries = surfaces.map((item) => ({ item, revoked: false }));
  let revocations = 0;

  for (const entry of entries) {
    const slot = budget.acquire(
      entry.item.priority,
      () => {
        entry.revoked = true;
        revocations += 1;
      },
      useGroups ? entry.item.group : undefined,
      useGroups && entry.item.group
        ? SHADER_GROUP_LIMITS[entry.item.group]
        : undefined,
    );
    if (!slot) {
      entry.revoked = true;
    }
  }

  const live = entries.filter((entry) => !entry.revoked);
  return {
    contexts: budget.activeCount,
    animatedLoops: live.filter((entry) => entry.item.animated).length,
    staticFallbacks: surfaces.length - live.length,
    revocations,
  };
}

function printScenarioTable(): void {
  const rows: Array<Record<string, string | number>> = [];
  for (const scenario of scenarios) {
    const before = simulate(
      scenario.surfaces,
      Number.POSITIVE_INFINITY,
      false,
    );
    rows.push({
      scenario: scenario.name,
      variant: 'before (unbounded)',
      contexts: before.contexts,
      loops: before.animatedLoops,
      fallbacks: before.staticFallbacks,
      revocations: before.revocations,
    });
    for (const [tier, capacity] of [
      ['high', 6],
      ['medium', 4],
      ['low', 2],
    ] as const) {
      const after = simulate(scenario.surfaces, capacity, true);
      rows.push({
        scenario: scenario.name,
        variant: `after (${tier} cap ${capacity})`,
        contexts: after.contexts,
        loops: after.animatedLoops,
        fallbacks: after.staticFallbacks,
        revocations: after.revocations,
      });
    }
  }
  console.table(rows);
}

/**
 * Simulates a page with 24 ResourceCards.
 *
 * Before: every card mounted a WebGL context on page load (24 live contexts),
 * with no viewport gate. After: only cards inside the 6-card viewport window
 * request a slot, and the group limit keeps at most 3 live at a time as the
 * window scrolls through the list.
 */
function simulateScrollChurn(): void {
  const totalCards = 24;
  const viewport = 6;
  const groupLimit = SHADER_GROUP_LIMITS['resource-cards'];

  // Before: all 24 cards mount simultaneously and each owns a context.
  const beforeBudget = new ShaderBudget(Number.POSITIVE_INFINITY);
  let beforeCreated = 0;
  for (let index = 0; index < totalCards; index += 1) {
    if (beforeBudget.acquire('ambient', () => {})) beforeCreated += 1;
  }

  // After: sliding viewport window; leaving cards release their slot.
  const budget = new ShaderBudget(4);
  const live = new Map<
    number,
    NonNullable<ReturnType<ShaderBudget['acquire']>>
  >();
  let created = 0;
  let peak = 0;
  let fallbacks = 0;

  for (let step = 0; step < totalCards; step += 1) {
    for (const [card, slot] of [...live.entries()]) {
      if (card < step - viewport + 1) {
        budget.release(slot);
        live.delete(card);
      }
    }
    const slot = budget.acquire(
      'ambient',
      () => {
        live.delete(step);
      },
      'resource-cards',
      groupLimit,
    );
    if (slot) {
      live.set(step, slot);
      created += 1;
      peak = Math.max(peak, budget.activeCount);
    } else {
      fallbacks += 1;
    }
  }

  console.table([
    {
      scenario: '24 resource cards, 6-card viewport window',
      variant: 'before (unbounded)',
      contextsCreated: beforeCreated,
      peakLiveContexts: beforeBudget.activeCount,
      fallbackMounts: 0,
    },
    {
      scenario: '24 resource cards, 6-card viewport window',
      variant: 'after (cap 4, group 3)',
      contextsCreated: created,
      peakLiveContexts: peak,
      fallbackMounts: fallbacks,
    },
  ]);
}

function benchmarkDpr(): void {
  const cases = [
    { label: '60 fps (16.7 ms)', frameMs: 16.7, frames: 240 },
    { label: '45 fps (22.2 ms)', frameMs: 22.2, frames: 600 },
    { label: '30 fps (33.3 ms)', frameMs: 33.3, frames: 600 },
    { label: '120 fps (8.3 ms)', frameMs: 8.3, frames: 480 },
  ];

  const rows = cases.map((item) => {
    const controller = new AdaptiveDprController({
      min: 1,
      max: 2,
      initial: 2,
    });
    let changes = 0;
    for (let frame = 0; frame < item.frames; frame += 1) {
      if (controller.sample(item.frameMs) !== null) changes += 1;
    }
    return {
      'frame time': item.label,
      'final dpr': controller.dpr,
      'dpr changes': changes,
    };
  });

  console.table(rows);
}

function benchmarkBudgetThroughput(): void {
  const iterations = 200_000;
  const budget = new ShaderBudget(6);
  const started = performance.now();
  for (let index = 0; index < iterations; index += 1) {
    const slot = budget.acquire('content', () => {});
    budget.release(slot);
  }
  const elapsed = performance.now() - started;
  console.log(
    `budget acquire+release: ${iterations.toLocaleString()} ops in ${elapsed.toFixed(1)} ms ` +
      `(${Math.round(iterations / (elapsed / 1000)).toLocaleString()} ops/s)`,
  );
}

console.log('\n== Shader context budget: before vs after ==');
printScenarioTable();

console.log('\n== Scroll churn: 24 resource cards ==');
simulateScrollChurn();

console.log('\n== Adaptive DPR controller ==');
benchmarkDpr();

console.log('\n== Budget scheduler throughput ==');
benchmarkBudgetThroughput();

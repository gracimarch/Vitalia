#!/usr/bin/env node
/**
 * Re-bakes every Hero plant whose source SVG is present.
 *
 * Drop a new export into `public/assets/images/hero/` using a known name
 * (bell-flower_v1.svg, tulip_v2.svg, ...) and run `npm run hero:bake`.
 * `svg-to-webp.mjs` auto-detects the plant, normalises the artboard to the
 * atlas coordinate space, packs the sprites, verifies every cell, content-hashes
 * the output and rewrites the references.
 *
 * The script deliberately only handles known source names: guessing a plant
 * for an unknown SVG could pack the wrong sprites, which is the glitch this
 * whole pipeline exists to prevent.
 */

import { execFileSync } from 'child_process';
import { existsSync, readdirSync } from 'fs';
import { basename, dirname, extname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HERO_DIR = join(REPO_ROOT, 'public', 'assets', 'images', 'hero');

const KNOWN_SOURCES = new Set([
  'bell-flower_v1',
  'bell-flower_v1_1',
  'bell-flower_v2',
  'tulip_v1',
  'tulip_v2',
  'asset9',
]);

if (!existsSync(HERO_DIR)) {
  console.error(`✖ Hero asset directory not found: ${HERO_DIR}`);
  process.exit(1);
}

const sources = readdirSync(HERO_DIR)
  .filter((entry) => extname(entry).toLowerCase() === '.svg')
  .filter((entry) => KNOWN_SOURCES.has(basename(entry, extname(entry))))
  .sort();

if (sources.length === 0) {
  console.log('No known Hero source SVGs found; nothing to bake.');
  console.log(`  Place one of: ${[...KNOWN_SOURCES].map((n) => `${n}.svg`).join(', ')}`);
  console.log(`  in ${HERO_DIR}`);
  process.exit(0);
}

console.log(`Baking ${sources.length} Hero atlas source(s)...\n`);

let failed = false;
for (const source of sources) {
  const file = join(HERO_DIR, source);
  console.log(`\n=== ${source} ===`);
  try {
    execFileSync(process.execPath, [join(REPO_ROOT, 'scripts', 'svg-to-webp.mjs'), file], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });
  } catch {
    failed = true;
  }
}

if (failed) {
  console.error('\n✖ One or more Hero atlases failed to bake.');
  process.exit(1);
}

console.log('\n✓ All available Hero atlases baked.');

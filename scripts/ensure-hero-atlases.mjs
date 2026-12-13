#!/usr/bin/env node
/**
 * Detects replaced Hero source SVGs and re-bakes the affected atlas.
 *
 * `svg-to-webp.mjs` records the SHA-256 of the source next to the atlas URL in
 * `scripts/hero-atlas-manifest.json`. This script compares those hashes with the
 * SVGs currently in `public/assets/images/hero/`. If anything changed (or the
 * atlas file disappeared), it runs the full bake pipeline before the dev server
 * starts.
 *
 * That makes replacing artwork a single action: drop the new SVG in, run
 * `npm run dev`. No manual bake, no stale atlas, no stale URL.
 */

import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { basename, dirname, extname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HERO_DIR = join(REPO_ROOT, 'public', 'assets', 'images', 'hero');
const MANIFEST_FILE = join(REPO_ROOT, 'scripts', 'hero-atlas-manifest.json');
const PUBLIC_DIR = join(REPO_ROOT, 'public');

const KNOWN_SOURCES = new Set([
  'bell-flower_v1',
  'bell-flower_v1_1',
  'bell-flower_v2',
  'tulip_v1',
  'tulip_v2',
  'asset9',
]);

let manifest = {};
try {
  manifest = JSON.parse(readFileSync(MANIFEST_FILE, 'utf8'));
} catch {
  /* first run */
}

const sources = existsSync(HERO_DIR)
  ? readdirSync(HERO_DIR)
      .filter((entry) => extname(entry).toLowerCase() === '.svg')
      .filter((entry) => KNOWN_SOURCES.has(basename(entry, extname(entry))))
      .sort()
  : [];

if (sources.length === 0) {
  console.log('No known Hero source SVGs present; nothing to re-bake.');
  process.exit(0);
}

const stale = [];
for (const source of sources) {
  const file = join(HERO_DIR, source);
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
  const entry = manifest[source];
  if (!entry) {
    stale.push(`${source} (never baked)`);
    continue;
  }
  if (entry.sourceHash !== hash) {
    stale.push(`${source} (source changed)`);
    continue;
  }
  if (!entry.atlas || !existsSync(join(PUBLIC_DIR, entry.atlas.replace(/^\//, '')))) {
    stale.push(`${source} (baked atlas missing)`);
  }
}

if (stale.length === 0) {
  console.log(`✓ Hero atlases match their sources (${sources.length} checked)`);
  process.exit(0);
}

console.log('Hero artwork changed; re-baking automatically:');
for (const item of stale) console.log(`  • ${item}`);

for (const command of ['rsvg-convert', 'cwebp']) {
  try {
    execFileSync('which', [command], { stdio: 'pipe' });
  } catch {
    console.error(
      `\n✖ Cannot re-bake automatically: "${command}" is not installed.\n` +
        '  Install it with: brew install librsvg webp\n' +
        `  Or bake manually: node scripts/svg-to-webp.mjs <source.svg>\n`
    );
    process.exit(1);
  }
}

try {
  execFileSync(process.execPath, [join(REPO_ROOT, 'scripts', 'bake-hero-atlases.mjs')], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
} catch {
  console.error('\n✖ Automatic Hero re-bake failed. See the errors above.');
  process.exit(1);
}

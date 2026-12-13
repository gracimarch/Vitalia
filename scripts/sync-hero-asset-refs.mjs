#!/usr/bin/env node
/**
 * Repairs references to content-hashed Hero assets.
 *
 * Baked Hero atlases carry a content hash in their filename because Next serves
 * `public/` as immutable. When an atlas is re-baked, the hashed filename
 * changes and every preload hint must follow. A stale hint is a 404 in the
 * browser; worse, a stale *unhashed* URL can keep serving an old broken image
 * from cache forever.
 *
 * This script is deliberately dumb and safe: it only rewrites a reference when
 * the current target is missing and exactly one hashed sibling exists on disk.
 * It never invents filenames.
 *
 * Run automatically from `npm run hero:prepare` (predev/prebuild).
 */

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { extname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(REPO_ROOT, 'public');
const BAKED_DIR = join(PUBLIC_DIR, 'assets', 'images', 'hero', 'baked');

const roots = ['app', 'lib', 'components', 'styles']
  .map((dir) => join(REPO_ROOT, dir))
  .filter((dir) => existsSync(dir));
const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css']);
const REFERENCE = /\/assets\/images\/hero\/baked\/([A-Za-z0-9_-]+?)(?:\.[0-9a-f]{8})?\.webp/g;

/** base name -> existing hashed candidates */
const hashedByBase = new Map();
for (const entry of readdirSync(BAKED_DIR)) {
  const match = /^(.+?)\.([0-9a-f]{8})\.webp$/.exec(entry);
  if (!match) continue;
  const list = hashedByBase.get(match[1]) ?? [];
  list.push(entry);
  hashedByBase.set(match[1], list);
}

const changed = [];
const unresolved = [];

function existsFor(src) {
  return existsSync(join(PUBLIC_DIR, src.replace(/^\//, '')));
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      walk(fullPath);
      continue;
    }
    if (!extensions.has(extname(fullPath))) continue;

    const original = readFileSync(fullPath, 'utf8');
    let text = original;
    for (const match of original.matchAll(REFERENCE)) {
      const src = match[0];
      if (existsFor(src)) continue;

      const base = match[1];
      const candidates = hashedByBase.get(base) ?? [];
      if (candidates.length !== 1) {
        unresolved.push(`${relative(REPO_ROOT, fullPath)} -> ${src}`);
        continue;
      }
      const replacement = `/assets/images/hero/baked/${candidates[0]}`;
      text = text.split(src).join(replacement);
    }

    if (text !== original) {
      writeFileSync(fullPath, text);
      changed.push(relative(REPO_ROOT, fullPath));
    }
  }
}

for (const root of roots) walk(root);

if (changed.length) {
  console.log(`✓ Updated ${changed.length} Hero asset reference file(s):`);
  for (const file of changed) console.log(`  • ${file}`);
} else {
  console.log('✓ Hero asset references already point at existing files');
}

if (unresolved.length) {
  console.warn('\n! Could not resolve these references automatically:');
  for (const item of unresolved) console.warn(`  • ${item}`);
  console.warn('  Re-bake the asset or fix the reference manually.\n');
}

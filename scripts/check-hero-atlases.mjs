#!/usr/bin/env node
/**
 * Guard rail for the Hero's packed sprite atlases.
 *
 * The Hero does NOT draw flat illustrations: it samples sprite cells out of a
 * packed WebP using coordinates from lib/botanical/spriteAtlas.ts:
 *
 *     drawImage(atlas, ax, ay, aw, ah,  svgX, svgY, svgW, svgH)
 *
 * If a flat render ever ends up at an atlas URL, the hero turns into floating
 * flower fragments. Because Next serves `public/` as immutable, a browser also
 * keeps that bad image forever when the URL does not change.
 *
 * This script enforces the three invariants that make that impossible:
 *
 *  1. Every atlas URL is CONTENT-HASHED (`name.<8 hex>.webp`).
 *  2. The hash in the filename matches the actual file bytes.
 *  3. The decoded WebP dimensions match the metadata, every sprite cell fits
 *     inside the canvas, and no stale un-hashed URL exists next to it.
 *
 * Run it manually or automatically via `npm run hero:check` (wired into
 * predev/prebuild). A failure is intentionally fatal: shipping is worse than
 * not shipping.
 */

import { createHash } from 'crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { dirname, basename, extname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ATLAS_FILE = join(REPO_ROOT, 'lib', 'botanical', 'spriteAtlas.ts');
const PUBLIC_DIR = join(REPO_ROOT, 'public');
const HERO_DIR = join(PUBLIC_DIR, 'assets', 'images', 'hero');
const MANIFEST_FILE = join(REPO_ROOT, 'scripts', 'hero-atlas-manifest.json');
const HASHED_ATLAS = /^\/assets\/images\/hero\/baked\/.+\.([0-9a-f]{8})\.webp$/;

const errors = [];
const notes = [];

function err(message) {
  errors.push(message);
}

function hashOf(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function webpSize(file) {
  try {
    const buffer = readFileSync(file);
    if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('not a WebP file');
    }

    let offset = 12;
    while (offset + 8 <= buffer.length) {
      const type = buffer.toString('ascii', offset, offset + 4);
      const size = buffer.readUInt32LE(offset + 4);
      const data = offset + 8;
      if (data + size > buffer.length) break;

      if (type === 'VP8X') {
        return {
          width: 1 + buffer.readUIntLE(data + 4, 3),
          height: 1 + buffer.readUIntLE(data + 7, 3),
        };
      }
      if (type === 'VP8 ') {
        const start = data + 3;
        if (
          buffer[start] === 0x9d &&
          buffer[start + 1] === 0x01 &&
          buffer[start + 2] === 0x2a
        ) {
          return {
            width: buffer.readUInt16LE(start + 3) & 0x3fff,
            height: buffer.readUInt16LE(start + 5) & 0x3fff,
          };
        }
      }
      if (type === 'VP8L') {
        if (buffer[data] !== 0x2f) throw new Error('bad VP8L signature');
        const bits = buffer.readUInt32LE(data + 1);
        return {
          width: 1 + (bits & 0x3fff),
          height: 1 + ((bits >> 14) & 0x3fff),
        };
      }

      offset = data + size + (size % 2);
    }
    throw new Error('no image chunk found');
  } catch (error) {
    err(`Could not read WebP dimensions for ${file}: ${error.message}`);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Parse HERO_BAKED_ATLASES from spriteAtlas.ts
// ─────────────────────────────────────────────────────────────────────────────

const source = readFileSync(ATLAS_FILE, 'utf8');
const sectionStart = source.indexOf('HERO_BAKED_ATLASES');
if (sectionStart < 0) {
  console.error('✖ HERO_BAKED_ATLASES not found in lib/botanical/spriteAtlas.ts');
  process.exit(1);
}
const section = source.slice(sectionStart);

const atlasPattern =
  /"([^"]+)"\s*:\s*\{\s*\n\s*"src":\s*"([^"]+)",\s*\n\s*"width":\s*(\d+),\s*\n\s*"height":\s*(\d+),\s*\n\s*"logicalWidth":\s*([\d.]+),\s*\n\s*"logicalHeight":\s*([\d.]+),/g;

const atlases = [];
for (const match of section.matchAll(atlasPattern)) {
  atlases.push({
    id: match[1],
    src: match[2],
    width: Number(match[3]),
    height: Number(match[4]),
    logicalWidth: Number(match[5]),
    logicalHeight: Number(match[6]),
  });
}

if (atlases.length === 0) {
  console.error('✖ Could not parse any HERO_BAKED_ATLASES entries.');
  process.exit(1);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sprite cell bounds
// ─────────────────────────────────────────────────────────────────────────────

function spriteFrames(sectionText, atlasId) {
  const idIndex = sectionText.indexOf(`"${atlasId}"`);
  if (idIndex < 0) return [];
  const spritesIndex = sectionText.indexOf('"sprites"', idIndex);
  if (spritesIndex < 0) return [];
  const open = sectionText.indexOf('{', spritesIndex);
  let depth = 0;
  let close = -1;
  for (let i = open; i < sectionText.length; i++) {
    if (sectionText[i] === '{') depth++;
    else if (sectionText[i] === '}') {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close < 0) return [];
  const block = sectionText.slice(open, close + 1);
  const frames = [];
  const framePattern =
    /"(\w+)":\s*\{\s*"ax":\s*(\d+),\s*"ay":\s*(\d+),\s*"aw":\s*(\d+),\s*"ah":\s*(\d+),\s*"svgX":\s*(-?\d+),\s*"svgY":\s*(-?\d+),\s*"svgW":\s*(\d+),\s*"svgH":\s*(\d+)/g;
  for (const match of block.matchAll(framePattern)) {
    frames.push({
      name: match[1],
      ax: Number(match[2]),
      ay: Number(match[3]),
      aw: Number(match[4]),
      ah: Number(match[5]),
      svgX: Number(match[6]),
      svgY: Number(match[7]),
      svgW: Number(match[8]),
      svgH: Number(match[9]),
    });
  }
  return frames;
}

// ─────────────────────────────────────────────────────────────────────────────
// Checks
// ─────────────────────────────────────────────────────────────────────────────

for (const atlas of atlases) {
  const label = `"${atlas.id}"`;

  const hashed = HASHED_ATLAS.exec(atlas.src);
  if (!hashed) {
    err(
      `${label} uses an un-hashed URL: ${atlas.src}\n` +
        '    Content-hashed URLs are mandatory (see scripts/svg-to-webp.mjs).'
    );
  }

  if (!atlas.src.startsWith('/assets/images/hero/baked/')) {
    err(`${label} points outside the hero/baked directory: ${atlas.src}`);
  }

  const file = resolve(PUBLIC_DIR, atlas.src.replace(/^\//, ''));
  if (!existsSync(file)) {
    err(`${label} file is missing: ${atlas.src}`);
    continue;
  }

  const actualHash = hashOf(file);
  if (hashed) {
    const expectedHash = hashed[1];
    if (!actualHash.startsWith(expectedHash)) {
      err(
        `${label} filename hash is stale: ${atlas.src}\n` +
          `    filename=${expectedHash} actual-sha256=${actualHash.slice(0, 8)}`
      );
    }
  }

  const base = atlas.src.replace(/\.[0-9a-f]{8}\.webp$/, '');
  const stale = join(PUBLIC_DIR, `${base}.webp`);
  if (existsSync(stale)) {
    err(
      `${label} has a stale un-hashed twin: ${base}.webp\n` +
        '    Delete it; browsers can keep serving its old bytes forever.'
    );
  }

  const size = webpSize(file);
  if (size && (size.width !== atlas.width || size.height !== atlas.height)) {
    err(
      `${label} dimensions do not match metadata: ` +
        `file=${size.width}x${size.height} metadata=${atlas.width}x${atlas.height}`
    );
  }

  if (!atlas.logicalWidth || !atlas.logicalHeight) {
    err(
      `${label} is missing logicalWidth/logicalHeight.\n` +
        '    They let the converter normalise re-exported SVGs with a different artboard.'
    );
  }

  const frames = spriteFrames(section, atlas.id);
  if (frames.length === 0) {
    err(`${label} has no parsable sprite frames.`);
  }
  for (const f of frames) {
    if (
      f.ax < 0 ||
      f.ay < 0 ||
      f.aw <= 0 ||
      f.ah <= 0 ||
      f.ax + f.aw > atlas.width ||
      f.ay + f.ah > atlas.height
    ) {
      err(
        `${label} sprite "${f.name}" is outside the ${atlas.width}x${atlas.height} atlas: ` +
          `(${f.ax},${f.ay}) ${f.aw}x${f.ah}`
      );
    }
    if (f.svgW <= 0 || f.svgH <= 0) {
      err(`${label} sprite "${f.name}" has an invalid destination size.`);
    }
  }

  if (errors.length === 0) {
    notes.push(
      `✓ ${label} ${atlas.width}x${atlas.height}, ${frames.length} sprites, ` +
        `${atlas.src.split('/').pop()}`
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Source artwork must match the atlas that was baked from it
// ─────────────────────────────────────────────────────────────────────────────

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
  manifest = {};
}

if (existsSync(HERO_DIR)) {
  for (const entry of readdirSync(HERO_DIR)) {
    if (extname(entry).toLowerCase() !== '.svg') continue;
    if (!KNOWN_SOURCES.has(basename(entry, extname(entry)))) continue;

    const sourceFile = join(HERO_DIR, entry);
    const record = manifest[entry];
    if (!record) {
      err(
        `${entry} has never been baked.\n` +
          '    Run `npm run hero:bake` (or `npm run dev`, which re-bakes automatically).'
      );
      continue;
    }
    const currentHash = hashOf(sourceFile);
    if (record.sourceHash !== currentHash) {
      err(
        `${entry} changed after the last bake.\n` +
          '    Run `npm run hero:bake` so the atlas matches the artwork.'
      );
    }
    if (record.atlas && !existsSync(join(PUBLIC_DIR, record.atlas.replace(/^\//, '')))) {
      err(`${entry} points at a missing baked atlas: ${record.atlas}`);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// References must point at the current hashed files
// ─────────────────────────────────────────────────────────────────────────────

const atlasByBase = new Map();
for (const atlas of atlases) {
  const base = atlas.src.replace(/\.[0-9a-f]{8}\.webp$/, '').replace(/\.webp$/, '');
  atlasByBase.set(base, atlas);
}

const referenceRoots = ['app', 'lib', 'components', 'styles']
  .map((dir) => join(REPO_ROOT, dir))
  .filter((dir) => existsSync(dir));
const referenceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css']);
const heroReference = /\/assets\/images\/hero\/baked\/([^"'\s)]+\.webp)/g;

function checkReferences(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      checkReferences(fullPath);
      continue;
    }
    if (!referenceExtensions.has(extname(fullPath))) continue;

    const text = readFileSync(fullPath, 'utf8');
    for (const match of text.matchAll(heroReference)) {
      const ref = `/assets/images/hero/baked/${match[1]}`;
      const file = resolve(PUBLIC_DIR, ref.replace(/^\//, ''));
      if (!existsSync(file)) {
        err(
          `${relative(REPO_ROOT, fullPath)} references a missing file: ${ref}\n` +
            '    Run `npm run hero:sync` to repair old hashed references.'
        );
        continue;
      }
      const base = ref.replace(/\.[0-9a-f]{8}\.webp$/, '').replace(/\.webp$/, '');
      const atlas = atlasByBase.get(base);
      if (atlas && atlas.src !== ref) {
        err(
          `${relative(REPO_ROOT, fullPath)} uses a stale atlas URL: ${ref}\n` +
            `    Current file for "${atlas.id}" is ${atlas.src}`
        );
      }
    }
  }
}

for (const root of referenceRoots) checkReferences(root);

if (errors.length > 0) {
  console.error('\n✖ Hero atlas check failed:\n');
  for (const message of errors) console.error(`  • ${message}\n`);
  console.error('  Regenerate with: node scripts/svg-to-webp.mjs <source.svg> --plant <id>\n');
  process.exit(1);
}

console.log(`✓ Hero atlases are safe (${atlases.length} checked)`);
for (const note of notes) console.log(`  ${note}`);

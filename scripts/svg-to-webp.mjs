#!/usr/bin/env node
/**
 * SVG -> WebP converter for the botanical hero assets.
 *
 * Two modes:
 *
 *  1. ATLAS MODE (default when --plant is given)
 *     The hero plants are NOT flat illustrations. At runtime the canvas draws
 *     pre-clipped sprites out of a packed "sprite atlas" using coordinates from
 *     lib/botanical/spriteAtlas.ts:
 *
 *         drawImage(atlas, ax, ay, aw, ah,  svgX, svgY, svgW, svgH)
 *
 *     Therefore the generated WebP must contain every sprite cropped out of the
 *     flat SVG render and pasted at (ax, ay) — not the flat illustration itself.
 *     Rendering a flat illustration here makes every frame sample the wrong
 *     pixels, which is the "glitched hero" bug.
 *
 *  2. FLAT MODE (no --plant)
 *     Plain SVG -> WebP rasterization, for ordinary illustrations.
 *
 * Pipeline:
 *   optimize (optional) -> rsvg-convert (flat render) -> compose atlas SVG
 *   (crop + paste every sprite) -> rsvg-convert (atlas) -> cwebp
 *
 * Usage:
 *   node scripts/svg-to-webp.mjs <input.svg> [output.webp] --plant <plantId> [options]
 *   node scripts/svg-to-webp.mjs <input.svg> [output.webp] [options]
 *
 * Options:
 *   --plant <id>     Plant id from lib/botanical/spriteAtlas.ts (enables atlas mode)
 *   --atlas <file>   Use an explicit JSON atlas descriptor instead of spriteAtlas.ts
 *   --width <n>      Flat mode: output width (default: SVG viewBox width)
 *   --height <n>     Flat mode: output height (default: SVG viewBox height)
 *   --quality <n>    WebP quality 0-100 (default: 74)
 *   --preset <str>   WebP preset: default|photo|picture|drawing|icon|text (default: picture)
 *   --lossless       Encode losslessly
 *   --optimize       Run SVGO before rasterizing (off by default: it can break
 *                    filter/mask-heavy exports)
 *   --keep-png       Keep the intermediate PNG next to the output (debugging)
 *
 * In atlas mode the output file gets a content hash (e.g.
 * `bell-flower_v1.a1b2c3d4.webp`) and spriteAtlas.ts + preload hints are
 * rewritten automatically. This matters because Next serves `public/` with
 * `Cache-Control: immutable`: without a new URL, Safari (and other browsers)
 * keep the old bytes forever after a change.
 *
 * Requires: rsvg-convert (brew install librsvg), cwebp (brew install webp),
 *           and optionally webpmux for size verification.
 */

import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { basename, dirname, extname, join, relative, resolve, sep } from 'path';
import { fileURLToPath } from 'url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ─────────────────────────────────────────────────────────────────────────────
// CLI
// ─────────────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const opts = {
  input: null,
  output: null,
  plant: null,
  atlas: null,
  width: null,
  height: null,
  quality: 74,
  preset: 'picture',
  lossless: false,
  optimize: false,
  keepPng: false,
};

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  const next = () => {
    if (i + 1 >= args.length) fail(`Missing value for ${arg}`);
    return args[++i];
  };
  switch (arg) {
    case '--plant':
    case '--atlas-plant':
      opts.plant = next();
      break;
    case '--atlas':
      opts.atlas = next();
      break;
    case '--width':
      opts.width = positiveInt(next(), '--width');
      break;
    case '--height':
      opts.height = positiveInt(next(), '--height');
      break;
    case '--quality':
      opts.quality = boundedInt(next(), '--quality', 0, 100);
      break;
    case '--preset':
      opts.preset = next();
      break;
    case '--lossless':
      opts.lossless = true;
      break;
    case '--optimize':
      opts.optimize = true;
      break;
    case '--keep-png':
      opts.keepPng = true;
      break;
    case '-h':
    case '--help':
      printHelp();
      process.exit(0);
      break;
    default:
      if (arg.startsWith('-')) fail(`Unknown option: ${arg}`);
      if (!opts.input) opts.input = arg;
      else if (!opts.output) opts.output = arg;
      else fail(`Unexpected argument: ${arg}`);
  }
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function positiveInt(value, flag) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    fail(`${flag} must be a positive number, got "${value}".`);
  }
  return Math.round(number);
}

function boundedInt(value, flag, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) fail(`${flag} must be a number, got "${value}".`);
  return Math.max(min, Math.min(max, Math.round(number)));
}

function printHelp() {
  console.log(
    'Usage: node scripts/svg-to-webp.mjs <input.svg> [output.webp] --plant <id> [options]'
  );
  console.log('       node scripts/svg-to-webp.mjs <input.svg> [output.webp] [options]');
  console.log('\nRun with --help for details.');
}

if (!opts.input) {
  printHelp();
  process.exit(1);
}

const explicitOutput = Boolean(opts.output);

// Forgetting `--plant` used to emit a flat illustration to a sprite-atlas URL,
// which is exactly the "floating flower fragments" bug. Detect the common
// source names automatically so the safe path is the default path.
const SOURCE_PLANTS = {
  'bell-flower_v1': 'bell-flower-left',
  'bell-flower_v1_1': 'bell-flower-left',
  'bell-flower_v2': 'bell-flower-right',
  tulip_v1: 'tulip-large',
  tulip_v2: 'tulip-small',
  asset9: 'daisy-center',
};

if (!opts.plant && !opts.atlas) {
  const stem = basename(opts.input, extname(opts.input));
  const autoPlant = SOURCE_PLANTS[stem];
  if (autoPlant) {
    opts.plant = autoPlant;
    console.log(`   Auto-detected plant: ${autoPlant}`);
  }
}

const atlasMode = Boolean(opts.plant || opts.atlas);
const absInput = resolve(opts.input);
if (!existsSync(absInput)) fail(`Input SVG not found: ${absInput}`);

// In atlas mode, read the metadata up front so the default output path can be
// the exact file the runtime imports (`public` + atlas.src). This keeps the
// generated asset, the preload hints and spriteAtlas.ts in sync.
const atlas = atlasMode
  ? opts.atlas
    ? readAtlasJson(opts.atlas)
    : readPlantAtlas(opts.plant)
  : null;

if (!opts.output) {
  if (atlas?.src) {
    opts.output = resolve(REPO_ROOT, 'public', atlas.src.replace(/^\//, ''));
  } else if (atlas) {
    opts.output = absInput.replace(/\.svg$/i, '_atlas.webp');
  } else {
    opts.output = absInput.replace(/\.svg$/i, '.webp');
  }
}
let absOutput = resolve(opts.output);

// `hero/baked/*.webp` are packed sprite atlases. A flat render written there
// samples unrelated pixels at runtime, so refuse the mistake outright.
const bakedDir = join(REPO_ROOT, 'public', 'assets', 'images', 'hero', 'baked');
if (!atlasMode && (absOutput === bakedDir || absOutput.startsWith(bakedDir + sep))) {
  fail(
    'Refusing to write a flat illustration into hero/baked/: those files are ' +
      'packed sprite atlases. Pass --plant <id> (or use a known source name).'
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tools
// ─────────────────────────────────────────────────────────────────────────────

function requireTool(command, installHint) {
  try {
    execFileSync('which', [command], { stdio: 'pipe' });
  } catch {
    fail(`Required tool "${command}" not found. ${installHint}`);
  }
}

requireTool('rsvg-convert', 'Install it with: brew install librsvg');
requireTool('cwebp', 'Install it with: brew install webp');

const hasWebpMux = (() => {
  try {
    execFileSync('which', ['webpmux'], { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
})();

// ─────────────────────────────────────────────────────────────────────────────
// SVG helpers
// ─────────────────────────────────────────────────────────────────────────────

function readSvgSize(svgText) {
  const viewBox = /viewBox\s*=\s*["']([^"']+)["']/i.exec(svgText);
  if (!viewBox) fail('SVG has no viewBox; cannot determine natural size.');
  const parts = viewBox[1].trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    fail(`Invalid viewBox: "${viewBox[1]}"`);
  }
  const [minX, minY, vbWidth, vbHeight] = parts;
  if (vbWidth <= 0 || vbHeight <= 0) fail(`Invalid viewBox size: "${viewBox[1]}"`);
  return {
    minX,
    minY,
    width: Math.max(1, Math.round(vbWidth)),
    height: Math.max(1, Math.round(vbHeight)),
    vbWidth,
    vbHeight,
  };
}

/**
 * Parse one atlas entry out of lib/botanical/spriteAtlas.ts.
 * The file is a TS module, so instead of importing it we brace-match the
 * requested plant object and JSON-parse its (quoted, comma-clean) body.
 */
function readPlantAtlas(plantId) {
  const atlasFile = join(REPO_ROOT, 'lib', 'botanical', 'spriteAtlas.ts');
  if (!existsSync(atlasFile)) {
    fail(`Cannot find ${atlasFile}. Pass --atlas <json> or run from a project checkout.`);
  }
  const text = readFileSync(atlasFile, 'utf8');

  const bakedIndex = text.indexOf('HERO_BAKED_ATLASES');
  const plantPattern = new RegExp(`"${escapeRegExp(plantId)}"\\s*:\\s*\\{`);
  const scoped = text.slice(Math.max(0, bakedIndex));
  const scopedStart = scoped.search(plantPattern);
  if (scopedStart < 0) fail(`Plant "${plantId}" not found in lib/botanical/spriteAtlas.ts.`);
  const start = Math.max(0, bakedIndex) + scopedStart;

  const spritesKey = text.indexOf('"sprites"', start);
  if (spritesKey < 0) fail(`Plant "${plantId}" has no "sprites" map.`);

  const blockStart = text.indexOf('{', spritesKey);
  let depth = 0;
  let blockEnd = -1;
  for (let i = blockStart; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        blockEnd = i;
        break;
      }
    }
  }
  if (blockEnd < 0) fail('Unbalanced sprite atlas braces.');

  const head = text.slice(start, spritesKey);
  const width = Number(/"width"\s*:\s*(\d+)/.exec(head)?.[1]);
  const height = Number(/"height"\s*:\s*(\d+)/.exec(head)?.[1]);
  const logicalWidth = Number(/"logicalWidth"\s*:\s*([\d.]+)/.exec(head)?.[1]) || null;
  const logicalHeight = Number(/"logicalHeight"\s*:\s*([\d.]+)/.exec(head)?.[1]) || null;
  const src = /"src"\s*:\s*"([^"]+)"/.exec(head)?.[1] ?? null;

  if (!width || !height) fail(`Plant "${plantId}" is missing width/height.`);

  const sprites = toJson(text.slice(blockStart, blockEnd + 1));
  return { width, height, logicalWidth, logicalHeight, src, sprites };
}

function readAtlasJson(file) {
  const data = JSON.parse(readFileSync(resolve(file), 'utf8'));
  const width = Number(data.width);
  const height = Number(data.height);
  if (!width || !height || !data.sprites) {
    fail('Atlas JSON must contain { width, height, sprites }.');
  }
  return {
    width,
    height,
    logicalWidth: Number(data.logicalWidth) || null,
    logicalHeight: Number(data.logicalHeight) || null,
    src: data.src ?? null,
    sprites: data.sprites,
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Convert a JS object literal (unquoted keys + trailing commas) to JSON. */
function toJson(objectLiteral) {
  const json = objectLiteral
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(json);
}

function run(command, commandArgs, description) {
  try {
    execFileSync(command, commandArgs, { stdio: 'pipe' });
  } catch (error) {
    const stderr = error.stderr?.toString().trim();
    fail(`${description} failed${stderr ? `:\n${stderr}` : '.'}`);
  }
}

function tryRun(command, commandArgs) {
  try {
    execFileSync(command, commandArgs, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Read a P7 PAM (RGB_ALPHA) produced by `dwebp -pam`. PAM has a trivial header,
 * which keeps the cell-by-cell verification dependency-free.
 */
function readPam(file) {
  const buffer = readFileSync(file);
  const headerMarker = buffer.indexOf('ENDHDR');
  if (headerMarker < 0) fail(`Invalid PAM header in ${file}`);
  const dataStart = buffer.indexOf('\n', headerMarker) + 1;
  const header = buffer.subarray(0, dataStart).toString('ascii');
  const width = Number(/WIDTH\s+(\d+)/.exec(header)?.[1]);
  const height = Number(/HEIGHT\s+(\d+)/.exec(header)?.[1]);
  const depth = Number(/DEPTH\s+(\d+)/.exec(header)?.[1]);
  if (!width || !height || depth !== 4) {
    fail(`Unsupported PAM (${width}x${height}, depth ${depth}) in ${file}`);
  }
  const expectedBytes = width * height * 4;
  const data = buffer.subarray(dataStart, dataStart + expectedBytes);
  if (data.length !== expectedBytes) fail(`Truncated PAM data in ${file}`);
  return { width, height, data };
}

/**
 * Decode the encoded atlas and compare every sprite cell against the composed
 * reference render. This catches packing regressions, wrong input modes and
 * truncated/corrupt encodes before they can reach the browser. Without it a
 * flat illustration at an atlas URL still "looks like a valid WebP".
 */
function verifyEncodedAtlas(expectedPng, actualWebp, atlas, workDir) {
  requireTool('dwebp', 'Install it with: brew install webp');

  const expectedWebp = join(workDir, 'expected.webp');
  const expectedPam = join(workDir, 'expected.pam');
  const actualPam = join(workDir, 'actual.pam');
  run(
    'cwebp',
    ['-lossless', '-quiet', expectedPng, '-o', expectedWebp],
    'Reference atlas encoding'
  );
  run('dwebp', [expectedWebp, '-pam', '-o', expectedPam], 'Reference atlas decoding');
  run('dwebp', [actualWebp, '-pam', '-o', actualPam], 'Output atlas decoding');

  const expected = readPam(expectedPam);
  const actual = readPam(actualPam);
  if (expected.width !== actual.width || expected.height !== actual.height) {
    fail(
      `Decoded atlas is ${actual.width}x${actual.height}, ` +
        `expected ${expected.width}x${expected.height}.`
    );
  }

  const failures = [];
  let verified = 0;
  for (const [name, frame] of Object.entries(atlas.sprites)) {
    let significant = 0;
    let compared = 0;
    let expectedAlpha = 0;
    let actualAlpha = 0;

    for (let y = frame.ay; y < frame.ay + frame.ah; y++) {
      for (let x = frame.ax; x < frame.ax + frame.aw; x++) {
        const i = (y * expected.width + x) * 4;
        const ea = expected.data[i + 3];
        const aa = actual.data[i + 3];
        if (ea > 16) expectedAlpha++;
        if (aa > 16) actualAlpha++;
        if (ea <= 16 && aa <= 16) continue;
        compared++;
        const dr = Math.abs(expected.data[i] - actual.data[i]);
        const dg = Math.abs(expected.data[i + 1] - actual.data[i + 1]);
        const db = Math.abs(expected.data[i + 2] - actual.data[i + 2]);
        if (Math.abs(ea - aa) > 80 || Math.max(dr, dg, db) > 110) significant++;
      }
    }

    const coverageDelta =
      expectedAlpha === 0
        ? actualAlpha === 0
          ? 0
          : 1
        : Math.abs(expectedAlpha - actualAlpha) / expectedAlpha;
    const mismatch = compared === 0 ? 0 : significant / compared;

    if (coverageDelta > 0.25 || mismatch > 0.05) {
      failures.push(
        `${name} (coverage Δ${Math.round(coverageDelta * 100)}%, ` +
          `mismatch ${(mismatch * 100).toFixed(1)}%)`
      );
    } else {
      verified++;
    }
  }

  if (failures.length > 0) {
    fail(
      `Encoded atlas does not match the packed sprites: ${failures.join(', ')}. ` +
        'This is the flat-image/corrupt-atlas failure mode.'
    );
  }
  console.log(`      Cells verified: ${verified}/${Object.keys(atlas.sprites).length}`);
}

function getWebpDimensions(file) {
  if (!hasWebpMux) return null;
  try {
    const info = execFileSync('webpmux', ['-info', file], { stdio: 'pipe' }).toString();
    const match = /Canvas size:\s*(\d+)\s*x\s*(\d+)/.exec(info);
    return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
  } catch {
    return null;
  }
}

function bytes(file) {
  try {
    return readFileSync(file).length;
  } catch {
    return 0;
  }
}

function pretty(n) {
  return `${n.toLocaleString('en-US')} B`;
}

/**
 * `public/` is served with `Cache-Control: immutable`, so a changed file keeps
 * serving its old bytes forever when the URL stays the same. Generated atlas
 * names therefore carry a content hash, and any source reference is rewritten
 * so the app (and its preload hints) point at the new URL automatically.
 */
function pruneHashedVariants(file, base, extension) {
  const dir = dirname(file);
  const keep = basename(file);
  const pattern = new RegExp(
    `^${escapeRegExp(base)}\\.[0-9a-f]{8}${escapeRegExp(extension)}$`
  );
  for (const entry of readdirSync(dir)) {
    if (entry === keep || !pattern.test(entry)) continue;
    rmSync(join(dir, entry), { force: true });
    console.log(`      Removed stale atlas: ${entry}`);
  }
}

function updateAssetReferences(oldSrc, newSrc) {
  if (oldSrc === newSrc) return [];
  const roots = ['app', 'lib', 'components'].map((dir) => join(REPO_ROOT, dir));
  const extensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css']);
  const changed = [];

  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      if (entry === 'node_modules' || entry.startsWith('.')) continue;
      const fullPath = join(dir, entry);
      const stats = statSync(fullPath);
      if (stats.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!extensions.has(extname(fullPath))) continue;
      const text = readFileSync(fullPath, 'utf8');
      if (!text.includes(oldSrc)) continue;
      writeFileSync(fullPath, text.split(oldSrc).join(newSrc));
      changed.push(relative(REPO_ROOT, fullPath));
    }
  };

  for (const root of roots) {
    if (existsSync(root)) walk(root);
  }
  return changed;
}

// ─────────────────────────────────────────────────────────────────────────────
// Build
// ─────────────────────────────────────────────────────────────────────────────

const tempDir = mkdtempSync(join(tmpdir(), 'svg-to-webp-'));
const cleanup = () => {
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
};
process.on('exit', cleanup);

const svgText = readFileSync(absInput, 'utf8');
const svgSize = readSvgSize(svgText);

// Optional SVGO pass. Kept opt-in because aggressive optimization can corrupt
// filter/mask-heavy design-tool exports (those exports depend on generated IDs).
let sourceSvg = absInput;
if (opts.optimize) {
  const optimized = join(tempDir, `${basename(absInput)}.optimized.svg`);
  if (tryRun('npx', ['svgo', absInput, '-o', optimized])) {
    sourceSvg = optimized;
  } else {
    console.warn('  ! SVGO not available, continuing with the original SVG.');
  }
}

// The atlas sprite coordinates are expressed in the SVG viewBox unit space.
// Render the flat SVG at its natural size so 1 viewBox unit == 1 pixel.
let flatWidth;
let flatHeight;

if (atlasMode) {
  if (opts.width || opts.height) {
    console.warn(
      '  ! --width/--height are ignored in atlas mode: the atlas metadata is ' +
        'expressed in the SVG viewBox coordinate space.'
    );
  }
  // Sprite frames live in the atlas's logical coordinate space. Normalise the
  // SVG to that space so re-exported artwork with a bigger/scaled artboard
  // still samples the same pixels. (A naive natural-size render of a 1.49x
  // export shifts every sprite and produces floating flower fragments.)
  if (atlas.logicalWidth && atlas.logicalHeight) {
    const scale = svgSize.vbHeight / atlas.logicalHeight;
    flatWidth = Math.max(1, Math.round(svgSize.vbWidth / scale));
    flatHeight = Math.max(1, Math.round(atlas.logicalHeight));
    if (Math.abs(scale - 1) > 0.001) {
      console.log(
        `   Normalising SVG scale ${scale.toFixed(3)}x -> ${flatWidth}x${flatHeight} ` +
          `(logical ${atlas.logicalWidth}x${atlas.logicalHeight})`
      );
    }
  } else {
    flatWidth = svgSize.width;
    flatHeight = svgSize.height;
  }
} else if (opts.width && opts.height) {
  flatWidth = opts.width;
  flatHeight = opts.height;
} else if (opts.width) {
  flatWidth = opts.width;
  flatHeight = Math.max(
    1,
    Math.round((opts.width * svgSize.vbHeight) / svgSize.vbWidth)
  );
} else if (opts.height) {
  flatHeight = opts.height;
  flatWidth = Math.max(
    1,
    Math.round((opts.height * svgSize.vbWidth) / svgSize.vbHeight)
  );
} else {
  flatWidth = svgSize.width;
  flatHeight = svgSize.height;
}

const flatPng = join(tempDir, 'flat.png');
console.log(
  `[1/5] Rasterizing ${basename(absInput)} at ${flatWidth}x${flatHeight}...`
);
run(
  'rsvg-convert',
  ['-w', String(flatWidth), '-h', String(flatHeight), sourceSvg, '-o', flatPng],
  'SVG rasterization'
);

let rasterPng = flatPng;
let outputWidth = flatWidth;
let outputHeight = flatHeight;
let spriteCount = 0;

if (atlasMode) {
  const sprites = Object.entries(atlas.sprites);
  spriteCount = sprites.length;
  outputWidth = atlas.width;
  outputHeight = atlas.height;

  console.log(
    `[2/5] Packing ${spriteCount} sprites into a ${outputWidth}x${outputHeight} atlas...`
  );

  const flatBase64 = readFileSync(flatPng).toString('base64');
  // Place the raster inside its original viewBox coordinate box so sprite
  // coordinates work even for viewBoxes with a non-zero min-x/min-y. Keep the
  // pixel dimensions (not fractional viewBox units) so compositing stays 1:1
  // and does not introduce resampling noise that inflates the WebP.
  const defs = [
    `<image id="flat" x="${svgSize.minX}" y="${svgSize.minY}" ` +
      `width="${flatWidth}" height="${flatHeight}" ` +
      `xlink:href="data:image/png;base64,${flatBase64}"/>`,
  ];
  const body = [];

  for (let i = 0; i < sprites.length; i++) {
    const [name, frame] = sprites[i];
    const { ax, ay, aw, ah, svgX, svgY } = frame;
    for (const key of ['ax', 'ay', 'aw', 'ah', 'svgX', 'svgY']) {
      if (!Number.isFinite(Number(frame[key]))) {
        fail(`Sprite "${name}" is missing a numeric "${key}".`);
      }
    }
    defs.push(
      `<clipPath id="clip${i}"><rect x="${ax}" y="${ay}" width="${aw}" height="${ah}"/></clipPath>`
    );
    body.push(
      `<g clip-path="url(#clip${i})">` +
        `<use xlink:href="#flat" transform="translate(${ax - svgX} ${ay - svgY})"/>` +
        `</g>`
    );
  }

  const atlasSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
      `width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${outputWidth} ${outputHeight}">`,
    `<defs>${defs.join('')}</defs>`,
    body.join(''),
    `</svg>`,
  ].join('\n');

  const atlasSvgFile = join(tempDir, 'atlas.svg');
  writeFileSync(atlasSvgFile, atlasSvg);

  rasterPng = join(tempDir, 'atlas.png');
  console.log(`[3/5] Rasterizing packed atlas at ${outputWidth}x${outputHeight}...`);
  run(
    'rsvg-convert',
    ['-w', String(outputWidth), '-h', String(outputHeight), atlasSvgFile, '-o', rasterPng],
    'Atlas rasterization'
  );
} else {
  console.log('[2/5] Flat mode: no sprite atlas metadata supplied.');
  console.log('[3/5] Skipping atlas packing.');
}

const previousBytes = bytes(absOutput);

console.log(
  `[4/5] Encoding WebP (quality=${opts.quality}, preset=${opts.preset}` +
    `${opts.lossless ? ', lossless' : ''})...`
);

const cwebpArgs = ['-q', String(opts.quality), '-m', '6', '-mt'];
if (opts.preset && opts.preset !== 'default') cwebpArgs.push('-preset', opts.preset);
if (opts.lossless) cwebpArgs.push('-lossless');
// Keep sprite edges crisp while letting cwebp discard RGB data under fully
// transparent pixels (do NOT pass -exact: it preserves that unused data and
// inflates the atlas by ~10-15%).
if (!opts.lossless) cwebpArgs.push('-alpha_q', '100', '-alpha_filter', 'best');
const encodedWebp = join(tempDir, 'output.webp');
cwebpArgs.push(rasterPng, '-o', encodedWebp);

run('cwebp', cwebpArgs, 'WebP encoding');

// In atlas mode the runtime imports an exact URL from spriteAtlas.ts. Give the
// file a content hash so browsers treat every content change as a new asset
// (public files are cached as immutable) and rewrite the referencing files.
let outputSrc = atlas?.src ?? null;
if (atlasMode && atlas?.src && !explicitOutput) {
  const currentSrcPath = resolve(REPO_ROOT, 'public', atlas.src.replace(/^\//, ''));
  const extension = extname(currentSrcPath) || '.webp';
  const base = basename(currentSrcPath, extension).replace(/\.[0-9a-f]{8}$/, '');
  const hash = createHash('sha256').update(readFileSync(encodedWebp)).digest('hex').slice(0, 8);
  const hashedPath = join(dirname(currentSrcPath), `${base}.${hash}${extension}`);
  const newSrc = `/${relative(join(REPO_ROOT, 'public'), hashedPath).split(sep).join('/')}`;

  copyFileSync(encodedWebp, hashedPath);
  absOutput = hashedPath;
  outputSrc = newSrc;
  console.log(`      Cache-busted URL: ${newSrc}`);
  pruneHashedVariants(hashedPath, base, extension);

  if (newSrc !== atlas.src) {
    const changed = updateAssetReferences(atlas.src, newSrc);
    if (changed.length) {
      console.log(`      Updated references: ${changed.join(', ')}`);
    }
  }
} else {
  copyFileSync(encodedWebp, absOutput);
}

if (opts.keepPng) {
  const kept = absOutput.replace(/\.webp$/i, '.png');
  writeFileSync(kept, readFileSync(rasterPng));
  console.log(`      Preview PNG kept at ${kept}`);
}

// Remember which source produced this atlas. `hero:prepare` compares the
// recorded hash with the current SVG and re-bakes automatically when the
// artwork is replaced, so a dropped-in export can never silently keep the old
// atlas (and its old URL) alive.
if (atlasMode) {
  const manifestFile = join(REPO_ROOT, 'scripts', 'hero-atlas-manifest.json');
  let manifest = {};
  try {
    manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  } catch {
    /* first run */
  }
  const heroDir = join(REPO_ROOT, 'public', 'assets', 'images', 'hero');
  const sourceKey = relative(heroDir, absInput).split(sep).join('/');
  manifest[sourceKey] = {
    plant: opts.plant ?? null,
    sourceHash: createHash('sha256').update(readFileSync(absInput)).digest('hex'),
    atlas: outputSrc ?? atlas?.src ?? null,
  };
  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))
  );
  writeFileSync(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`      Source manifest: ${relative(REPO_ROOT, manifestFile)}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Report / verify
// ─────────────────────────────────────────────────────────────────────────────

const dims = getWebpDimensions(absOutput);
if (dims && (dims.width !== outputWidth || dims.height !== outputHeight)) {
  fail(
    `Output dimension mismatch: expected ${outputWidth}x${outputHeight}, ` +
      `got ${dims.width}x${dims.height}.`
  );
}

console.log('[5/5] Verifying output...');
if (atlas) {
  verifyEncodedAtlas(rasterPng, absOutput, atlas, tempDir);

  // Every sprite destination rect must stay inside the SVG coordinate space the
  // rig uses. A sprite whose source rect lies outside the flat render would be
  // silently blank at runtime, so surface it here.
  const flatMinX = svgSize.minX;
  const flatMinY = svgSize.minY;
  const flatMaxX = svgSize.minX + svgSize.vbWidth;
  const flatMaxY = svgSize.minY + svgSize.vbHeight;
  const outside = [];
  for (const [name, f] of Object.entries(atlas.sprites)) {
    const epsilon = 0.5;
    if (
      f.svgX < flatMinX - epsilon ||
      f.svgY < flatMinY - epsilon ||
      f.svgX + f.svgW > flatMaxX + epsilon ||
      f.svgY + f.svgH > flatMaxY + epsilon
    ) {
      outside.push(name);
    }
  }
  if (outside.length) {
    console.warn(
      `  ! ${outside.length} sprite(s) extend past the flat SVG bounds ` +
        `(${flatWidth}x${flatHeight}): ${outside.join(', ')}. ` +
        'Their overflow is transparent (usually the SVG artboard is cropped).'
    );
  }
}

const outBytes = bytes(absOutput);
console.log('\n✅ Done');
console.log(`   Output:     ${absOutput}`);
console.log(`   Dimensions: ${outputWidth}x${outputHeight}${dims ? ' (verified)' : ''}`);
console.log(`   Size:       ${pretty(outBytes)}`);
if (atlas) {
  console.log(`   Sprites:    ${spriteCount} packed`);
  if (outputSrc) console.log(`   Atlas src:  ${outputSrc}`);
}
if (previousBytes) console.log(`   Previous:   ${pretty(previousBytes)}`);

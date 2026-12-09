#!/usr/bin/env node
/**
 * Pre-renders every routine line for each available voice.
 *
 * Usage:
 *   pnpm voice:generate               # renders missing clips for every voice
 *   pnpm voice:generate --force       # re-renders everything
 *   pnpm voice:generate --voice=jorge # only one voice
 *   pnpm voice:check                  # fails when a clip is missing
 *
 * Providers (in order):
 *   - Azure Speech when AZURE_SPEECH_KEY + AZURE_SPEECH_REGION are set.
 *   - The `edge-tts` CLI otherwise (EDGE_TTS_BIN overrides the binary path).
 *
 * Node is expected to run this file directly; types are stripped natively.
 */

import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import {
  COMPLETION_SPEECH,
  COUNTDOWN_SECONDS,
  SQUARE_BREATHING_INTRO,
  SQUARE_BREATHING_PHASES,
  VOICE_DEMO_TEXT,
  exerciseSpeech,
  getWarmupDetail,
  restSpeech,
  warmupSpeech,
} from '../lib/routine-speech.ts';
import {
  clipHash,
  normalizeSpeechText,
  type VoiceId,
} from '../lib/voice-clips.ts';

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const CLIP_ROOT = path.join(ROOT, 'public/assets/audios/voces');
const MANIFEST_PATH = path.join(CLIP_ROOT, 'manifest.json');
const RATE = '+8%';
const BITRATE = '32k';

const VOICES: Record<VoiceId, { azure: string; style?: string }> = {
  dalia: { azure: 'es-MX-DaliaNeural' },
  jorge: { azure: 'es-MX-JorgeNeural' },
};

interface RoutineExercise {
  exerciseId: string;
  title?: string;
  description?: string;
  duration: number;
  rest: number;
  sets?: number;
}

interface Routine {
  slug: string;
  warmup_text?: string;
  exercises: RoutineExercise[];
}

interface ExerciseDetail {
  id: string;
  name: string;
  desc: string;
}

interface FlatExercise {
  title: string;
  description: string;
  rest: number;
}

function parseArgs(argv: string[]) {
  const named = new Map(
    argv
      .filter((argument) => argument.startsWith('--') && argument.includes('='))
      .map((argument) => {
        const [key, ...rest] = argument.slice(2).split('=');
        return [key, rest.join('=')] as const;
      }),
  );

  const requested = named.get('voice');
  const voices = (
    requested
      ? requested.split(',').map((voice) => voice.trim())
      : (Object.keys(VOICES) as VoiceId[])
  ).filter((voice): voice is VoiceId => voice in VOICES);

  if (requested && voices.length !== requested.split(',').length) {
    throw new Error(`Unknown voice in --voice=${requested}`);
  }

  return {
    check: argv.includes('--check'),
    force: argv.includes('--force'),
    voices,
  };
}

function expandRoutine(routine: Routine, details: Map<string, ExerciseDetail>): FlatExercise[] {
  const flat: FlatExercise[] = [];

  for (const exercise of routine.exercises) {
    const detail = details.get(exercise.exerciseId);
    const sets = exercise.sets || 1;
    const baseTitle = exercise.title || detail?.name || 'Ejercicio';
    const baseDescription = exercise.description || detail?.desc || '';

    for (let setIndex = 0; setIndex < sets; setIndex += 1) {
      flat.push({
        title: sets > 1 ? `${baseTitle} (Serie ${setIndex + 1}/${sets})` : baseTitle,
        description: baseDescription,
        rest: exercise.rest,
      });
    }
  }

  return flat;
}

/** Every string the routine player can speak, exactly as it composes it. */
async function buildInventory(): Promise<string[]> {
  const [routinesRaw, exercisesRaw] = await Promise.all([
    readFile(path.join(ROOT, 'public/data/rutina.json'), 'utf8'),
    readFile(path.join(ROOT, 'public/data/ejercicios.json'), 'utf8'),
  ]);

  const routines = (JSON.parse(routinesRaw) as { rutinas: Routine[] }).rutinas;
  const exercises = (
    JSON.parse(exercisesRaw) as { exercises: Array<ExerciseDetail & { id: string }> }
  ).exercises;
  const details = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  const texts = new Set<string>();

  for (const routine of routines) {
    const flat = expandRoutine(routine, details);

    flat.forEach((exercise, index) => {
      texts.add(exerciseSpeech(index, exercise.title, exercise.description));
      texts.add(restSpeech(exercise.rest, flat[index + 1]?.title));
    });

    texts.add(warmupSpeech(getWarmupDetail(routine)));
  }

  texts.add(COMPLETION_SPEECH);
  texts.add(SQUARE_BREATHING_INTRO);
  SQUARE_BREATHING_PHASES.forEach((phrase) => texts.add(phrase));
  COUNTDOWN_SECONDS.forEach((second) => texts.add(second));
  texts.add(VOICE_DEMO_TEXT);

  return [...texts].map(normalizeSpeechText).sort();
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

async function synthesizeWithAzure(text: string, voice: VoiceId, target: string) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) throw new Error('Azure credentials are not configured');

  const style = VOICES[voice].style;
  const inner = style
    ? `<mstts:express-as style="${style}" styledegree="1.2"><prosody rate="${RATE}">${escapeXml(text)}</prosody></mstts:express-as>`
    : `<prosody rate="${RATE}">${escapeXml(text)}</prosody>`;

  const ssml =
    `<speak version="1.0" xml:lang="es-MX" ` +
    `xmlns="http://www.w3.org/2001/10/synthesis" ` +
    `xmlns:mstts="http://www.w3.org/2001/mstts">` +
    `<voice name="${VOICES[voice].azure}">${inner}</voice></speak>`;

  const response = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'vitalia-voice-generator',
      },
      body: ssml,
    },
  );

  if (!response.ok) {
    throw new Error(`Azure ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(target, buffer);
}

async function synthesizeWithEdge(text: string, voice: VoiceId, target: string) {
  const binary = process.env.EDGE_TTS_BIN || 'edge-tts';
  await run(binary, [
    '--voice',
    VOICES[voice].azure,
    `--rate=${RATE}`,
    '--text',
    text,
    '--write-media',
    target,
  ]);
}

async function compress(target: string) {
  if (process.env.VOICE_NO_COMPRESS === '1') return;

  const binary = process.env.FFMPEG_BIN || 'ffmpeg';
  const temporary = `${target}.tmp.mp3`;
  try {
    await run(binary, [
      '-y',
      '-loglevel',
      'error',
      '-i',
      target,
      '-ac',
      '1',
      '-ar',
      '24000',
      '-b:a',
      BITRATE,
      temporary,
    ]);
    await rm(target);
    await writeFile(target, await readFile(temporary));
    await rm(temporary);
  } catch (error) {
    await rm(temporary, { force: true });
    console.warn(`  ! ffmpeg skipped for ${path.basename(target)}: ${(error as Error).message}`);
  }
}

async function synthesize(text: string, voice: VoiceId, target: string) {
  const useAzure = Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);

  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      if (useAzure) await synthesizeWithAzure(text, voice, target);
      else await synthesizeWithEdge(text, voice, target);
      await compress(target);
      return;
    } catch (error) {
      lastError = error;
      await rm(target, { force: true });
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }

  throw new Error(
    `Could not render "${text.slice(0, 40)}…" (${voice}): ${(lastError as Error).message}`,
  );
}

async function exists(file: string) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const { check, force, voices } = parseArgs(process.argv.slice(2));
  const texts = await buildInventory();

  const hashes = new Map<string, string>();
  for (const text of texts) {
    const hash = clipHash(text);
    const previous = hashes.get(hash);
    if (previous && previous !== text) {
      throw new Error(`Hash collision between "${previous}" and "${text}"`);
    }
    hashes.set(hash, text);
  }

  console.log(`${texts.length} unique lines · ${voices.join(', ')}`);

  if (check) {
    const missing: string[] = [];
    for (const voice of voices) {
      for (const text of texts) {
        if (!(await exists(path.join(CLIP_ROOT, voice, `${clipHash(text)}.mp3`)))) {
          missing.push(`${voice}: ${text.slice(0, 60)}`);
        }
      }
    }

    if (missing.length > 0) {
      console.error(`\n${missing.length} missing clips:\n${missing.slice(0, 20).join('\n')}`);
      if (missing.length > 20) console.error(`…and ${missing.length - 20} more`);
      process.exitCode = 1;
      return;
    }
    console.log('All clips are present.');
    return;
  }

  let rendered = 0;
  let skipped = 0;
  const queue: Array<{ voice: VoiceId; text: string; target: string }> = [];

  for (const voice of voices) {
    const directory = path.join(CLIP_ROOT, voice);
    await mkdir(directory, { recursive: true });

    for (const text of texts) {
      const target = path.join(directory, `${clipHash(text)}.mp3`);
      if (!force && (await exists(target))) {
        skipped += 1;
        continue;
      }
      queue.push({ voice, text, target });
    }
  }

  const concurrency = Number(process.env.VOICE_CONCURRENCY || 4);
  let cursor = 0;

  async function worker() {
    while (cursor < queue.length) {
      const item = queue[cursor];
      cursor += 1;
      await synthesize(item.text, item.voice, item.target);
      rendered += 1;
      if (rendered % 20 === 0) console.log(`  ${rendered}/${queue.length} rendered`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));

  await writeFile(
    MANIFEST_PATH,
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        rate: RATE,
        bitrate: BITRATE,
        voices: Object.fromEntries(
          Object.entries(VOICES).map(([id, config]) => [id, config.azure]),
        ),
        clips: Object.fromEntries(hashes),
      },
      null,
      2,
    )}\n`,
  );

  console.log(`Done. ${rendered} rendered, ${skipped} already present.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

/**
 * Single source of truth for everything the routine trainer says out loud.
 *
 * The same helpers are used by the runtime (`RoutinePlayer`, `SquareBreathing`)
 * and by `scripts/generate-routine-voices.ts`, which pre-renders every line for
 * each available voice. If a new phrase is added here, run
 * `pnpm voice:generate` so the audio inventory stays complete.
 */

export const REST_PHRASES = [
  '¡Vas muy bien! Respira profundo.',
  'Excelente trabajo. Recupera el aliento.',
  '¡Sigue así! Ya falta menos.',
  'Tómate un momento. Lo estás haciendo genial.',
  'Respira… inhala… exhala…',
  '¡Increíble esfuerzo! Prepárate para lo que sigue.',
];

export const EXERCISE_INTROS = [
  'Vamos con:',
  'Ahora:',
  'Siguiente ejercicio:',
  'Continuamos con:',
  '¡Vamos!',
];

/** Numbers announced during the final seconds of a countdown. */
export const COUNTDOWN_SECONDS = ['3', '2', '1'];

export const COMPLETION_SPEECH =
  '¡Rutina completada! Excelente trabajo. Tómate un momento para hidratarte y relajarte.';

export const WARMUP_LEAD = '¿Preparado?';

export const SQUARE_BREATHING_INTRO = 'Respiración cuadrada, sigue el ritmo.';

export const SQUARE_BREATHING_PHASES = [
  'Inhala…',
  'Sostiene el aire…',
  'Exhala lentamente…',
  'Sostiene…',
];

/** Played from the settings screen to audition the selected voice. */
export const VOICE_DEMO_TEXT =
  'Hola. Vamos a empezar la rutina. Respira profundo y prepárate para dar lo mejor de ti.';

export function getWarmupDetail(routine: {
  slug?: string;
  warmup_text?: string;
}): string {
  if (routine.warmup_text) return routine.warmup_text;
  const slug = routine.slug || '';
  if (slug.includes('yoga')) {
    return 'Cierra los ojos, respira profundo tres veces y permite que tu cuerpo se relaje.';
  }
  if (slug.includes('hiit') || slug.includes('cardio')) {
    return 'Activa tu core, haz algunas rotaciones de cadera y prepárate para darlo todo.';
  }
  if (slug.includes('fuerza') || slug.includes('cuerpo-completo')) {
    return 'Haz rotaciones de hombros y muñecas. Activa tu cuerpo con un trote suave en el lugar.';
  }
  if (slug.includes('espalda') || slug.includes('postura')) {
    return 'Estira los brazos y haz unas suaves rotaciones de cuello para liberar tensión.';
  }
  return 'Respira profundo, prepara tu espacio y concéntrate en tu cuerpo.';
}

export function exerciseSpeech(
  index: number,
  title: string,
  description: string,
): string {
  const intro = EXERCISE_INTROS[index % EXERCISE_INTROS.length];
  const prefix = index === 0 ? 'Empezamos la rutina. ' : '';
  return `${prefix}${intro} ${title}. ${description}`;
}

export function restSpeech(restSeconds: number, nextTitle?: string): string {
  let message = `Descanso. ${restSeconds} segundos.`;
  if (nextTitle) message += ` Prepárate para: ${nextTitle}.`;
  return message;
}

export function warmupSpeech(detail: string): string {
  return `${WARMUP_LEAD} ${detail}`;
}

import type {
  DietaItem,
  LecturaItem,
  MeditacionItem,
  MoodValue,
  RutinaItem,
  UserProfileData,
} from './types';

/**
 * Deterministic daily pick from a pool based on day of the year.
 */
export function getDailyPick<T>(pool: T[], offset = 0): T | null {
  if (!pool.length) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
  return pool[(dayOfYear + offset) % pool.length];
}

export function getTimeGreeting(name: string): string {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return `Buenos días, ${name}`;
  if (h >= 12 && h < 19) return `Buenas tardes, ${name}`;
  return `Buenas noches, ${name}`;
}

export function stripHtml(html?: string, maxLength = 135): string {
  if (!html) return '';
  const clean = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}

export function normalizeImageUrl(raw?: string): string {
  if (!raw) return '';
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  return `/${raw.replace(/^\.\.\//, '')}`;
}

/**
 * Curated daily reflections in neutral Spanish (recovered from legacy catalog + current).
 */
const REFLECTIONS = [
  'No todo pensamiento merece atención; elige cuáles alimentar conscientemente.',
  'Descansar también es avanzar, aunque no produzca resultados visibles hoy.',
  'Escucha tu cuerpo: el cansancio también es una forma de información.',
  'Respira profundo antes de responder; ese segundo puede cambiar toda la conversación.',
  'Cambia el juicio por curiosidad y la ansiedad baja de volumen.',
  'Pequeños hábitos diarios moldean más tu vida que grandes decisiones aisladas.',
  'Hacer pausas conscientes previene errores que el apuro fabrica.',
  'Tu valor no se mide por productividad constante.',
  'El progreso real suele ser silencioso.',
  'La calma se construye, no aparece de golpe.',
  'Sentirte suficiente no depende de cumplirlo todo.',
  'Ser constante importa más que estar con motivación.',
  'Avanzar lento también es avanzar.',
  'El autocuidado empieza por escucharte sin interrumpirte.',
  'Aceptar tus límites libera energía para lo esencial.',
  'Respirar lento le enseña calma al sistema nervioso.',
  'La autocompasión sostiene los hábitos a largo plazo.',
  'No confundas urgencia con importancia.',
  'Hacer menos, pero con presencia, reduce la sobrecarga.',
  'Reconocer avances pequeños sostiene tu ritmo.',
];

export function getDailyReflection(): string {
  return getDailyPick(REFLECTIONS) ?? REFLECTIONS[0];
}

/**
 * Builds 3 achievable micro-actions tailored to the user's onboarding profile
 * (mobility/disability, goals, stress, sleep) and time of day.
 */
export function buildPersonalizedChecklist(profile?: UserProfileData | null): { id: string; text: string }[] {
  const hasMobilityConsideration =
    Boolean(profile?.disability) &&
    !['ninguna', 'no', 'sin limitaciones'].includes(profile?.disability?.toLowerCase().trim() ?? '');

  const goalsText = (profile?.objetivos ?? []).join(' ').toLowerCase();
  const wantsSleep =
    goalsText.includes('sueño') ||
    goalsText.includes('descanso') ||
    ['malo', 'muy malo', 'muy-malo', 'regular'].includes(profile?.sleepQuality?.toLowerCase() ?? '');
  const wantsCalm =
    goalsText.includes('estrés') ||
    goalsText.includes('ansiedad') ||
    ['alto', 'muy alto', 'muy-alto'].includes(profile?.stress?.toLowerCase() ?? '');

  const morningPool = hasMobilityConsideration
    ? [
        'Tomar un vaso de agua al despertar',
        'Hacer 3 minutos de movilidad suave sentado o de pie',
        'Exponerte a luz natural durante 5 minutos',
      ]
    : [
        'Tomar un vaso de agua al despertar',
        'Realizar 5 minutos de estiramientos suaves',
        'Desayunar sin pantallas al menos unos minutos',
      ];

  const middayPool = wantsCalm
    ? [
        'Hacer 3 respiraciones lentas antes de tu siguiente tarea',
        'Tomar una pausa de 2 minutos lejos de la pantalla',
        'Soltar hombros y mandíbula conscientemente',
      ]
    : [
        'Dar una pausa activa de 5 a 10 minutos',
        'Beber agua conscientemente a media tarde',
        'Revisar tu postura corporal y relajar el cuello',
      ];

  const eveningPool = wantsSleep
    ? [
        'Bajar el brillo de pantallas 30 minutos antes de dormir',
        'Tomar una infusión tibia sin cafeína',
        'Cerrar el día con 1 minuto de respiración tranquila',
      ]
    : [
        'Cerrar pendientes mentales anotando una idea para mañana',
        'Dedicar 5 minutos a una lectura o audio tranquilo',
        'Agradecer un momento sencillo de tu día',
      ];

  return [
    { id: 'morning', text: getDailyPick(morningPool) ?? morningPool[0] },
    { id: 'midday', text: getDailyPick(middayPool, 1) ?? middayPool[0] },
    { id: 'evening', text: getDailyPick(eveningPool, 2) ?? eveningPool[0] },
  ];
}

/**
 * Selects the most appropriate meditation for the user's current mood or time of day.
 */
export function getContextualMeditation(
  meditaciones: MeditacionItem[],
  mood: MoodValue | null,
): MeditacionItem | null {
  if (!meditaciones.length) return null;

  const byId = (id: string) => meditaciones.find((m) => m.id === id);

  if (mood === 'dificil') {
    return byId('ansiedad') ?? byId('express') ?? byId('paz') ?? meditaciones[0];
  }
  if (mood === 'baja_energia') {
    return byId('express') ?? byId('tension') ?? meditaciones[0];
  }

  const h = new Date().getHours();
  if (h >= 5 && h < 12) {
    return byId('matutina') ?? byId('empezar_positivo') ?? meditaciones[0];
  }
  if (h >= 12 && h < 19) {
    return byId('express') ?? byId('tension') ?? byId('ansiedad') ?? meditaciones[0];
  }
  return byId('dormir') ?? byId('paz') ?? meditaciones[0];
}

/**
 * Extracts a concrete meal/recipe suggestion from the user's recommended diet plan
 * based on the current time of day, so nutrition feels immediately actionable.
 */
export function getMealOfMoment(
  dietas: DietaItem[],
): {
  mealLabel: string;
  recipeTitle: string;
  recipeTime?: string;
  dietTitle: string;
  dietSlug: string;
} | null {
  const dailyDiet = getDailyPick(dietas);
  if (!dailyDiet) return null;

  const h = new Date().getHours();
  const targetSlot =
    h < 11 ? 'desayuno' : h < 16 ? 'almuerzo' : h < 19 ? 'snack' : 'cena';

  const schedule = dailyDiet.schedule ?? [];
  const matchingDay =
    schedule.find((s) => s.name.toLowerCase().includes(targetSlot)) ?? schedule[0];

  if (!matchingDay || !matchingDay.meals?.length) {
    return {
      mealLabel: 'Plan de alimentación',
      recipeTitle: dailyDiet.title,
      recipeTime: dailyDiet.duration,
      dietTitle: dailyDiet.title,
      dietSlug: dailyDiet.slug,
    };
  }

  const mealOption = matchingDay.meals[0];
  const recipeId = mealOption?.recipeIds?.[0];
  const localRecipe = dailyDiet.recipes?.find((r) => r.id === recipeId);

  return {
    mealLabel: matchingDay.name,
    recipeTitle: localRecipe?.title ?? localRecipe?.name ?? dailyDiet.title,
    recipeTime: localRecipe?.time ?? dailyDiet.duration,
    dietTitle: dailyDiet.title,
    dietSlug: dailyDiet.slug,
  };
}

export function getMinutesFromDuration(duration?: string): number {
  if (!duration) return 15;
  const match = duration.match(/\d+/);
  return match ? parseInt(match[0], 10) : 15;
}

export function pickGentlestRoutine(rutinas: RutinaItem[]): RutinaItem | null {
  if (!rutinas.length) return null;
  const sorted = [...rutinas].sort(
    (a, b) => getMinutesFromDuration(a.duration) - getMinutesFromDuration(b.duration),
  );
  return sorted[0];
}

export function getShortReading(lecturas: LecturaItem[]): LecturaItem | null {
  return getDailyPick(lecturas);
}

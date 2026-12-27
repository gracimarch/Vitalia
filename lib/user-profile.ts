/**
 * Shared user profile model, option catalogs and validation helpers.
 *
 * The registration flow (app/crear-cuenta) is the source of truth for the
 * option values stored in `users/{uid}`. Keeping the catalogs here lets the
 * profile settings page stay aligned with onboarding while also normalising
 * older documents that used slightly different field names.
 */

export interface ProfileOption {
  value: string;
  label: string;
  description?: string;
}

export interface ProfilePreferences {
  dailyReminder: boolean;
  reminderTime: string;
  breakfastTime: string;
  lunchTime: string;
  snackTime: string;
  dinnerTime: string;
  weeklySummary: boolean;
  personalizedTips: boolean;
  newsletter: boolean;
}

export const LEGAL_TERMS_VERSION = '2026-04-01';
export const LEGAL_PRIVACY_VERSION = '2026-04-01';

export interface UserProfile {
  email?: string;
  firstName?: string;
  lastName?: string;
  country?: string;
  age?: number;
  gender?: string;
  /** Structured mobility & accessibility profile (replaces binary `disability`). */
  mobilityNeeds?: string[];
  physicalActivity?: string;
  sessionDurationPref?: string;
  workoutEnvironment?: string[];
  /** Structured nutrition profile (replaces binary `diet` and `restrictions`). */
  dietType?: string;
  dietaryRestrictions?: string[];
  otherRestriction?: string;
  objetivos?: string[];
  obstaculos?: string[];
  /** Graduated stress & emotional wellbeing. */
  stressLevel?: string;
  energyLevel?: string;
  peakMoment?: string;
  sleepChallenges?: string[];
  meditationExperience?: string;
  emotionalNeeds?: string[];
  contentInterests?: string[];
  /**
   * Canonical IDs from `LIFESTYLE_TAG_OPTIONS`. Older documents using the
   * retired `spiritual`, `sustainable` or label values are normalized on read.
   */
  lifestyleTags?: string[];
  cookingTimePref?: string;
  plan?: string;
  preferences?: Partial<ProfilePreferences>;
  /** Legal consent metadata recorded at account/profile creation. */
  termsAccepted?: boolean;
  termsAcceptedAt?: unknown;
  termsVersion?: string;
  privacyVersion?: string;
  authProvider?: string;
  /** Legacy fields kept for backward compatibility with older documents. */
  disability?: string;
  diet?: string;
  restrictions?: string[];
  sleepQuality?: string;
  stress?: string;
  dailyRoutine?: string;
  lifestyle?: string;
  wellbeingGoals?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProfileDraft {
  firstName: string;
  lastName: string;
  country: string;
  age: string;
  gender: string;
  mobilityNeeds: string[];
  physicalActivity: string;
  sessionDurationPref: string;
  workoutEnvironment: string[];
  dietType: string;
  dietaryRestrictions: string[];
  otherRestriction: string;
  objetivos: string[];
  obstaculos: string[];
  stressLevel: string;
  energyLevel: string;
  peakMoment: string;
  sleepChallenges: string[];
  meditationExperience: string;
  emotionalNeeds: string[];
  contentInterests: string[];
  lifestyleTags: string[];
  cookingTimePref: string;
  /** Legacy fields preserved on draft for backwards compatibility if needed */
  disability: string;
  diet: string;
  restrictions: string[];
  sleepQuality: string;
  stress: string;
  dailyRoutine: string;
  lifestyle: string;
  preferences: ProfilePreferences;
}

export type FieldErrors = Record<string, string>;

export type ProfileDiff = {
  personal: boolean;
  wellness: boolean;
  preferences: boolean;
  any: boolean;
};

export const NO_RESTRICTION = "none";
export const OTHER_RESTRICTION = "other";
export const NO_MOBILITY_LIMIT = "none";
export const NO_SLEEP_CHALLENGE = "none";
const LEGACY_NO_RESTRICTION = "Ninguna restricción";
const LEGACY_OTHER_RESTRICTION = "Otros";

export const DEFAULT_PREFERENCES: ProfilePreferences = {
  dailyReminder: false,
  reminderTime: "08:00",
  breakfastTime: "08:00",
  lunchTime: "13:00",
  snackTime: "16:30",
  dinnerTime: "20:00",
  weeklySummary: true,
  personalizedTips: true,
  newsletter: false,
};

export const COUNTRY_OPTIONS: ProfileOption[] = [
  "Argentina",
  "Bolivia",
  "Brasil",
  "Canadá",
  "Chile",
  "Colombia",
  "Costa Rica",
  "Cuba",
  "Ecuador",
  "El Salvador",
  "España",
  "Estados Unidos",
  "Francia",
  "Guatemala",
  "Honduras",
  "Italia",
  "México",
  "Nicaragua",
  "Panamá",
  "Paraguay",
  "Perú",
  "Portugal",
  "Puerto Rico",
  "República Dominicana",
  "Uruguay",
  "Venezuela",
  "Otro país",
].map((country) => ({ value: country, label: country }));

export const GENDER_OPTIONS: ProfileOption[] = [
  { value: "Masculino", label: "Masculino" },
  { value: "Femenino", label: "Femenino" },
  { value: "No binario", label: "No binario" },
  { value: "Otro / Prefiero no decirlo", label: "Otro / Prefiero no decirlo" },
];

export const MOBILITY_OPTIONS: ProfileOption[] = [
  {
    value: NO_MOBILITY_LIMIT,
    label: "Sin limitaciones que adaptar",
    description: "Puedo realizar movimientos generales con normalidad.",
  },
  {
    value: "seated_wheelchair",
    label: "Entreno sentado o en silla de ruedas",
    description: "Priorizamos fuerza de tren superior y movilidad adaptada.",
  },
  {
    value: "low_impact_joints",
    label: "Cuidado articular y bajo impacto",
    description: "Evitamos saltos o cargas bruscas en rodillas y tobillos.",
  },
  {
    value: "back_posture",
    label: "Molestias de espalda, cuello o postura",
    description: "Incluimos fortalecimiento suave de core y espalda.",
  },
  {
    value: "gentle_pace",
    label: "Movilidad reducida o ritmo muy gradual",
    description: "Avanzamos con ejercicios seguros y pausados.",
  },
  {
    value: "sensory_fatigue",
    label: "Fatiga frecuente o sensibilidad sensorial",
    description: "Priorizamos sesiones breves y de baja exigencia.",
  },
];

export const PHYSICAL_ACTIVITY_OPTIONS: ProfileOption[] = [
  {
    value: "Sedentario",
    label: "Actividad física nula",
    description: "Paso la mayor parte del día sin ejercicio programado.",
  },
  {
    value: "Quiero retomar o empezar poco a poco",
    label: "Muy poca actividad, pero con interés en empezar",
    description:
      "Practico actividad física muy poco tiempo y tengo interés en empezar",
  },
  {
    value: "Moderado",
    label: "Actividad moderada",
    description: "Me muevo o entreno de forma ocasional.",
  },
  {
    value: "Activo",
    label: "Actividad frecuente",
    description: "Hago ejercicio de manera regular.",
  },
];

export const SESSION_DURATION_OPTIONS: ProfileOption[] = [
  {
    value: "short",
    label: "5 a 15 minutos",
    description: "Bloques breves fáciles de encajar en cualquier día.",
  },
  {
    value: "medium",
    label: "20 a 30 minutos",
    description: "Duración equilibrada para avanzar sin prisas.",
  },
  {
    value: "long",
    label: "35 minutos o más",
    description: "Sesiones completas para profundizar en el entrenamiento.",
  },
];

export const WORKOUT_ENVIRONMENT_OPTIONS: ProfileOption[] = [
  {
    value: "home_no_gear",
    label: "En casa, sin equipo",
    description: "Solo con el peso corporal o una esterilla.",
  },
  {
    value: "gym_equipment",
    label: "Gimnasio / Cuento con equipo",
    description: "Pesas, bandas, máquinas o equipamiento deportivo.",
  },
  {
    value: "outdoor",
    label: "Al aire libre",
    description: "Parques, terrazas o espacios abiertos.",
  },
  {
    value: "chair_adapted",
    label: "En silla o espacio reducido",
    description: "Movimientos adaptados sin necesidad de estar de pie.",
  },
];

export const DIET_TYPE_OPTIONS: ProfileOption[] = [
  {
    value: "omnivore",
    label: "Omnívora",
    description: "Incluyo todo tipo de alimentos.",
  },
  {
    value: "flexitarian",
    label: "Flexitariana",
    description: "Priorizo lo vegetal y consumo carne de forma ocasional.",
  },
  {
    value: "pescatarian",
    label: "Pescetariana",
    description: "Incluyo pescados y mariscos, pero sin carnes.",
  },
  {
    value: "vegetarian",
    label: "Vegetariana",
    description: "Sin carnes ni pescados (incluye lácteos o huevo).",
  },
  {
    value: "vegan",
    label: "Vegana",
    description: "100% de origen vegetal.",
  },
];

export const DIETARY_RESTRICTION_OPTIONS: ProfileOption[] = [
  {
    value: NO_RESTRICTION,
    label: "Ninguna restricción",
    description: "Puedo comer de todo sin inconvenientes.",
  },
  {
    value: "lactose_free",
    label: "Sin lactosa / lácteos",
    description: "Evito o limito la leche y derivados.",
  },
  {
    value: "gluten_free",
    label: "Sin gluten (celiaquía)",
    description: "Necesito opciones libres de gluten.",
  },
  {
    value: "nut_free",
    label: "Sin frutos secos",
    description: "Alergia o sensibilidad a frutos secos.",
  },
  {
    value: "low_sugar",
    label: "Bajo en azúcar añadida",
    description: "Prefiero comidas de carga glucémica estable.",
  },
  {
    value: OTHER_RESTRICTION,
    label: "Otra alergia o restricción",
    description: "Tengo otra intolerancia o indicación específica.",
  },
];

export const GOAL_OPTIONS: ProfileOption[] = [
  { value: "reduce_stress", label: "Reducir estrés y ansiedad" },
  { value: "improve_sleep", label: "Mejorar la calidad del sueño" },
  { value: "more_energy", label: "Tener más energía y vitalidad" },
  { value: "physical_strength", label: "Ganar fuerza, postura y movilidad" },
  { value: "mindful_eating", label: "Cuidar mis hábitos alimenticios" },
  {
    value: "focus_productivity",
    label: "Mejorar el enfoque y claridad mental",
  },
  {
    value: "spiritual_connection",
    label: "Conectar con mi bienestar interior",
  },
];

export const OBSTACLE_OPTIONS: ProfileOption[] = [
  { value: "lack_of_time", label: "Falta de tiempo" },
  { value: "fatigue", label: "Cansancio o fatiga" },
  { value: "perfectionism", label: "Niveles altos de autoexigencia" },
  { value: "lack_of_guidance", label: "No saber por dónde empezar" },
  { value: "inconsistency", label: "Mantener la constancia" },
];

export const STRESS_LEVEL_OPTIONS: ProfileOption[] = [
  {
    value: "low",
    label: "Bajo",
    description: "Rara vez siento sobrecarga o tensión sostenida.",
  },
  {
    value: "moderate",
    label: "Moderado",
    description: "Aparece por etapas, según la carga de la semana.",
  },
  {
    value: "high",
    label: "Frecuente o alto",
    description: "Siento estrés o ansiedad de forma habitual.",
  },
];

export const ENERGY_LEVEL_OPTIONS: ProfileOption[] = [
  {
    value: "low",
    label: "Baja",
    description: "Me cuesta arrancar o termino el día con agotamiento.",
  },
  {
    value: "variable",
    label: "Variable",
    description: "Tengo altibajos notorios a lo largo del día.",
  },
  {
    value: "steady",
    label: "Estable o alta",
    description: "En general cuento con buena vitalidad diaria.",
  },
];

export const PEAK_MOMENT_OPTIONS: ProfileOption[] = [
  {
    value: "morning",
    label: "Por la mañana",
    description: "Prefiero activar cuerpo y mente al empezar el día.",
  },
  {
    value: "midday",
    label: "Mediodía o tarde",
    description: "Me sienta bien hacer una pausa activa a mitad de jornada.",
  },
  {
    value: "evening",
    label: "Por la noche",
    description: "Busco desconectar y preparar el descanso al final del día.",
  },
  {
    value: "flexible",
    label: "Sin horario fijo",
    description: "Adapto el momento según cómo vaya mi semana.",
  },
];

export const SLEEP_CHALLENGE_OPTIONS: ProfileOption[] = [
  {
    value: NO_SLEEP_CHALLENGE,
    label: "Descanso bien en general",
  },
  {
    value: "trouble_falling_asleep",
    label: "Me cuesta conciliar el sueño",
  },
  {
    value: "waking_up",
    label: "Me despierto durante la noche",
  },
  {
    value: "unrested",
    label: "Despierto sin sensación de descanso",
  },
];

export const MEDITATION_EXPERIENCE_OPTIONS: ProfileOption[] = [
  {
    value: "beginner",
    label: "Sin experiencia",
    description: "Nunca he meditado o busco guías muy breves.",
  },
  {
    value: "occasional",
    label: "Ocasional",
    description: "He probado algunas sesiones cuando lo necesito.",
  },
  {
    value: "regular",
    label: "Habitual",
    description: "Ya tengo práctica y disfruto sesiones más largas.",
  },
];

export const EMOTIONAL_NEED_OPTIONS: ProfileOption[] = [
  { value: "calm_anxiety", label: "Calmar la mente acelerada" },
  { value: "release_tension", label: "Soltar tensión acumulada" },
  { value: "mood_boost", label: "Elevar el ánimo y la motivación" },
  { value: "self_compassion", label: "Bajar la autoexigencia" },
];

export const CONTENT_INTEREST_OPTIONS: ProfileOption[] = [
  { value: "mental_health", label: "Autocuidado y descanso" },
  { value: "nutrition", label: "Alimentación consciente" },
  { value: "movement", label: "Ejercicio, movimiento y postura" },
  { value: "productivity", label: "Enfoque y hábitos diarios" },
  { value: "sustainability", label: "Vida sostenible y entorno" },
];

export const LIFESTYLE_TAG_OPTIONS: ProfileOption[] = [
  {
    value: "work_study_intense",
    label: "Con una rutina intensa y muchas responsabilidades",
    description:
      "Tengo días ocupados entre trabajo, estudio y otras actividades. Valoro soluciones prácticas que se adaptan a mi tiempo.",
  },
  {
    value: "active_movement",
    label: "Activo y en constante movimiento",
    description:
      "Disfruto hacer ejercicio, explorar actividades físicas y descubrir formas de cuidar mi cuerpo.",
  },
  {
    value: "balance_calm",
    label: "Tranquilo y en busca de equilibrio",
    description:
      "Valoro la calma, las pausas y las actividades que me permiten bajar el ritmo.",
  },
  {
    value: "social_connection",
    label: "Social y conectado con los demás",
    description:
      "Disfruto compartir experiencias, realizar actividades con otras personas y fortalecer vínculos.",
  },
  {
    value: "curious_explorer",
    label: "Curioso y abierto a nuevas experiencias",
    description:
      "Me gusta aprender, experimentar y descubrir actividades e ideas nuevas.",
  },
  {
    value: "wellbeing_growth",
    label: "Enfocado en mi bienestar y crecimiento personal",
    description:
      "Me interesa conocerme, escuchar mis necesidades y desarrollar hábitos saludables.",
  },
];

/**
 * Older documents stored lifestyle values that are no longer shown in the
 * onboarding catalog. Map them onto the closest current option so existing
 * users keep their personalization without having to answer again.
 */
const LIFESTYLE_TAG_ALIASES: Record<string, string> = {
  spiritual: "wellbeing_growth",
  sustainable: "wellbeing_growth",
  "Conexión espiritual": "wellbeing_growth",
  "Estilo de vida ecológico": "wellbeing_growth",
  "Trabajo o estudio intenso": "work_study_intense",
  "Entusiasta del movimiento": "active_movement",
  "Equilibrio y calma diaria": "balance_calm",
};

function normalizeLifestyleTags(values: string[]): string[] {
  return mapUnique(values, LIFESTYLE_TAG_ALIASES);
}

export const COOKING_TIME_OPTIONS: ProfileOption[] = [
  {
    value: "minimal",
    label: "Mínima preparación",
    description: "Opciones listas en pocos minutos o sin cocinar.",
  },
  {
    value: "moderate",
    label: "Práctico y variado",
    description: "Recetas sencillas de 15 a 25 minutos.",
  },
  {
    value: "enjoy_cooking",
    label: "Disfruto cocinar",
    description: "Puedo dedicar más tiempo a preparar mis comidas.",
  },
];

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isValidTime(value?: string): boolean {
  return Boolean(value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
}

function normalizePreferences(
  raw?: Partial<ProfilePreferences> | null,
): ProfilePreferences {
  return {
    dailyReminder: asBoolean(raw?.dailyReminder, false),
    reminderTime: isValidTime(raw?.reminderTime)
      ? (raw!.reminderTime as string)
      : DEFAULT_PREFERENCES.reminderTime,
    breakfastTime: isValidTime(raw?.breakfastTime)
      ? (raw!.breakfastTime as string)
      : DEFAULT_PREFERENCES.breakfastTime,
    lunchTime: isValidTime(raw?.lunchTime)
      ? (raw!.lunchTime as string)
      : DEFAULT_PREFERENCES.lunchTime,
    snackTime: isValidTime(raw?.snackTime)
      ? (raw!.snackTime as string)
      : DEFAULT_PREFERENCES.snackTime,
    dinnerTime: isValidTime(raw?.dinnerTime)
      ? (raw!.dinnerTime as string)
      : DEFAULT_PREFERENCES.dinnerTime,
    weeklySummary: asBoolean(raw?.weeklySummary, true),
    personalizedTips: asBoolean(raw?.personalizedTips, true),
    newsletter: asBoolean(raw?.newsletter, false),
  };
}

export function normalizeExclusiveSelection(
  values: string[],
  exclusiveValue: string,
): string[] {
  if (values.includes(exclusiveValue)) return [exclusiveValue];
  return values.filter((value) => value !== exclusiveValue);
}

export function normalizeRestrictionSelection(values: string[]): string[] {
  if (
    values.includes(NO_RESTRICTION) ||
    values.includes(LEGACY_NO_RESTRICTION)
  ) {
    return [NO_RESTRICTION];
  }
  return values.filter(
    (value) => value !== NO_RESTRICTION && value !== LEGACY_NO_RESTRICTION,
  );
}

const LEGACY_GOAL_MAP: Record<string, string> = {
  "Reducir el estrés": "reduce_stress",
  "Mejorar el sueño": "improve_sleep",
  "Aumentar mi calidad de vida": "more_energy",
  "Conectar más con mi lado espiritual": "spiritual_connection",
};

const LEGACY_OBSTACLE_MAP: Record<string, string> = {
  "Falta de tiempo": "lack_of_time",
  "Cansancio o fatiga": "fatigue",
  "Niveles altos de autoexigencia": "perfectionism",
};

const LEGACY_RESTRICTION_MAP: Record<string, string> = {
  [LEGACY_NO_RESTRICTION]: NO_RESTRICTION,
  "Intolerancia a la lactosa": "lactose_free",
  "Celiaquía (intolerancia al gluten)": "gluten_free",
  [LEGACY_OTHER_RESTRICTION]: OTHER_RESTRICTION,
};

function mapUnique(
  values: string[],
  mapping: Record<string, string>,
): string[] {
  const out: string[] = [];
  for (const val of values) {
    const mapped = mapping[val] ?? val;
    if (mapped && !out.includes(mapped)) out.push(mapped);
  }
  return out;
}

export function normalizeProfile(raw?: UserProfile | null): UserProfile {
  const data = raw ?? {};
  const parsedAge =
    typeof data.age === "number"
      ? data.age
      : Number.parseInt(asString(data.age), 10);
  const age =
    Number.isFinite(parsedAge) && parsedAge >= 13 && parsedAge <= 120
      ? parsedAge
      : undefined;

  const legacyObstaculos = asStringArray(data.obstaculos);
  const legacyDisability = asString(data.disability);

  // Mobility needs: prefer structured field, fallback to legacy disability/obstaculos
  let mobilityNeeds = asStringArray(data.mobilityNeeds);
  if (mobilityNeeds.length === 0) {
    if (
      legacyDisability === "Sí" ||
      legacyObstaculos.some((o) => o.toLowerCase().includes("movilidad"))
    ) {
      mobilityNeeds = ["gentle_pace"];
    } else if (legacyDisability === "No") {
      mobilityNeeds = [NO_MOBILITY_LIMIT];
    }
  }
  mobilityNeeds = normalizeExclusiveSelection(mobilityNeeds, NO_MOBILITY_LIMIT);

  // Diet type: prefer structured field, fallback to legacy diet
  let dietType = asString(data.dietType);
  if (!dietType) {
    const legacyDiet = asString(data.diet);
    if (legacyDiet === "Vegetariana") dietType = "vegetarian";
    else if (legacyDiet === "Omnívora") dietType = "omnivore";
  }

  // Dietary restrictions: prefer structured field, fallback to legacy restrictions
  const rawRestrictions = asStringArray(data.dietaryRestrictions);
  const legacyRestrictions = asStringArray(data.restrictions);
  const dietaryRestrictions = normalizeRestrictionSelection(
    mapUnique(
      rawRestrictions.length > 0 ? rawRestrictions : legacyRestrictions,
      LEGACY_RESTRICTION_MAP,
    ),
  );

  // Stress level: prefer structured stressLevel, fallback to legacy stress
  let stressLevel = asString(data.stressLevel);
  if (!stressLevel) {
    const legacyStress = asString(data.stress);
    if (legacyStress === "Alto") stressLevel = "high";
    else if (legacyStress === "Bajo") stressLevel = "low";
  }

  // Session duration: infer from legacy dailyRoutine if not explicitly set
  let sessionDurationPref = asString(data.sessionDurationPref);
  if (!sessionDurationPref) {
    const legacyRoutine = asString(data.dailyRoutine).toLowerCase();
    if (
      legacyRoutine.includes("ocupada") ||
      legacyRoutine.includes("ajustado")
    ) {
      sessionDurationPref = "short";
    } else if (legacyRoutine.includes("moderado")) {
      sessionDurationPref = "medium";
    } else if (legacyRoutine.includes("flexibilidad")) {
      sessionDurationPref = "long";
    }
  }

  // Sleep challenges: infer from legacy sleepQuality if not explicitly set
  let sleepChallenges = asStringArray(data.sleepChallenges);
  if (sleepChallenges.length === 0) {
    const legacySleep = asString(data.sleepQuality).toLowerCase();
    if (legacySleep.includes("menos de 5")) {
      sleepChallenges = ["trouble_falling_asleep", "unrested"];
    } else if (legacySleep.includes("entre 5 y 7")) {
      sleepChallenges = ["unrested"];
    } else if (legacySleep.includes("más de 7")) {
      sleepChallenges = [NO_SLEEP_CHALLENGE];
    }
  }
  sleepChallenges = normalizeExclusiveSelection(
    sleepChallenges,
    NO_SLEEP_CHALLENGE,
  );

  // Lifestyle tags: rewrite old catalog values and infer from legacy text.
  let lifestyleTags = normalizeLifestyleTags(asStringArray(data.lifestyleTags));
  if (lifestyleTags.length === 0 && data.lifestyle) {
    const ls = asString(data.lifestyle).toLowerCase();
    if (ls.includes("espiritual") || ls.includes("bienestar") || ls.includes("crecimiento"))
      lifestyleTags = ["wellbeing_growth"];
    else if (ls.includes("fitness") || ls.includes("activo") || ls.includes("deport"))
      lifestyleTags = ["active_movement"];
    else if (ls.includes("equilibrio") || ls.includes("calma") || ls.includes("tranquil"))
      lifestyleTags = ["balance_calm"];
    else if (ls.includes("ecológico") || ls.includes("sostenible"))
      lifestyleTags = ["wellbeing_growth"];
    else if (ls.includes("curios"))
      lifestyleTags = ["curious_explorer"];
    else if (ls.includes("social") || ls.includes("conectado") || ls.includes("amigos"))
      lifestyleTags = ["social_connection"];
    else if (ls.includes("laboral") || ls.includes("ocupad") || ls.includes("intens"))
      lifestyleTags = ["work_study_intense"];
  }

  const rawObjetivos = asStringArray(data.objetivos ?? data.wellbeingGoals);
  const objetivos = mapUnique(rawObjetivos, LEGACY_GOAL_MAP);

  const obstaculos = mapUnique(
    legacyObstaculos.filter(
      (o) =>
        !o.toLowerCase().includes("movilidad") &&
        !o.toLowerCase().includes("edad"),
    ),
    LEGACY_OBSTACLE_MAP,
  );

  return {
    ...data,
    email: asString(data.email),
    firstName: asString(data.firstName),
    lastName: asString(data.lastName),
    country: asString(data.country),
    age,
    gender: asString(data.gender),
    mobilityNeeds,
    physicalActivity: asString(data.physicalActivity),
    sessionDurationPref,
    workoutEnvironment: asStringArray(data.workoutEnvironment),
    dietType,
    dietaryRestrictions,
    otherRestriction: asString(data.otherRestriction),
    objetivos,
    obstaculos,
    stressLevel,
    energyLevel: asString(data.energyLevel),
    peakMoment: asString(data.peakMoment),
    sleepChallenges,
    meditationExperience: asString(data.meditationExperience),
    emotionalNeeds: asStringArray(data.emotionalNeeds),
    contentInterests: asStringArray(data.contentInterests),
    lifestyleTags,
    cookingTimePref: asString(data.cookingTimePref),
    disability: legacyDisability,
    diet: asString(data.diet),
    restrictions: legacyRestrictions,
    sleepQuality: asString(data.sleepQuality),
    stress: asString(data.stress ?? data.stressLevel),
    dailyRoutine: asString(data.dailyRoutine),
    lifestyle: asString(data.lifestyle),
    plan: asString(data.plan) || "free",
    preferences: normalizePreferences(data.preferences),
  };
}

export function profileToDraft(raw?: UserProfile | null): ProfileDraft {
  const profile = normalizeProfile(raw);

  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    country: profile.country ?? "",
    age: profile.age != null ? String(profile.age) : "",
    gender: profile.gender ?? "",
    mobilityNeeds: profile.mobilityNeeds ?? [],
    physicalActivity: profile.physicalActivity ?? "",
    sessionDurationPref: profile.sessionDurationPref ?? "",
    workoutEnvironment: profile.workoutEnvironment ?? [],
    dietType: profile.dietType ?? "",
    dietaryRestrictions: profile.dietaryRestrictions ?? [],
    otherRestriction: profile.otherRestriction ?? "",
    objetivos: profile.objetivos ?? [],
    obstaculos: profile.obstaculos ?? [],
    stressLevel: profile.stressLevel ?? "",
    energyLevel: profile.energyLevel ?? "",
    peakMoment: profile.peakMoment ?? "",
    sleepChallenges: profile.sleepChallenges ?? [],
    meditationExperience: profile.meditationExperience ?? "",
    emotionalNeeds: profile.emotionalNeeds ?? [],
    contentInterests: profile.contentInterests ?? [],
    lifestyleTags: profile.lifestyleTags ?? [],
    cookingTimePref: profile.cookingTimePref ?? "",
    disability: profile.disability ?? "",
    diet: profile.diet ?? "",
    restrictions: profile.restrictions ?? [],
    sleepQuality: profile.sleepQuality ?? "",
    stress: profile.stress ?? "",
    dailyRoutine: profile.dailyRoutine ?? "",
    lifestyle: profile.lifestyle ?? "",
    preferences: { ...DEFAULT_PREFERENCES, ...(profile.preferences ?? {}) },
  };
}

export function draftToProfile(draft: ProfileDraft): UserProfile {
  const parsedAge = Number.parseInt(draft.age, 10);
  const dietaryRestrictions = normalizeRestrictionSelection(
    draft.dietaryRestrictions,
  );
  const mobilityNeeds = normalizeExclusiveSelection(
    draft.mobilityNeeds,
    NO_MOBILITY_LIMIT,
  );
  const sleepChallenges = normalizeExclusiveSelection(
    draft.sleepChallenges,
    NO_SLEEP_CHALLENGE,
  );

  // Sync legacy-compatible fields cleanly for any downstream readers
  const legacyDisability =
    mobilityNeeds.length === 0
      ? ""
      : mobilityNeeds.includes(NO_MOBILITY_LIMIT)
        ? "No"
        : "Sí";
  const legacyDiet =
    draft.dietType === "vegetarian" || draft.dietType === "vegan"
      ? "Vegetariana"
      : draft.dietType
        ? "Omnívora"
        : "";
  const legacyStress =
    draft.stressLevel === "high"
      ? "Alto"
      : draft.stressLevel === "low"
        ? "Bajo"
        : draft.stressLevel === "moderate"
          ? "Moderado"
          : "";

  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    country: draft.country,
    age: Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : undefined,
    gender: draft.gender,
    mobilityNeeds,
    physicalActivity: draft.physicalActivity,
    sessionDurationPref: draft.sessionDurationPref,
    workoutEnvironment: [...draft.workoutEnvironment],
    dietType: draft.dietType,
    dietaryRestrictions,
    otherRestriction: dietaryRestrictions.includes(OTHER_RESTRICTION)
      ? draft.otherRestriction.trim()
      : "",
    objetivos: [...draft.objetivos],
    obstaculos: [...draft.obstaculos],
    stressLevel: draft.stressLevel,
    energyLevel: draft.energyLevel,
    peakMoment: draft.peakMoment,
    sleepChallenges,
    meditationExperience: draft.meditationExperience,
    emotionalNeeds: [...draft.emotionalNeeds],
    contentInterests: [...draft.contentInterests],
    lifestyleTags: normalizeLifestyleTags(draft.lifestyleTags),
    cookingTimePref: draft.cookingTimePref,
    disability: legacyDisability,
    diet: legacyDiet,
    restrictions: dietaryRestrictions,
    stress: legacyStress,
    sleepQuality: draft.sleepQuality,
    dailyRoutine: draft.dailyRoutine,
    lifestyle: draft.lifestyle,
    preferences: normalizePreferences(draft.preferences),
  };
}

export function validatePersonal(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();

  if (!firstName) errors.firstName = "Ingresa tu nombre.";
  else if (firstName.length > 60)
    errors.firstName = "Usa 60 caracteres como máximo.";

  if (lastName.length > 80) errors.lastName = "Usa 80 caracteres como máximo.";

  if (!draft.age.trim()) {
    errors.age = "Ingresa tu edad.";
  } else if (!/^\d+$/.test(draft.age.trim())) {
    errors.age = "La edad debe ser un número.";
  } else {
    const age = Number(draft.age);
    if (age < 13 || age > 120) {
      errors.age = "Ingresa una edad entre 13 y 120 años.";
    }
  }

  return errors;
}

export function validateWellness(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};

  if (draft.mobilityNeeds.length === 0) {
    errors.mobilityNeeds = "Indícanos cómo adaptar tus rutinas.";
  }

  if (!draft.physicalActivity) {
    errors.physicalActivity = "Selecciona tu nivel de actividad actual.";
  }

  if (!draft.dietType) {
    errors.dietType = "Selecciona tu tipo de alimentación.";
  }

  if (draft.dietaryRestrictions.length === 0) {
    errors.dietaryRestrictions =
      'Selecciona una opción o marca "Ninguna restricción".';
  } else if (
    draft.dietaryRestrictions.includes(OTHER_RESTRICTION) &&
    !draft.otherRestriction.trim()
  ) {
    errors.otherRestriction = "Cuéntanos cuál es tu restricción alimentaria.";
  }

  if (!draft.stressLevel) {
    errors.stressLevel = "Indícanos cómo sueles sentir el estrés.";
  }

  return errors;
}

function timeToMinutes(value: string): number | null {
  if (!isValidTime(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

const MIN_MEAL_GAP_MINUTES = 60;

export function validatePreferences(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};

  if (
    draft.preferences.dailyReminder &&
    !isValidTime(draft.preferences.reminderTime)
  ) {
    errors.reminderTime = "Elige una hora válida para tu recordatorio.";
  }

  const breakfast = timeToMinutes(draft.preferences.breakfastTime);
  const lunch = timeToMinutes(draft.preferences.lunchTime);
  const snack = timeToMinutes(draft.preferences.snackTime);
  const dinner = timeToMinutes(draft.preferences.dinnerTime);

  if (breakfast === null) {
    errors.breakfastTime = "Elige una hora válida para el desayuno.";
  }
  if (lunch === null) {
    errors.lunchTime = "Elige una hora válida para el almuerzo.";
  }
  if (snack === null) {
    errors.snackTime = "Elige una hora válida para el snack.";
  }
  if (dinner === null) {
    errors.dinnerTime = "Elige una hora válida para la cena.";
  }

  if (breakfast !== null && lunch !== null) {
    if (lunch <= breakfast) {
      errors.lunchTime = "El almuerzo debe ser posterior al desayuno.";
    } else if (lunch - breakfast < MIN_MEAL_GAP_MINUTES) {
      errors.lunchTime =
        "Deja al menos 1 hora entre el desayuno y el almuerzo.";
    }
  }

  if (lunch !== null && snack !== null) {
    if (snack <= lunch) {
      errors.snackTime = "El snack debe ser posterior al almuerzo.";
    } else if (snack - lunch < MIN_MEAL_GAP_MINUTES) {
      errors.snackTime = "Deja al menos 1 hora entre el almuerzo y el snack.";
    }
  }

  if (snack !== null && dinner !== null) {
    if (dinner <= snack) {
      errors.dinnerTime = "La cena debe ser posterior al snack.";
    } else if (dinner - snack < MIN_MEAL_GAP_MINUTES) {
      errors.dinnerTime = "Deja al menos 1 hora entre el snack y la cena.";
    }
  }

  return errors;
}

function sameStringArray(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

export function diffProfile(
  draft: ProfileDraft,
  baseline: ProfileDraft,
): ProfileDiff {
  const personal =
    draft.firstName !== baseline.firstName ||
    draft.lastName !== baseline.lastName ||
    draft.country !== baseline.country ||
    draft.age !== baseline.age ||
    draft.gender !== baseline.gender;

  const wellness =
    !sameStringArray(draft.mobilityNeeds, baseline.mobilityNeeds) ||
    draft.physicalActivity !== baseline.physicalActivity ||
    draft.sessionDurationPref !== baseline.sessionDurationPref ||
    !sameStringArray(draft.workoutEnvironment, baseline.workoutEnvironment) ||
    draft.dietType !== baseline.dietType ||
    !sameStringArray(draft.dietaryRestrictions, baseline.dietaryRestrictions) ||
    draft.otherRestriction !== baseline.otherRestriction ||
    draft.stressLevel !== baseline.stressLevel ||
    draft.energyLevel !== baseline.energyLevel ||
    draft.peakMoment !== baseline.peakMoment ||
    !sameStringArray(draft.sleepChallenges, baseline.sleepChallenges) ||
    draft.meditationExperience !== baseline.meditationExperience ||
    !sameStringArray(draft.emotionalNeeds, baseline.emotionalNeeds) ||
    !sameStringArray(draft.contentInterests, baseline.contentInterests) ||
    !sameStringArray(draft.lifestyleTags, baseline.lifestyleTags) ||
    draft.cookingTimePref !== baseline.cookingTimePref ||
    !sameStringArray(draft.objetivos, baseline.objetivos) ||
    !sameStringArray(draft.obstaculos, baseline.obstaculos);

  const preferences =
    JSON.stringify(draft.preferences) !== JSON.stringify(baseline.preferences);

  return {
    personal,
    wellness,
    preferences,
    any: personal || wellness || preferences,
  };
}

export function getProfileCompletion(raw?: UserProfile | null): number {
  const profile = normalizeProfile(raw);
  const essentialChecks = [
    Boolean(profile.firstName?.trim()),
    Boolean(profile.age),
    (profile.mobilityNeeds?.length ?? 0) > 0,
    Boolean(profile.physicalActivity),
    Boolean(profile.dietType),
    (profile.dietaryRestrictions?.length ?? 0) > 0,
    (profile.objetivos?.length ?? 0) > 0,
    Boolean(profile.stressLevel),
  ];
  const optionalChecks = [
    Boolean(profile.sessionDurationPref),
    Boolean(profile.energyLevel),
    Boolean(profile.peakMoment),
    (profile.sleepChallenges?.length ?? 0) > 0,
    Boolean(profile.meditationExperience),
    (profile.contentInterests?.length ?? 0) > 0,
  ];
  const essentialDone = essentialChecks.filter(Boolean).length;
  const optionalDone = optionalChecks.filter(Boolean).length;
  const score =
    (essentialDone / essentialChecks.length) * 0.7 +
    (optionalDone / optionalChecks.length) * 0.3;
  return Math.round(score * 100);
}

export function getFullName(raw?: UserProfile | null): string {
  const profile = normalizeProfile(raw);
  return [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim();
}

export function getPlanLabel(plan?: string): string {
  const normalized = (plan ?? "free").toLowerCase();
  if (normalized === "premium" || normalized === "pro") return "Plan Premium";
  if (normalized === "plus") return "Plan Plus";
  return "Plan Gratuito";
}

export function ensureOption(
  options: ProfileOption[],
  value?: string,
): ProfileOption[] {
  if (!value || options.some((option) => option.value === value))
    return options;
  return [...options, { value, label: value }];
}

export function ensureOptions(
  options: ProfileOption[],
  values: string[],
): ProfileOption[] {
  const missing = values.filter(
    (value) => value && !options.some((option) => option.value === value),
  );
  if (missing.length === 0) return options;
  return [...options, ...missing.map((value) => ({ value, label: value }))];
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    try {
      const date = (value as { toDate: () => Date }).toDate();
      return Number.isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function formatLongDate(value: unknown): string | null {
  const date = toDate(value);
  if (!date) return null;
  return date.toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

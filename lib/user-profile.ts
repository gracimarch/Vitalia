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
  weeklySummary: boolean;
  personalizedTips: boolean;
  newsletter: boolean;
}

export interface UserProfile {
  email?: string;
  firstName?: string;
  lastName?: string;
  country?: string;
  age?: number;
  gender?: string;
  disability?: string;
  physicalActivity?: string;
  diet?: string;
  restrictions?: string[];
  otherRestriction?: string;
  objetivos?: string[];
  obstaculos?: string[];
  sleepQuality?: string;
  stress?: string;
  dailyRoutine?: string;
  lifestyle?: string;
  plan?: string;
  preferences?: Partial<ProfilePreferences>;
  /** Legacy names used by an older version of the profile page. */
  wellbeingGoals?: string[];
  stressLevel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProfileDraft {
  firstName: string;
  lastName: string;
  country: string;
  age: string;
  gender: string;
  disability: string;
  physicalActivity: string;
  diet: string;
  restrictions: string[];
  otherRestriction: string;
  objetivos: string[];
  obstaculos: string[];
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

export const NO_RESTRICTION = 'Ninguna restricción';
export const OTHER_RESTRICTION = 'Otros';

export const DEFAULT_PREFERENCES: ProfilePreferences = {
  dailyReminder: false,
  reminderTime: '08:00',
  weeklySummary: true,
  personalizedTips: true,
  newsletter: false,
};

export const COUNTRY_OPTIONS: ProfileOption[] = [
  'Argentina',
  'Bolivia',
  'Brasil',
  'Canadá',
  'Chile',
  'Colombia',
  'Costa Rica',
  'Cuba',
  'Ecuador',
  'El Salvador',
  'España',
  'Estados Unidos',
  'Francia',
  'Guatemala',
  'Honduras',
  'Italia',
  'México',
  'Nicaragua',
  'Panamá',
  'Paraguay',
  'Perú',
  'Portugal',
  'Puerto Rico',
  'República Dominicana',
  'Uruguay',
  'Venezuela',
  'Otro país',
].map((country) => ({ value: country, label: country }));

export const GENDER_OPTIONS: ProfileOption[] = [
  { value: 'Masculino', label: 'Masculino' },
  { value: 'Femenino', label: 'Femenino' },
  { value: 'No binario', label: 'No binario' },
  { value: 'Otro / Prefiero no decirlo', label: 'Otro / Prefiero no decirlo' },
];

export const DISABILITY_OPTIONS: ProfileOption[] = [
  {
    value: 'No',
    label: 'No',
    description: 'Sin limitaciones físicas que adaptar.',
  },
  {
    value: 'Sí',
    label: 'Sí',
    description: 'Quiero que mis rutinas respeten mi movilidad.',
  },
];

export const PHYSICAL_ACTIVITY_OPTIONS: ProfileOption[] = [
  {
    value: 'Sedentario',
    label: 'Sedentario',
    description: 'Muy poca o ninguna actividad física.',
  },
  {
    value: 'En transición',
    label: 'En transición',
    description: 'Quiero retomar o empezar de a poco.',
  },
  {
    value: 'Moderado',
    label: 'Moderado',
    description: 'Actividad moderada, ejercicio ocasional.',
  },
  {
    value: 'Activo',
    label: 'Activo',
    description: 'Actividad frecuente, ejercicio regular.',
  },
];

export const DIET_OPTIONS: ProfileOption[] = [
  {
    value: 'Vegetariana',
    label: 'Vegetariana o vegana',
    description: 'Sin carnes ni pescados.',
  },
  {
    value: 'Omnívora',
    label: 'Omnívora',
    description: 'Incluyo alimentos de origen animal.',
  },
];

export const RESTRICTION_OPTIONS: ProfileOption[] = [
  {
    value: NO_RESTRICTION,
    label: NO_RESTRICTION,
    description: 'Puedo comer de todo sin problemas.',
  },
  {
    value: 'Intolerancia a la lactosa',
    label: 'Intolerancia a la lactosa',
    description: 'Evito o limito los lácteos.',
  },
  {
    value: 'Celiaquía (intolerancia al gluten)',
    label: 'Celiaquía (intolerancia al gluten)',
    description: 'Necesito una alimentación sin gluten.',
  },
  {
    value: OTHER_RESTRICTION,
    label: OTHER_RESTRICTION,
    description: 'Tengo otra alergia o restricción.',
  },
];

export const GOAL_OPTIONS: ProfileOption[] = [
  { value: 'Reducir el estrés', label: 'Reducir el estrés' },
  { value: 'Mejorar el sueño', label: 'Mejorar el sueño' },
  { value: 'Aumentar mi calidad de vida', label: 'Aumentar mi calidad de vida' },
  {
    value: 'Conectar más con mi lado espiritual',
    label: 'Conectar más con mi lado espiritual',
  },
];

export const OBSTACLE_OPTIONS: ProfileOption[] = [
  { value: 'Falta de tiempo', label: 'Falta de tiempo' },
  { value: 'Cansancio o fatiga', label: 'Cansancio o fatiga' },
  { value: 'Niveles altos de autoexigencia', label: 'Niveles altos de autoexigencia' },
  {
    value: 'Problemas físicos (movilidad reducida)',
    label: 'Problemas físicos (movilidad reducida)',
  },
  {
    value: 'Las limitaciones propias de mi edad',
    label: 'Las limitaciones propias de mi edad',
  },
];

export const SLEEP_OPTIONS: ProfileOption[] = [
  {
    value: 'Duermo entre 5 y 7 horas por noche',
    label: 'Entre 5 y 7 horas',
    description: 'Duermo entre 5 y 7 horas por noche.',
  },
  {
    value: 'Duermo más de 7 horas por noche',
    label: 'Más de 7 horas',
    description: 'Duermo más de 7 horas por noche.',
  },
  {
    value: 'Duermo menos de 5 horas por noche',
    label: 'Menos de 5 horas',
    description: 'Duermo menos de 5 horas por noche.',
  },
];

export const STRESS_OPTIONS: ProfileOption[] = [
  {
    value: 'Alto',
    label: 'Sí, con frecuencia',
    description: 'Siento estrés o ansiedad de forma habitual.',
  },
  {
    value: 'Bajo',
    label: 'No, casi nunca',
    description: 'Mi nivel de estrés suele ser bajo.',
  },
];

export const DAILY_ROUTINE_OPTIONS: ProfileOption[] = [
  {
    value: 'Tengo mucho tiempo libre y puedo organizar mi día con flexibilidad',
    label: 'Mucho tiempo libre',
    description: 'Puedo organizar mi día con flexibilidad.',
  },
  {
    value: 'Tengo tiempo libre moderado',
    label: 'Tiempo libre moderado',
    description: 'Tengo algunos espacios para mí entre mis responsabilidades.',
  },
  {
    value: 'Soy una persona ocupada con un horario ajustado',
    label: 'Agenda ajustada',
    description: 'Soy una persona ocupada con un horario ajustado.',
  },
];

export const LIFESTYLE_OPTIONS: ProfileOption[] = [
  {
    value: 'Soy una persona espiritual',
    label: 'Espiritual',
    description: 'Conecto con mi bienestar interior y mi lado espiritual.',
  },
  {
    value: 'Soy entusiasta del fitness y la vida saludable',
    label: 'Fitness y vida saludable',
    description: 'Me motiva el movimiento y cuidar mi cuerpo.',
  },
  {
    value: 'Soy una persona centrada en el equilibrio personal',
    label: 'Equilibrio personal',
    description: 'Busco armonía entre cuerpo, mente y vida cotidiana.',
  },
  {
    value: 'Soy una persona enfocada en un estilo de vida ecológico',
    label: 'Estilo de vida ecológico',
    description: 'Priorizo lo natural y el cuidado del entorno.',
  },
  {
    value: 'Soy una persona con una vida laboral intensa',
    label: 'Vida laboral intensa',
    description: 'Mis días están marcados por el trabajo y necesito compensar.',
  },
];

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function isValidTime(value?: string): boolean {
  return Boolean(value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
}

export function normalizePreferences(
  raw?: Partial<ProfilePreferences> | null,
): ProfilePreferences {
  return {
    dailyReminder: asBoolean(raw?.dailyReminder, false),
    reminderTime: isValidTime(raw?.reminderTime)
      ? (raw!.reminderTime as string)
      : DEFAULT_PREFERENCES.reminderTime,
    weeklySummary: asBoolean(raw?.weeklySummary, true),
    personalizedTips: asBoolean(raw?.personalizedTips, true),
    newsletter: asBoolean(raw?.newsletter, false),
  };
}

export function normalizeRestrictionSelection(values: string[]): string[] {
  if (values.includes(NO_RESTRICTION)) return [NO_RESTRICTION];
  return values.filter((value) => value !== NO_RESTRICTION);
}

export function normalizeProfile(raw?: UserProfile | null): UserProfile {
  const data = raw ?? {};
  const parsedAge =
    typeof data.age === 'number' ? data.age : Number.parseInt(asString(data.age), 10);
  const age =
    Number.isFinite(parsedAge) && parsedAge >= 13 && parsedAge <= 120
      ? parsedAge
      : undefined;

  return {
    ...data,
    email: asString(data.email),
    firstName: asString(data.firstName),
    lastName: asString(data.lastName),
    country: asString(data.country),
    age,
    gender: asString(data.gender),
    disability: asString(data.disability),
    physicalActivity: asString(data.physicalActivity),
    diet: asString(data.diet),
    restrictions: asStringArray(data.restrictions),
    otherRestriction: asString(data.otherRestriction),
    objetivos: asStringArray(data.objetivos ?? data.wellbeingGoals),
    obstaculos: asStringArray(data.obstaculos),
    sleepQuality: asString(data.sleepQuality),
    stress: asString(data.stress ?? data.stressLevel),
    dailyRoutine: asString(data.dailyRoutine),
    lifestyle: asString(data.lifestyle),
    plan: asString(data.plan) || 'free',
    preferences: normalizePreferences(data.preferences),
  };
}

export function profileToDraft(raw?: UserProfile | null): ProfileDraft {
  const profile = normalizeProfile(raw);

  return {
    firstName: profile.firstName ?? '',
    lastName: profile.lastName ?? '',
    country: profile.country ?? '',
    age: profile.age != null ? String(profile.age) : '',
    gender: profile.gender ?? '',
    disability: profile.disability ?? '',
    physicalActivity: profile.physicalActivity ?? '',
    diet: profile.diet ?? '',
    restrictions: profile.restrictions ?? [],
    otherRestriction: profile.otherRestriction ?? '',
    objetivos: profile.objetivos ?? [],
    obstaculos: profile.obstaculos ?? [],
    sleepQuality: profile.sleepQuality ?? '',
    stress: profile.stress ?? '',
    dailyRoutine: profile.dailyRoutine ?? '',
    lifestyle: profile.lifestyle ?? '',
    preferences: { ...DEFAULT_PREFERENCES, ...(profile.preferences ?? {}) },
  };
}

export function draftToProfile(draft: ProfileDraft): UserProfile {
  const parsedAge = Number.parseInt(draft.age, 10);
  const restrictions = normalizeRestrictionSelection(draft.restrictions);

  return {
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    country: draft.country,
    age: Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : undefined,
    gender: draft.gender,
    disability: draft.disability,
    physicalActivity: draft.physicalActivity,
    diet: draft.diet,
    restrictions,
    otherRestriction: restrictions.includes(OTHER_RESTRICTION)
      ? draft.otherRestriction.trim()
      : '',
    objetivos: [...draft.objetivos],
    obstaculos: [...draft.obstaculos],
    sleepQuality: draft.sleepQuality,
    stress: draft.stress,
    dailyRoutine: draft.dailyRoutine,
    lifestyle: draft.lifestyle,
    preferences: normalizePreferences(draft.preferences),
  };
}

export function validatePersonal(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();

  if (!firstName) errors.firstName = 'Ingresa tu nombre.';
  else if (firstName.length > 60) errors.firstName = 'Usa 60 caracteres como máximo.';

  if (!lastName) errors.lastName = 'Ingresa tu apellido.';
  else if (lastName.length > 80) errors.lastName = 'Usa 80 caracteres como máximo.';

  if (!draft.country) errors.country = 'Selecciona tu país.';

  if (!draft.age.trim()) {
    errors.age = 'Ingresa tu edad.';
  } else if (!/^\d+$/.test(draft.age.trim())) {
    errors.age = 'La edad debe ser un número.';
  } else {
    const age = Number(draft.age);
    if (age < 13 || age > 120) {
      errors.age = 'Ingresa una edad entre 13 y 120 años.';
    }
  }

  if (!draft.gender) errors.gender = 'Selecciona una opción.';

  return errors;
}

export function validateWellness(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};

  if (!draft.disability) {
    errors.disability = 'Indícanos si debemos adaptar tus rutinas.';
  }

  if (!draft.physicalActivity) {
    errors.physicalActivity = 'Selecciona tu nivel de actividad actual.';
  }

  if (!draft.diet) {
    errors.diet = 'Selecciona el tipo de alimentación.';
  }

  if (draft.restrictions.length === 0) {
    errors.restrictions =
      'Selecciona una opción o marca "Ninguna restricción".';
  } else if (
    draft.restrictions.includes(OTHER_RESTRICTION) &&
    !draft.otherRestriction.trim()
  ) {
    errors.otherRestriction = 'Cuéntanos cuál es tu restricción alimentaria.';
  }

  if (!draft.sleepQuality) {
    errors.sleepQuality = 'Selecciona cómo sueles dormir.';
  }

  if (!draft.stress) {
    errors.stress = 'Indícanos cómo sueles manejar el estrés.';
  }

  if (!draft.dailyRoutine) {
    errors.dailyRoutine = 'Elige la opción que mejor describa tu día.';
  }

  if (!draft.lifestyle) {
    errors.lifestyle = 'Elige el estilo de vida que más se acerque a ti.';
  }

  return errors;
}

export function validatePreferences(draft: ProfileDraft): FieldErrors {
  const errors: FieldErrors = {};

  if (draft.preferences.dailyReminder && !isValidTime(draft.preferences.reminderTime)) {
    errors.reminderTime = 'Elige una hora válida para tu recordatorio.';
  }

  return errors;
}

function sameStringArray(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

export function diffProfile(draft: ProfileDraft, baseline: ProfileDraft): ProfileDiff {
  const personal =
    draft.firstName !== baseline.firstName ||
    draft.lastName !== baseline.lastName ||
    draft.country !== baseline.country ||
    draft.age !== baseline.age ||
    draft.gender !== baseline.gender;

  const wellness =
    draft.disability !== baseline.disability ||
    draft.physicalActivity !== baseline.physicalActivity ||
    draft.diet !== baseline.diet ||
    draft.otherRestriction !== baseline.otherRestriction ||
    draft.sleepQuality !== baseline.sleepQuality ||
    draft.stress !== baseline.stress ||
    draft.dailyRoutine !== baseline.dailyRoutine ||
    draft.lifestyle !== baseline.lifestyle ||
    !sameStringArray(draft.restrictions, baseline.restrictions) ||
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
  const checks = [
    Boolean(profile.firstName?.trim()),
    Boolean(profile.lastName?.trim()),
    Boolean(profile.country),
    Boolean(profile.age),
    Boolean(profile.gender),
    Boolean(profile.disability),
    Boolean(profile.physicalActivity),
    Boolean(profile.diet),
    (profile.restrictions?.length ?? 0) > 0,
    (profile.objetivos?.length ?? 0) > 0,
    Boolean(profile.sleepQuality),
    Boolean(profile.stress),
    Boolean(profile.dailyRoutine),
    Boolean(profile.lifestyle),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function getFullName(raw?: UserProfile | null): string {
  const profile = normalizeProfile(raw);
  return [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
}

export function getPlanLabel(plan?: string): string {
  const normalized = (plan ?? 'free').toLowerCase();
  if (normalized === 'premium' || normalized === 'pro') return 'Plan Premium';
  if (normalized === 'plus') return 'Plan Plus';
  return 'Plan Gratuito';
}

export function getOptionLabel(options: ProfileOption[], value?: string): string {
  if (!value) return '';
  return options.find((option) => option.value === value)?.label ?? value;
}

export function ensureOption(
  options: ProfileOption[],
  value?: string,
): ProfileOption[] {
  if (!value || options.some((option) => option.value === value)) return options;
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

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    try {
      const date = (value as { toDate: () => Date }).toDate();
      return Number.isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

export function formatLongDate(value: unknown): string | null {
  const date = toDate(value);
  if (!date) return null;
  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

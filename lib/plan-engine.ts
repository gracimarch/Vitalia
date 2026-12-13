import rutinaData from '@/public/data/rutina.json';
import meditacionData from '@/public/data/meditaciones.json';
import dietaData from '@/public/data/dietas.json';
import lecturaData from '@/public/data/lecturas.json';
import {
  NO_MOBILITY_LIMIT,
  NO_RESTRICTION,
  NO_SLEEP_CHALLENGE,
  normalizeProfile,
  type UserProfile,
} from './user-profile';
import type {
  DietMetadata,
  MeditationMetadata,
  ReadingMetadata,
  RoutineMetadata,
} from './resource-metadata';

export const PLAN_ITEMS_PER_CATEGORY = 4;
export const PLAN_ENGINE_VERSION = 4;

export interface PlanEngagementSignals {
  diasActivos?: string[];
  sesionesTotales?: number;
  minutosTotales?: number;
  completedRoutines?: string[];
  completedMeditations?: string[];
  viewedReadings?: string[];
  recentMoods?: Array<{ date: string; mood: string }>;
  daysSinceLastActive?: number;
}

export interface GeneratedPlanResult {
  rutinas: string[];
  meditaciones: string[];
  planes_alimenticios: string[];
  articulos: string[];
  planVersion: number;
  rotationKey: string;
  rotationStep: number;
  profileSignature: string;
  workloadLevel: 'suave' | 'equilibrado' | 'progresivo';
  focusSummary: string;
  matchReasons: Record<string, string>;
  generatedAt: string;
}

interface CatalogRoutine {
  slug: string;
  title: string;
  level?: string;
  duration?: string;
  metadata: RoutineMetadata;
}

interface CatalogMeditation {
  id: string;
  title: string;
  duration: string;
  description: string;
  metadata: MeditationMetadata;
}

interface CatalogDiet {
  slug: string;
  title: string;
  type?: string;
  duration?: string;
  metadata: DietMetadata;
}

interface CatalogReading {
  slug: string;
  title: string;
  category?: string;
  readingTime?: string;
  keywords?: string;
  metadata: ReadingMetadata;
}

const RUTINAS = rutinaData.rutinas as CatalogRoutine[];
const MEDITACIONES = meditacionData.meditaciones as CatalogMeditation[];
const DIETAS = dietaData.dietas as CatalogDiet[];
const LECTURAS = lecturaData.lecturas as CatalogReading[];

/** Deterministic FNV-1a 32-bit hash for stable per-user/per-cycle tie-breaking and rotation. */
function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Returns ISO week key (YYYY-Www) so plans remain consistent within a week and rotate week-to-week. */
export function getRotationKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Computes a stable signature of all wellness-relevant normalized profile fields. */
export function computeProfileSignature(rawProfile?: UserProfile | null): string {
  const p = normalizeProfile(rawProfile);
  const relevant = {
    age: p.age ?? null,
    mobilityNeeds: [...(p.mobilityNeeds ?? [])].sort(),
    physicalActivity: p.physicalActivity ?? '',
    sessionDurationPref: p.sessionDurationPref ?? '',
    workoutEnvironment: [...(p.workoutEnvironment ?? [])].sort(),
    dietType: p.dietType ?? '',
    dietaryRestrictions: [...(p.dietaryRestrictions ?? [])].sort(),
    otherRestriction: p.otherRestriction ?? '',
    objetivos: [...(p.objetivos ?? [])].sort(),
    obstaculos: [...(p.obstaculos ?? [])].sort(),
    stressLevel: p.stressLevel ?? '',
    energyLevel: p.energyLevel ?? '',
    peakMoment: p.peakMoment ?? '',
    sleepChallenges: [...(p.sleepChallenges ?? [])].sort(),
    meditationExperience: p.meditationExperience ?? '',
    emotionalNeeds: [...(p.emotionalNeeds ?? [])].sort(),
    contentInterests: [...(p.contentInterests ?? [])].sort(),
    lifestyleTags: [...(p.lifestyleTags ?? [])].sort(),
    cookingTimePref: p.cookingTimePref ?? '',
    preferences: p.preferences ?? null,
  };
  return String(stableHash(JSON.stringify(relevant)));
}

function countIntersection(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  return a.filter((x) => setB.has(x)).length;
}

function determineWorkload(
  profile: UserProfile,
  engagement: PlanEngagementSignals,
): 'suave' | 'equilibrado' | 'progresivo' {
  const mobility = profile.mobilityNeeds ?? [];
  const hasMobilityAdaptation = mobility.some((m) => m !== NO_MOBILITY_LIMIT);
  const hasFatigue =
    (profile.obstaculos ?? []).includes('fatigue') || profile.energyLevel === 'low';
  const lowMoodCount = (engagement.recentMoods ?? []).filter(
    (m) => m.mood === 'baja_energia' || m.mood === 'dificil',
  ).length;
  const returningAfterPause = (engagement.daysSinceLastActive ?? 0) >= 3;
  const sessions = engagement.sesionesTotales ?? 0;

  if (
    hasMobilityAdaptation ||
    profile.physicalActivity === 'Sedentario' ||
    returningAfterPause ||
    lowMoodCount >= 2 ||
    hasFatigue
  ) {
    return 'suave';
  }

  if (
    profile.physicalActivity === 'Activo' &&
    sessions >= 4 &&
    profile.stressLevel !== 'high' &&
    profile.energyLevel !== 'low'
  ) {
    return 'progresivo';
  }

  return 'equilibrado';
}

function buildLifestyleFocus(profile: UserProfile): string {
  const tags = profile.lifestyleTags ?? [];
  if (tags.includes('work_study_intense')) {
    return 'Incluimos sesiones breves y comidas prácticas para encajar en tu día.';
  }
  if (tags.includes('active_movement')) {
    return 'Sumamos movimiento y recuperación para acompañar tu energía.';
  }
  if (tags.includes('balance_calm')) {
    return 'Damos espacio a pausas y rutinas suaves para bajar el ritmo.';
  }
  if (tags.includes('social_connection')) {
    return 'Añadimos propuestas fáciles de compartir y disfrutar con otras personas.';
  }
  if (tags.includes('curious_explorer')) {
    return 'Incluimos variedad y nuevas experiencias para seguir descubriendo.';
  }
  if (tags.includes('wellbeing_growth')) {
    return 'Reforzamos hábitos de autocuidado y conocimiento personal.';
  }
  return '';
}

function buildFocusSummary(
  profile: UserProfile,
  workload: 'suave' | 'equilibrado' | 'progresivo',
): string {
  const mobility = profile.mobilityNeeds ?? [];
  const goals = profile.objetivos ?? [];
  let base = 'Plan equilibrado entre movimiento, calma, nutrición y lectura.';

  if (mobility.includes('seated_wheelchair')) {
    base = 'Plan adaptado con fuerza en silla, movilidad segura y adherencia diaria.';
  } else if (mobility.some((m) => m !== NO_MOBILITY_LIMIT)) {
    base = 'Plan cuidado para tu movilidad y articulaciones con ritmo gradual.';
  } else if (goals.includes('reduce_stress') || profile.stressLevel === 'high') {
    base = 'Plan orientado a calmar el sistema nervioso con carga realista.';
  } else if (
    goals.includes('improve_sleep') ||
    (profile.sleepChallenges ?? []).some((s) => s !== NO_SLEEP_CHALLENGE)
  ) {
    base = 'Plan enfocado en descanso reparador, pausas y hábitos nocturnos.';
  } else if (workload === 'progresivo') {
    base = 'Plan progresivo con variedad de fuerza, enfoque y recuperación.';
  } else if (workload === 'suave') {
    base = 'Plan gradual de bajo impacto para sostener el hábito sin sobrecarga.';
  }

  const lifestyleFocus = buildLifestyleFocus(profile);
  return lifestyleFocus ? `${base} ${lifestyleFocus}` : base;
}

interface ScoredCandidate {
  id: string;
  score: number;
  baseScore: number;
  reason: string;
}

function selectTopFour<T>(
  items: T[],
  getId: (item: T) => string,
  scoreFn: (item: T) => { score: number; reason: string },
  uid: string,
  rotationKey: string,
  rotationStep: number,
  recentlyCompleted: string[],
): { ids: string[]; reasons: Record<string, string> } {
  const recentSet = new Set(recentlyCompleted);

  const scored: ScoredCandidate[] = items.map((item) => {
    const id = getId(item);
    const { score: rawScore, reason } = scoreFn(item);
    let score = rawScore;

    if (recentSet.has(id)) {
      score -= 28;
    }

    const jitter = (stableHash(`${uid}:${rotationKey}:${rotationStep}:${id}`) % 17) - 8;
    return { id, score: score + jitter, baseScore: rawScore, reason };
  });

  scored.sort((a, b) => b.score - a.score || b.baseScore - a.baseScore || a.id.localeCompare(b.id));

  const ids: string[] = [];
  const reasons: Record<string, string> = {};
  for (const entry of scored) {
    if (!ids.includes(entry.id)) {
      ids.push(entry.id);
      reasons[entry.id] = entry.reason;
    }
    if (ids.length === PLAN_ITEMS_PER_CATEGORY) break;
  }

  return { ids, reasons };
}

export function generatePersonalizedPlan(params: {
  uid: string;
  profile?: UserProfile | null;
  engagement?: PlanEngagementSignals;
  rotationKey?: string;
  rotationStep?: number;
}): GeneratedPlanResult {
  const { uid, engagement = {}, rotationStep = 0 } = params;
  const rotationKey = params.rotationKey ?? getRotationKey();
  const profile = normalizeProfile(params.profile);
  const workload = determineWorkload(profile, engagement);

  const mobilityNeeds = profile.mobilityNeeds ?? [];
  const hasMobilityAdaptation = mobilityNeeds.some((m) => m !== NO_MOBILITY_LIMIT);
  const isWheelchair = mobilityNeeds.includes('seated_wheelchair');
  const needsLowImpact =
    mobilityNeeds.includes('low_impact_joints') || mobilityNeeds.includes('gentle_pace');
  const needsBackCare = mobilityNeeds.includes('back_posture');
  const hasSensoryFatigue = mobilityNeeds.includes('sensory_fatigue');

  const goals = profile.objetivos ?? [];
  const obstacles = profile.obstaculos ?? [];
  const environments = profile.workoutEnvironment ?? [];
  const restrictions = (profile.dietaryRestrictions ?? []).filter((r) => r !== NO_RESTRICTION);
  const sleepChallenges = (profile.sleepChallenges ?? []).filter((s) => s !== NO_SLEEP_CHALLENGE);
  const emotionalNeeds = profile.emotionalNeeds ?? [];
  const contentInterests = profile.contentInterests ?? [];
  const lifestyleTags = profile.lifestyleTags ?? [];
  const lifestyleBusy = lifestyleTags.includes('work_study_intense');
  const lifestyleActive = lifestyleTags.includes('active_movement');
  const lifestyleCalm = lifestyleTags.includes('balance_calm');
  const lifestyleSocial = lifestyleTags.includes('social_connection');
  const lifestyleCurious = lifestyleTags.includes('curious_explorer');
  const lifestyleGrowth = lifestyleTags.includes('wellbeing_growth');

  const isBusy =
    profile.sessionDurationPref === 'short' || obstacles.includes('lack_of_time');
  const wantsCalm = profile.stressLevel === 'high' || goals.includes('reduce_stress');
  const wantsSleep = goals.includes('improve_sleep') || sleepChallenges.length > 0;
  const isOlderAdult = (profile.age ?? 0) >= 60;
  const dietType = profile.dietType || 'omnivore';

  // 1. Routines (metadata-driven)
  const routineResult = selectTopFour(
    RUTINAS,
    (r) => r.slug,
    (r) => {
      const m = r.metadata;
      let score = 50;
      const reasonParts: string[] = [];

      // Hard mobility & contraindication rules
      if (isWheelchair) {
        if (m.mobilitySupport.includes('seated_wheelchair')) {
          score += 75;
          reasonParts.push('Adaptada a silla de ruedas');
        }
        if (m.contraindications.includes('seated_only')) {
          score -= 80;
        }
      } else if (!hasMobilityAdaptation && m.suitableGroups.includes('wheelchair_users')) {
        score -= 22;
      }

      if (needsLowImpact) {
        if (m.mobilitySupport.includes('low_impact_joints') || m.mobilitySupport.includes('gentle_pace')) {
          score += 36;
          reasonParts.push('Bajo impacto articular');
        }
        if (m.contraindications.includes('high_impact_joints')) score -= 50;
      }

      if (needsBackCare && m.mobilitySupport.includes('back_posture')) {
        score += 36;
        reasonParts.push('Cuida espalda y postura');
      }

      if (hasSensoryFatigue || profile.energyLevel === 'low') {
        if (m.intensity === 'low') score += 28;
        if (m.intensity === 'high') score -= 42;
      }

      if (isOlderAdult && m.suitableGroups.includes('older_adults')) {
        score += 40;
        reasonParts.push('Pensada para movilidad segura');
      }

      // Workload & difficulty
      if (workload === 'suave') {
        if (m.difficulty === 'beginner') score += 24;
        if (m.intensity === 'low') score += 16;
        if (m.difficulty === 'intermediate' || m.intensity === 'high') score -= 35;
      } else if (workload === 'progresivo') {
        if (m.difficulty !== 'beginner') score += 26;
        if (m.intensity === 'high' || m.intensity === 'moderate') score += 14;
      } else if (m.difficulty !== 'intermediate') {
        score += 12;
      }

      // Duration & environment preferences
      if (profile.sessionDurationPref && m.durationBucket === profile.sessionDurationPref) {
        score += 22;
        reasonParts.push('Encaja con tu tiempo disponible');
      } else if (isBusy) {
        if (m.durationBucket === 'short') score += 24;
        else if (m.durationBucket === 'long') score -= 24;
      }

      if (environments.length > 0 && countIntersection(environments, m.environments) > 0) {
        score += 20;
      }

      // Goals & peak moment
      const goalMatches = countIntersection(goals, m.goals);
      if (goalMatches > 0) {
        score += goalMatches * 18;
        reasonParts.push('Alineada con tus objetivos');
      }

      if (profile.peakMoment && m.bestMoments.includes(profile.peakMoment as never)) {
        score += 10;
      }

      // Lifestyle is a soft signal: it never removes the mobility, workload or
      // contraindication rules above. It only helps order resources that are
      // already safe and aligned with explicit goals.
      const lifestyleMatches = countIntersection(lifestyleTags, m.lifestyleFit ?? []);
      if (lifestyleMatches > 0) {
        score += lifestyleMatches * 16;
        reasonParts.push('Afín a tu estilo de vida');
      }
      if (lifestyleBusy && !profile.sessionDurationPref) {
        if (m.durationBucket === 'short') score += 10;
        else if (m.durationBucket === 'long') score -= 6;
      }
      if (lifestyleActive && !hasMobilityAdaptation && workload !== 'suave') {
        if (m.intensity === 'high' || m.intensity === 'moderate') score += 6;
      }
      if (lifestyleCalm && m.intensity === 'low') score += 6;
      if (lifestyleSocial && m.suitableGroups.includes('general')) score += 4;
      if (lifestyleCurious && m.difficulty !== 'beginner' && !hasMobilityAdaptation) {
        score += 6;
      }
      if (lifestyleGrowth && m.suitableGroups.includes('spiritual')) score += 6;

      return {
        score,
        reason: reasonParts[0] ?? 'Equilibrada para tu nivel actual',
      };
    },
    uid,
    rotationKey,
    rotationStep,
    engagement.completedRoutines ?? [],
  );

  // 2. Meditations (metadata-driven)
  const meditationResult = selectTopFour(
    MEDITACIONES,
    (med) => med.id,
    (med) => {
      const m = med.metadata;
      let score = 50;
      const reasonParts: string[] = [];

      const emoMatches = countIntersection(emotionalNeeds, m.emotionalNeeds);
      if (emoMatches > 0) {
        score += emoMatches * 24;
        reasonParts.push('Responde a tu necesidad emocional');
      }

      if (wantsSleep && m.sleepSupport) {
        score += m.bestMoments.includes('evening') ? 55 : 22;
        reasonParts.push('Favorece el descanso nocturno');
      }

      if (wantsCalm && (m.emotionalNeeds.includes('calm_anxiety') || m.emotionalNeeds.includes('release_tension'))) {
        score += 28;
        reasonParts.push('Ayuda a reducir el estrés');
      }

      if (profile.meditationExperience) {
        if (m.experienceLevel === profile.meditationExperience) {
          score += 18;
        } else if (profile.meditationExperience === 'beginner' && m.durationBucket === 'micro') {
          score += 20;
          reasonParts.push('Ideal para empezar sin fricción');
        }
      }

      if (isBusy && (m.durationBucket === 'micro' || m.durationBucket === 'short')) {
        score += 24;
      }

      if (profile.peakMoment && m.bestMoments.includes(profile.peakMoment as never)) {
        score += 16;
      }

      if (hasSensoryFatigue && m.sensoryLoad === 'very_gentle') {
        score += 20;
      }

      score += countIntersection(goals, m.goals) * 14;

      const lifestyleMatches = countIntersection(lifestyleTags, m.lifestyleFit ?? []);
      if (lifestyleMatches > 0) {
        score += lifestyleMatches * 14;
        reasonParts.push('Afín a tu estilo de vida');
      }
      if (lifestyleBusy && (m.durationBucket === 'micro' || m.durationBucket === 'short')) {
        score += 8;
      }
      if (lifestyleCalm && m.sensoryLoad === 'very_gentle') score += 8;
      if (lifestyleSocial && m.emotionalNeeds.includes('mood_boost')) score += 6;
      if (lifestyleCurious && (m.experienceLevel === 'regular' || m.sensoryLoad === 'immersive')) {
        score += 6;
      }
      if (lifestyleGrowth && m.emotionalNeeds.includes('self_compassion')) score += 6;
      if (lifestyleActive && (m.emotionalNeeds.includes('release_tension') || m.sleepSupport)) {
        score += 6;
      }

      return {
        score,
        reason: reasonParts[0] ?? 'Pausa guiada para tu momento del día',
      };
    },
    uid,
    rotationKey,
    rotationStep,
    engagement.completedMeditations ?? [],
  );

  // 3. Meal Plans (metadata-driven)
  const dietResult = selectTopFour(
    DIETAS,
    (d) => d.slug,
    (d) => {
      const m = d.metadata;
      let score = 50;
      const reasonParts: string[] = [];

      // Dietary compatibility
      if (m.compatibleDiets.includes(dietType as never)) {
        score += dietType === 'vegetarian' || dietType === 'vegan' ? 55 : 20;
        if (dietType === 'vegetarian' || dietType === 'vegan') {
          reasonParts.push('Compatible con tu alimentación');
        }
      } else {
        score -= 70;
      }

      if (m.contraindications.includes(dietType)) {
        score -= 70;
      }

      // Restrictions are a safety signal, not a preference: a plan that cannot
      // satisfy them is pushed below compatible options.
      if (restrictions.length > 0) {
        const restMatches = countIntersection(restrictions, m.satisfiesRestrictions);
        if (restMatches > 0) {
          score += restMatches * 65;
          reasonParts.push('Respeta tus restricciones alimentarias');
        }
        const missingRestrictions = restrictions.length - restMatches;
        if (missingRestrictions > 0) {
          score -= missingRestrictions * 60;
        }
      }

      // Cooking time & physical effort
      if (profile.cookingTimePref && m.cookingTime === profile.cookingTimePref) {
        score += 24;
        reasonParts.push('Acorde al tiempo que quieres dedicar');
      } else if (isBusy && m.cookingTime === 'minimal') {
        score += 24;
      }

      if ((hasMobilityAdaptation || profile.energyLevel === 'low' || workload === 'suave') && m.physicalEffort === 'minimal') {
        score += 24;
        reasonParts.push('Mínima preparación y esfuerzo');
      }

      // Goals & energy profile
      const goalMatches = countIntersection(goals, m.goals);
      if (goalMatches > 0) {
        score += goalMatches * 18;
        reasonParts.push('Alineado con tus objetivos');
      }

      if (wantsSleep && m.energyProfile === 'calming') score += 20;
      if (wantsCalm && m.energyProfile === 'calming') score += 18;

      // Lifestyle affinities are additive only. Dietary compatibility and
      // restrictions above remain decisive, so a preference can never make an
      // unsafe or incompatible plan rank first.
      const lifestyleMatches = countIntersection(lifestyleTags, m.lifestyleFit ?? []);
      if (lifestyleMatches > 0) {
        score += lifestyleMatches * 16;
        reasonParts.push('Afín a tu estilo de vida');
      }
      if (lifestyleBusy && m.energyProfile === 'light_focus') score += 18;
      if (lifestyleBusy && m.cookingTime === 'minimal') score += 8;
      if (lifestyleActive && m.energyProfile === 'recovery') score += 18;
      if (lifestyleCalm && m.energyProfile === 'calming') score += 10;
      if (lifestyleSocial && m.energyProfile === 'steady_energy') score += 4;
      if (lifestyleCurious && m.cookingTime !== 'minimal') score += 4;
      if (lifestyleGrowth && m.goals.includes('mindful_eating')) score += 6;

      return {
        score,
        reason: reasonParts[0] ?? 'Nutrición equilibrada para tu rutina',
      };
    },
    uid,
    rotationKey,
    rotationStep,
    [],
  );

  // 4. Readings (metadata-driven)
  const readingResult = selectTopFour(
    LECTURAS,
    (l) => l.slug,
    (l) => {
      const m = l.metadata;
      let score = 50;
      const reasonParts: string[] = [];

      const topicMatches = countIntersection(contentInterests, m.topics);
      if (topicMatches > 0) {
        score += topicMatches * 34;
        reasonParts.push('Coincide con tus temas de interés');
      }

      const mobMatches = countIntersection(mobilityNeeds, m.mobilityRelevance);
      if (mobMatches > 0) {
        score += 55;
        reasonParts.push('Relevante para tu movilidad');
      } else if (!hasMobilityAdaptation && m.mobilityRelevance.some((r) => r === 'seated_wheelchair')) {
        score -= 22;
      }

      const lifestyleMatches = countIntersection(lifestyleTags, m.lifestyleFit);
      if (lifestyleMatches > 0) {
        score += lifestyleMatches * 24;
        reasonParts.push('Afín a tu estilo de vida');
      }

      if ((dietType === 'vegetarian' || dietType === 'vegan' || dietType === 'flexitarian') && m.suitableGroups.includes(dietType)) {
        score += 32;
      }

      if (isOlderAdult && m.suitableGroups.includes('older_adults')) {
        score += 32;
      }

      const goalMatches = countIntersection(goals, m.goals);
      if (goalMatches > 0) {
        score += goalMatches * 18;
        reasonParts.push('Aporta herramientas para tus metas');
      }

      if (wantsSleep && m.suitableGroups.includes('sleep_support')) {
        score += 26;
      }

      if (lifestyleBusy && m.readingMinutes <= 8) score += 8;
      if (lifestyleSocial && m.topics.includes('mental_health')) score += 4;
      if (lifestyleCurious && (
        m.topics.includes('sustainability') ||
        m.topics.includes('nutrition') ||
        m.topics.includes('movement')
      )) {
        score += 6;
      }
      if (lifestyleGrowth && m.topics.includes('mental_health')) score += 5;
      if (lifestyleCalm && m.topics.includes('mental_health')) score += 3;

      return {
        score,
        reason: reasonParts[0] ?? 'Lectura práctica para tu bienestar',
      };
    },
    uid,
    rotationKey,
    rotationStep,
    engagement.viewedReadings ?? [],
  );

  return {
    rutinas: routineResult.ids,
    meditaciones: meditationResult.ids,
    planes_alimenticios: dietResult.ids,
    articulos: readingResult.ids,
    planVersion: PLAN_ENGINE_VERSION,
    rotationKey,
    rotationStep,
    profileSignature: computeProfileSignature(profile),
    workloadLevel: workload,
    focusSummary: buildFocusSummary(profile, workload),
    matchReasons: {
      ...routineResult.reasons,
      ...meditationResult.reasons,
      ...dietResult.reasons,
      ...readingResult.reasons,
    },
    generatedAt: new Date().toISOString(),
  };
}

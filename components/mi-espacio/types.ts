import type {
  DietMetadata,
  MeditationMetadata,
  ReadingMetadata,
  RoutineMetadata,
} from '@/lib/resource-metadata';

export interface RutinaItem {
  slug: string;
  title: string;
  level?: string;
  duration?: string;
  introduction?: string;
  image?: string;
  metadata?: RoutineMetadata;
}

export interface DietaRecipe {
  id: string;
  name?: string;
  title?: string;
  time?: string;
  image?: string;
}

export interface DietaMeal {
  type?: string;
  name?: string;
  recipeIds?: string[];
}

export interface DietaDay {
  name: string;
  meals?: DietaMeal[];
}

export interface DietaItem {
  slug: string;
  title: string;
  type?: string;
  duration?: string;
  introduction?: string;
  image?: string;
  schedule?: DietaDay[];
  recipes?: DietaRecipe[];
  metadata?: DietMetadata;
}

export interface MeditacionItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  color?: string;
  metadata?: MeditationMetadata;
}

export interface LecturaItem {
  slug: string;
  title: string;
  category?: string;
  readingTime?: string;
  description?: string;
  introduction?: string;
  excerpt?: string;
  image?: string;
  metadata?: ReadingMetadata;
}

export interface ScoreData {
  articulos?: string[];
  rutinas?: string[];
  planes_alimenticios?: string[];
  meditaciones?: string[];
  planVersion?: number;
  rotationKey?: string;
  rotationStep?: number;
  profileSignature?: string;
  workloadLevel?: 'suave' | 'equilibrado' | 'progresivo';
  focusSummary?: string;
  matchReasons?: Record<string, string>;
  generatedAt?: string;
  updatedAt?: unknown;
}

export interface UserProfileData {
  firstName?: string;
  lastName?: string;
  country?: string;
  age?: number;
  gender?: string;
  mobilityNeeds?: string[];
  physicalActivity?: string;
  sessionDurationPref?: string;
  workoutEnvironment?: string[];
  dietType?: string;
  dietaryRestrictions?: string[];
  otherRestriction?: string;
  objetivos?: string[];
  obstaculos?: string[];
  stressLevel?: string;
  energyLevel?: string;
  peakMoment?: string;
  sleepChallenges?: string[];
  meditationExperience?: string;
  emotionalNeeds?: string[];
  contentInterests?: string[];
  lifestyleTags?: string[];
  cookingTimePref?: string;
  preferences?: {
    breakfastTime?: string;
    lunchTime?: string;
    snackTime?: string;
    dinnerTime?: string;
  };
  /** Legacy fields kept for backward compatibility. */
  disability?: string;
  sleepQuality?: string;
  stress?: string;
  dailyRoutine?: string;
  lifestyle?: string;
  diet?: string;
  restrictions?: string[];
}

export type ScoreState = 'loading' | 'empty' | 'loaded' | 'error';

export type EspacioTab = 'hoy' | 'plan' | 'progreso';

export type PlanFilter = 'todo' | 'rutinas' | 'meditacion' | 'dietas' | 'lecturas';

export type MoodValue = 'energia' | 'bien' | 'neutral' | 'baja_energia' | 'dificil';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

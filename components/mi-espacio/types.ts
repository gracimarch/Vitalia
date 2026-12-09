export interface RutinaItem {
  slug: string;
  title: string;
  level?: string;
  duration?: string;
  introduction?: string;
  image?: string;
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
}

export interface MeditacionItem {
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  color?: string;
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
}

export interface ScoreData {
  articulos?: string[];
  rutinas?: string[];
  planes_alimenticios?: string[];
}

export interface UserProfileData {
  firstName?: string;
  lastName?: string;
  objetivos?: string[];
  obstaculos?: string[];
  physicalActivity?: string;
  disability?: string;
  sleepQuality?: string;
  stress?: string;
  dailyRoutine?: string;
  lifestyle?: string;
  diet?: string;
}

export type ScoreState = 'loading' | 'empty' | 'loaded';

export type EspacioTab = 'hoy' | 'plan' | 'progreso';

export type PlanFilter = 'todo' | 'rutinas' | 'meditacion' | 'dietas' | 'lecturas';

export type MoodValue = 'energia' | 'bien' | 'neutral' | 'baja_energia' | 'dificil';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

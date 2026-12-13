/**
 * Structured, resource-specific metadata taxonomy for Vitalia's four content types:
 * routines, meditations, meal plans, and readings.
 *
 * Each resource type defines only the fields meaningful to its domain, aligned
 * with the canonical option values in `lib/user-profile.ts`.
 */

export type WellnessGoalId =
  | 'reduce_stress'
  | 'improve_sleep'
  | 'more_energy'
  | 'physical_strength'
  | 'mindful_eating'
  | 'focus_productivity'
  | 'spiritual_connection';

export type MobilityNeedId =
  | 'none'
  | 'seated_wheelchair'
  | 'low_impact_joints'
  | 'back_posture'
  | 'gentle_pace'
  | 'sensory_fatigue';

export type SessionDurationBucket = 'short' | 'medium' | 'long';
export type WorkoutEnvironmentId = 'home_no_gear' | 'gym_equipment' | 'outdoor' | 'chair_adapted';
export type DietTypeId = 'omnivore' | 'flexitarian' | 'pescatarian' | 'vegetarian' | 'vegan';
export type DietaryRestrictionId = 'lactose_free' | 'gluten_free' | 'nut_free' | 'low_sugar';
export type CookingTimeId = 'minimal' | 'moderate' | 'enjoy_cooking';
export type EnergyLevelId = 'low' | 'variable' | 'steady';
export type PeakMomentId = 'morning' | 'midday' | 'evening' | 'flexible';
export type MeditationExperienceId = 'beginner' | 'occasional' | 'regular';
export type EmotionalNeedId =
  | 'calm_anxiety'
  | 'release_tension'
  | 'mood_boost'
  | 'self_compassion';
export type ContentTopicId =
  | 'mental_health'
  | 'nutrition'
  | 'movement'
  | 'productivity'
  | 'sustainability';
export type LifestyleTagId =
  | 'work_study_intense'
  | 'active_movement'
  | 'balance_calm'
  | 'social_connection'
  | 'curious_explorer'
  | 'wellbeing_growth';

export interface RoutineMetadata {
  goals: WellnessGoalId[];
  difficulty: 'beginner' | 'beginner_intermediate' | 'intermediate';
  durationMinutes: number;
  durationBucket: SessionDurationBucket;
  intensity: 'low' | 'moderate' | 'high';
  energyRequirement: EnergyLevelId;
  environments: WorkoutEnvironmentId[];
  equipment: string[];
  mobilitySupport: MobilityNeedId[];
  contraindications: string[];
  suitableGroups: string[];
  bestMoments: PeakMomentId[];
  /** Optional lifestyle affinities used as a soft ranking signal. */
  lifestyleFit?: LifestyleTagId[];
}

export interface MeditationMetadata {
  goals: WellnessGoalId[];
  experienceLevel: MeditationExperienceId;
  durationMinutes: number;
  durationBucket: 'micro' | 'short' | 'medium';
  emotionalNeeds: EmotionalNeedId[];
  bestMoments: PeakMomentId[];
  sleepSupport: boolean;
  sensoryLoad: 'very_gentle' | 'gentle' | 'immersive';
  /** Optional lifestyle affinities used as a soft ranking signal. */
  lifestyleFit?: LifestyleTagId[];
}

export interface DietMetadata {
  goals: WellnessGoalId[];
  compatibleDiets: DietTypeId[];
  satisfiesRestrictions: DietaryRestrictionId[];
  cookingTime: CookingTimeId;
  physicalEffort: 'minimal' | 'moderate';
  energyProfile: 'light_focus' | 'steady_energy' | 'recovery' | 'calming';
  contraindications: string[];
  /** Optional lifestyle affinities used as a soft ranking signal. */
  lifestyleFit?: LifestyleTagId[];
}

export interface ReadingMetadata {
  goals: WellnessGoalId[];
  topics: ContentTopicId[];
  readingMinutes: number;
  mobilityRelevance: MobilityNeedId[];
  lifestyleFit: LifestyleTagId[];
  suitableGroups: string[];
}

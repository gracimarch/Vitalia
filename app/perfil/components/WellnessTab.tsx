"use client";

import { useMemo } from "react";
import { DumbbellIcon } from "@animateicons/react/lucide/dumbbell-icon";
import { MoonIcon } from "@animateicons/react/lucide/moon-icon";
import { SproutIcon } from "@animateicons/react/lucide/sprout-icon";
import { TargetIcon } from "@animateicons/react/lucide/target-icon";
import { UtensilsIcon } from "@animateicons/react/lucide/utensils-icon";
import {
  CONTENT_INTEREST_OPTIONS,
  COOKING_TIME_OPTIONS,
  DIETARY_RESTRICTION_OPTIONS,
  DIET_TYPE_OPTIONS,
  EMOTIONAL_NEED_OPTIONS,
  ENERGY_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  LIFESTYLE_TAG_OPTIONS,
  MEDITATION_EXPERIENCE_OPTIONS,
  MOBILITY_OPTIONS,
  OBSTACLE_OPTIONS,
  OTHER_RESTRICTION,
  PEAK_MOMENT_OPTIONS,
  PHYSICAL_ACTIVITY_OPTIONS,
  SESSION_DURATION_OPTIONS,
  SLEEP_CHALLENGE_OPTIONS,
  STRESS_LEVEL_OPTIONS,
  WORKOUT_ENVIRONMENT_OPTIONS,
  ensureOption,
  ensureOptions,
  type FieldErrors,
  type ProfileDraft,
} from "@/lib/user-profile";
import {
  CheckboxCards,
  CheckboxChips,
  ChoiceCards,
  ChoicePills,
  Field,
  ProfileSection,
  TextInput,
} from "./controls";

export type WellnessField =
  | "physicalActivity"
  | "sessionDurationPref"
  | "dietType"
  | "stressLevel"
  | "energyLevel"
  | "peakMoment"
  | "meditationExperience"
  | "cookingTimePref";

export type WellnessArrayField =
  | "objetivos"
  | "obstaculos"
  | "workoutEnvironment"
  | "emotionalNeeds"
  | "contentInterests"
  | "lifestyleTags";

export default function WellnessTab({
  draft,
  errors,
  onChange,
  onToggleArray,
  onToggleMobility,
  onToggleSleepChallenge,
  onToggleRestriction,
  onOtherRestrictionChange,
}: {
  draft: ProfileDraft;
  errors: FieldErrors;
  onChange: (field: WellnessField, value: string) => void;
  onToggleArray: (
    field: WellnessArrayField,
    value: string,
    maxItems?: number,
  ) => void;
  onToggleMobility: (value: string) => void;
  onToggleSleepChallenge: (value: string) => void;
  onToggleRestriction: (value: string) => void;
  onOtherRestrictionChange: (value: string) => void;
}) {
  const mobilityOptions = useMemo(
    () => ensureOptions(MOBILITY_OPTIONS, draft.mobilityNeeds),
    [draft.mobilityNeeds],
  );
  const activityOptions = useMemo(
    () => ensureOption(PHYSICAL_ACTIVITY_OPTIONS, draft.physicalActivity),
    [draft.physicalActivity],
  );
  const durationOptions = useMemo(
    () => ensureOption(SESSION_DURATION_OPTIONS, draft.sessionDurationPref),
    [draft.sessionDurationPref],
  );
  const environmentOptions = useMemo(
    () => ensureOptions(WORKOUT_ENVIRONMENT_OPTIONS, draft.workoutEnvironment),
    [draft.workoutEnvironment],
  );
  const dietOptions = useMemo(
    () => ensureOption(DIET_TYPE_OPTIONS, draft.dietType),
    [draft.dietType],
  );
  const restrictionOptions = useMemo(
    () => ensureOptions(DIETARY_RESTRICTION_OPTIONS, draft.dietaryRestrictions),
    [draft.dietaryRestrictions],
  );
  const stressOptions = useMemo(
    () => ensureOption(STRESS_LEVEL_OPTIONS, draft.stressLevel),
    [draft.stressLevel],
  );
  const energyOptions = useMemo(
    () => ensureOption(ENERGY_LEVEL_OPTIONS, draft.energyLevel),
    [draft.energyLevel],
  );
  const peakOptions = useMemo(
    () => ensureOption(PEAK_MOMENT_OPTIONS, draft.peakMoment),
    [draft.peakMoment],
  );
  const sleepOptions = useMemo(
    () => ensureOptions(SLEEP_CHALLENGE_OPTIONS, draft.sleepChallenges),
    [draft.sleepChallenges],
  );
  const meditationOptions = useMemo(
    () =>
      ensureOption(MEDITATION_EXPERIENCE_OPTIONS, draft.meditationExperience),
    [draft.meditationExperience],
  );
  const emotionalOptions = useMemo(
    () => ensureOptions(EMOTIONAL_NEED_OPTIONS, draft.emotionalNeeds),
    [draft.emotionalNeeds],
  );
  const goalOptions = useMemo(
    () => ensureOptions(GOAL_OPTIONS, draft.objetivos),
    [draft.objetivos],
  );
  const obstacleOptions = useMemo(
    () => ensureOptions(OBSTACLE_OPTIONS, draft.obstaculos),
    [draft.obstaculos],
  );
  const interestOptions = useMemo(
    () => ensureOptions(CONTENT_INTEREST_OPTIONS, draft.contentInterests),
    [draft.contentInterests],
  );
  const lifestyleOptions = useMemo(
    () => ensureOptions(LIFESTYLE_TAG_OPTIONS, draft.lifestyleTags),
    [draft.lifestyleTags],
  );
  const cookingOptions = useMemo(
    () => ensureOption(COOKING_TIME_OPTIONS, draft.cookingTimePref),
    [draft.cookingTimePref],
  );

  return (
    <>
      <ProfileSection
        icon={<DumbbellIcon size={17} />}
        title="Movimiento y accesibilidad"
        description="Adaptamos la intensidad, el impacto y el entorno a tu cuerpo y a tu tiempo."
        tone="teal"
      >
        <Field
          id="wellness-mobility"
          label="¿Hay algo sobre tu movilidad o cuerpo que debamos considerar?"
          error={errors.mobilityNeeds}
          required
          group
        >
          <CheckboxCards
            name="mobilityNeeds"
            options={mobilityOptions}
            values={draft.mobilityNeeds}
            onToggle={onToggleMobility}
            ariaLabel="Movilidad y accesibilidad"
          />
        </Field>

        <Field
          id="wellness-activity"
          label="Nivel de actividad física actual"
          error={errors.physicalActivity}
          required
          group
        >
          <ChoiceCards
            name="physicalActivity"
            options={activityOptions}
            value={draft.physicalActivity}
            onChange={(value) => onChange("physicalActivity", value)}
            ariaLabel="Nivel de actividad física"
          />
        </Field>

        <Field
          id="wellness-duration"
          label="Duración realista por sesión"
          hint="Opcional. Nos ayuda a priorizar rutinas y meditaciones que encajen en tu día."
          group
        >
          <ChoiceCards
            name="sessionDurationPref"
            options={durationOptions}
            value={draft.sessionDurationPref}
            onChange={(value) => onChange("sessionDurationPref", value)}
            ariaLabel="Duración de sesión"
          />
        </Field>

        <Field
          id="wellness-environment"
          label="¿Dónde prefieres moverte?"
          hint="Opcional. Puedes elegir más de uno."
          group
        >
          <CheckboxChips
            name="workoutEnvironment"
            options={environmentOptions}
            values={draft.workoutEnvironment}
            onToggle={(value) => onToggleArray("workoutEnvironment", value)}
            ariaLabel="Entorno de entrenamiento"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<UtensilsIcon size={17} />}
        title="Alimentación"
        description="Tus preferencias y restricciones nos ayudan a proponerte planes seguros y prácticos."
        tone="orange"
      >
        <Field
          id="wellness-diet"
          label="Tipo de alimentación"
          error={errors.dietType}
          required
          group
        >
          <ChoiceCards
            name="dietType"
            options={dietOptions}
            value={draft.dietType}
            onChange={(value) => onChange("dietType", value)}
            ariaLabel="Tipo de alimentación"
          />
        </Field>

        <Field
          id="wellness-restrictions"
          label="Restricciones o alergias alimentarias"
          error={errors.dietaryRestrictions}
          hint='Marca "Ninguna restricción" si no tienes ninguna.'
          required
          group
        >
          <CheckboxCards
            name="dietaryRestrictions"
            options={restrictionOptions}
            values={draft.dietaryRestrictions}
            onToggle={onToggleRestriction}
            ariaLabel="Restricciones alimentarias"
          />
        </Field>

        {draft.dietaryRestrictions.includes(OTHER_RESTRICTION) ? (
          <TextInput
            id="wellness-other-restriction"
            label="Especifica tu restricción"
            value={draft.otherRestriction}
            onChange={onOtherRestrictionChange}
            error={errors.otherRestriction}
            placeholder="Por ejemplo: alergia a los mariscos"
            maxLength={120}
            required
          />
        ) : null}

        <Field
          id="wellness-cooking-time"
          label="Tiempo que prefieres dedicar a preparar comidas"
          hint="Opcional."
          group
        >
          <ChoiceCards
            name="cookingTimePref"
            options={cookingOptions}
            value={draft.cookingTimePref}
            onChange={(value) => onChange("cookingTimePref", value)}
            ariaLabel="Tiempo de cocina"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<MoonIcon size={17} />}
        title="Energía, descanso y bienestar emocional"
        description="Conocer tu energía, tu descanso y tu experiencia nos permite ajustar el ritmo de cada recomendación."
        tone="purple"
      >
        <Field
          id="wellness-stress"
          label="¿Cómo describirías tu nivel de estrés actual?"
          error={errors.stressLevel}
          required
          group
        >
          <ChoiceCards
            name="stressLevel"
            options={stressOptions}
            value={draft.stressLevel}
            onChange={(value) => onChange("stressLevel", value)}
            ariaLabel="Nivel de estrés"
          />
        </Field>

        <Field
          id="wellness-energy"
          label="¿Cómo suele estar tu nivel de energía?"
          hint="Opcional."
          group
        >
          <ChoicePills
            name="energyLevel"
            options={energyOptions}
            value={draft.energyLevel}
            onChange={(value) => onChange("energyLevel", value)}
            ariaLabel="Nivel de energía"
          />
        </Field>

        <Field
          id="wellness-peak"
          label="¿En qué momento del día podrías dedicar tiempo a tu rutina de bienestar en Vitalia?"
          hint="Opcional."
          group
        >
          <ChoiceCards
            name="peakMoment"
            options={peakOptions}
            value={draft.peakMoment}
            onChange={(value) => onChange("peakMoment", value)}
            ariaLabel="Momento preferido"
          />
        </Field>

        <Field
          id="wellness-sleep"
          label="¿Cómo sientes tu descanso nocturno?"
          hint="Opcional. Puedes marcar más de una situación."
          group
        >
          <CheckboxChips
            name="sleepChallenges"
            options={sleepOptions}
            values={draft.sleepChallenges}
            onToggle={onToggleSleepChallenge}
            ariaLabel="Calidad del descanso"
          />
        </Field>

        <Field
          id="wellness-meditation"
          label="Experiencia con la meditación"
          hint="Opcional."
          group
        >
          <ChoiceCards
            name="meditationExperience"
            options={meditationOptions}
            value={draft.meditationExperience}
            onChange={(value) => onChange("meditationExperience", value)}
            ariaLabel="Experiencia en meditación"
          />
        </Field>

        <Field
          id="wellness-emotional"
          label="A nivel emocional, ¿qué te ayudaría más?"
          hint="Opcional."
          group
        >
          <CheckboxChips
            name="emotionalNeeds"
            options={emotionalOptions}
            values={draft.emotionalNeeds}
            onToggle={(value) => onToggleArray("emotionalNeeds", value)}
            ariaLabel="Necesidades emocionales"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<TargetIcon size={17} />}
        title="Objetivos y retos"
        description="Elige hasta 3 metas prioritarias y lo que suele dificultarte mantener el ritmo."
        tone="gold"
      >
        <Field
          id="wellness-goals"
          label="¿Qué te gustaría priorizar en tu bienestar?"
          hint="Puedes elegir hasta 3 objetivos principales."
          group
        >
          <CheckboxCards
            name="objetivos"
            options={goalOptions}
            values={draft.objetivos}
            onToggle={(value) => onToggleArray("objetivos", value, 3)}
            ariaLabel="Objetivos de bienestar"
          />
        </Field>

        <Field
          id="wellness-obstacles"
          label="¿Qué suele dificultar que mantengas una rutina de autocuidado?"
          hint="Opcional. Puedes elegir varias opciones."
          group
        >
          <CheckboxChips
            name="obstaculos"
            options={obstacleOptions}
            values={draft.obstaculos}
            onToggle={(value) => onToggleArray("obstaculos", value)}
            ariaLabel="Obstáculos para mantener una rutina"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<SproutIcon size={17} />}
        title="Estilo de vida e intereses"
        description="Personaliza tus lecturas y el enfoque general de tu espacio."
        tone="teal"
      >
        <Field
          id="wellness-interests"
          label="¿Sobre qué temas te interesa leer?"
          hint="Opcional. Mejora la selección de artículos en tu plan."
          group
        >
          <CheckboxChips
            name="contentInterests"
            options={interestOptions}
            values={draft.contentInterests}
            onToggle={(value) => onToggleArray("contentInterests", value)}
            ariaLabel="Intereses de lectura"
          />
        </Field>

        <Field
          id="wellness-lifestyle"
          label="¿Qué estilo de vida te representa más? (hasta 2)"
          hint="Opcional."
          group
        >
          <CheckboxCards
            name="lifestyleTags"
            options={lifestyleOptions}
            values={draft.lifestyleTags}
            onToggle={(value) => onToggleArray("lifestyleTags", value, 2)}
            columns={1}
            ariaLabel="Estilo de vida"
          />
        </Field>
      </ProfileSection>
    </>
  );
}

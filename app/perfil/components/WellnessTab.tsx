'use client';

import { useMemo } from 'react';
import {
  DumbbellIcon,
  MoonIcon,
  SproutIcon,
  TargetIcon,
  UtensilsIcon,
} from '@animateicons/react/lucide';
import {
  DAILY_ROUTINE_OPTIONS,
  DIET_OPTIONS,
  DISABILITY_OPTIONS,
  GOAL_OPTIONS,
  LIFESTYLE_OPTIONS,
  OBSTACLE_OPTIONS,
  OTHER_RESTRICTION,
  PHYSICAL_ACTIVITY_OPTIONS,
  RESTRICTION_OPTIONS,
  SLEEP_OPTIONS,
  STRESS_OPTIONS,
  ensureOption,
  ensureOptions,
  type FieldErrors,
  type ProfileDraft,
} from '@/lib/user-profile';
import {
  CheckboxCards,
  CheckboxChips,
  ChoiceCards,
  ChoicePills,
  Field,
  ProfileSection,
  TextInput,
} from './controls';

export type WellnessField =
  | 'disability'
  | 'physicalActivity'
  | 'diet'
  | 'sleepQuality'
  | 'stress'
  | 'dailyRoutine'
  | 'lifestyle';

export default function WellnessTab({
  draft,
  errors,
  onChange,
  onToggleGoal,
  onToggleObstacle,
  onToggleRestriction,
  onOtherRestrictionChange,
}: {
  draft: ProfileDraft;
  errors: FieldErrors;
  onChange: (field: WellnessField, value: string) => void;
  onToggleGoal: (value: string) => void;
  onToggleObstacle: (value: string) => void;
  onToggleRestriction: (value: string) => void;
  onOtherRestrictionChange: (value: string) => void;
}) {
  const activityOptions = useMemo(
    () => ensureOption(PHYSICAL_ACTIVITY_OPTIONS, draft.physicalActivity),
    [draft.physicalActivity],
  );
  const dietOptions = useMemo(
    () => ensureOption(DIET_OPTIONS, draft.diet),
    [draft.diet],
  );
  const restrictionOptions = useMemo(
    () => ensureOptions(RESTRICTION_OPTIONS, draft.restrictions),
    [draft.restrictions],
  );
  const sleepOptions = useMemo(
    () => ensureOption(SLEEP_OPTIONS, draft.sleepQuality),
    [draft.sleepQuality],
  );
  const stressOptions = useMemo(
    () => ensureOption(STRESS_OPTIONS, draft.stress),
    [draft.stress],
  );
  const goalOptions = useMemo(
    () => ensureOptions(GOAL_OPTIONS, draft.objetivos),
    [draft.objetivos],
  );
  const obstacleOptions = useMemo(
    () => ensureOptions(OBSTACLE_OPTIONS, draft.obstaculos),
    [draft.obstaculos],
  );
  const routineOptions = useMemo(
    () => ensureOption(DAILY_ROUTINE_OPTIONS, draft.dailyRoutine),
    [draft.dailyRoutine],
  );
  const lifestyleOptions = useMemo(
    () => ensureOption(LIFESTYLE_OPTIONS, draft.lifestyle),
    [draft.lifestyle],
  );

  return (
    <>
      <ProfileSection
        icon={<DumbbellIcon size={17} />}
        title="Movimiento y cuerpo"
        description="Adaptamos la intensidad y el tipo de actividad a tu momento actual."
        tone="teal"
      >
        <Field
          id="wellness-disability"
          label="¿Tienes alguna limitación física que debamos considerar?"
          error={errors.disability}
          required
          group
        >
          <ChoicePills
            name="disability"
            options={DISABILITY_OPTIONS}
            value={draft.disability}
            onChange={(value) => onChange('disability', value)}
            ariaLabel="Limitación física"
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
            onChange={(value) => onChange('physicalActivity', value)}
            ariaLabel="Nivel de actividad física"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<UtensilsIcon size={17} />}
        title="Alimentación"
        description="Tus preferencias nos ayudan a proponerte recetas y planes que encajen contigo."
        tone="orange"
      >
        <Field
          id="wellness-diet"
          label="Tipo de alimentación"
          error={errors.diet}
          required
          group
        >
          <ChoiceCards
            name="diet"
            options={dietOptions}
            value={draft.diet}
            onChange={(value) => onChange('diet', value)}
            ariaLabel="Tipo de alimentación"
          />
        </Field>

        <Field
          id="wellness-restrictions"
          label="Restricciones o alergias alimentarias"
          error={errors.restrictions}
          hint='Marca "Ninguna restricción" si no tienes ninguna.'
          required
          group
        >
          <CheckboxCards
            name="restrictions"
            options={restrictionOptions}
            values={draft.restrictions}
            onToggle={onToggleRestriction}
            ariaLabel="Restricciones alimentarias"
          />
        </Field>

        {draft.restrictions.includes(OTHER_RESTRICTION) ? (
          <TextInput
            id="wellness-other-restriction"
            label="Especifica tu restricción"
            value={draft.otherRestriction}
            onChange={onOtherRestrictionChange}
            error={errors.otherRestriction}
            placeholder="Por ejemplo: alergia a los frutos secos"
            maxLength={120}
            required
          />
        ) : null}
      </ProfileSection>

      <ProfileSection
        icon={<MoonIcon size={17} />}
        title="Descanso y estrés"
        description="Conocer cómo duermes y cómo gestionas el estrés nos permite cuidar tu energía."
        tone="purple"
      >
        <Field
          id="wellness-sleep"
          label="¿Cómo es tu descanso habitual?"
          error={errors.sleepQuality}
          required
          group
        >
          <ChoiceCards
            name="sleepQuality"
            options={sleepOptions}
            value={draft.sleepQuality}
            onChange={(value) => onChange('sleepQuality', value)}
            columns={1}
            ariaLabel="Calidad del descanso"
          />
        </Field>

        <Field
          id="wellness-stress"
          label="¿Sientes estrés o ansiedad con frecuencia?"
          error={errors.stress}
          required
          group
        >
          <ChoiceCards
            name="stress"
            options={stressOptions}
            value={draft.stress}
            onChange={(value) => onChange('stress', value)}
            ariaLabel="Nivel de estrés"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<TargetIcon size={17} />}
        title="Objetivos y retos"
        description="Elige lo que quieres priorizar y lo que suele dificultarte mantener el ritmo."
        tone="gold"
      >
        <Field
          id="wellness-goals"
          label="¿Qué te gustaría priorizar en tu bienestar?"
          hint={
            draft.objetivos.length === 0
              ? 'Aún no has elegido objetivos. Puedes seleccionar varios.'
              : 'Puedes seleccionar más de un objetivo.'
          }
          group
        >
          <CheckboxCards
            name="objetivos"
            options={goalOptions}
            values={draft.objetivos}
            onToggle={onToggleGoal}
            ariaLabel="Objetivos de bienestar"
          />
        </Field>

        <Field
          id="wellness-obstacles"
          label="¿Qué suele dificultar que mantengas una rutina?"
          hint={
            draft.obstaculos.length === 0
              ? 'Aún no has elegido ningún obstáculo. Puedes seleccionar varios.'
              : 'Puedes seleccionar más de una opción.'
          }
          group
        >
          <CheckboxChips
            name="obstaculos"
            options={obstacleOptions}
            values={draft.obstaculos}
            onToggle={onToggleObstacle}
            ariaLabel="Obstáculos para mantener una rutina"
          />
        </Field>
      </ProfileSection>

      <ProfileSection
        icon={<SproutIcon size={17} />}
        title="Rutina y estilo de vida"
        description="El contexto de tu día a día nos ayuda a proponerte hábitos realistas."
        tone="teal"
      >
        <Field
          id="wellness-routine"
          label="¿Cómo describirías tu rutina diaria?"
          error={errors.dailyRoutine}
          required
          group
        >
          <ChoiceCards
            name="dailyRoutine"
            options={routineOptions}
            value={draft.dailyRoutine}
            onChange={(value) => onChange('dailyRoutine', value)}
            columns={1}
            ariaLabel="Rutina diaria"
          />
        </Field>

        <Field
          id="wellness-lifestyle"
          label="¿Cómo definirías tu estilo de vida?"
          error={errors.lifestyle}
          required
          group
        >
          <ChoiceCards
            name="lifestyle"
            options={lifestyleOptions}
            value={draft.lifestyle}
            onChange={(value) => onChange('lifestyle', value)}
            columns={1}
            ariaLabel="Estilo de vida"
          />
        </Field>
      </ProfileSection>
    </>
  );
}

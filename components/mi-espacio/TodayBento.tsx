'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useIconHover } from '@animateicons/react';
import { FADE_FAST } from '@/lib/ease';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { CheckIcon } from '@animateicons/react/lucide/check-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { RefreshCwIcon } from '@animateicons/react/lucide/refresh-cw-icon';
import { StarIcon } from '@animateicons/react/lucide/star-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import SpringCheck from '@/components/ui/SpringCheck';
import InlineAudioPlayer from './InlineAudioPlayer';
import { VitaliaShader } from '@/components/ui/VitaliaShader';
import {
  getContextualMeditation,
  getDailyReflection,
  getMealOfMoment,
  getMinutesFromDuration,
  pickGentlestRoutine,
} from './helpers';
import type {
  ChecklistItem,
  DietaItem,
  LecturaItem,
  MeditacionItem,
  MoodValue,
  RutinaItem,
  ScoreState,
} from './types';

interface GlobalRecipe {
  id: string;
  name?: string;
  title?: string;
  time?: string;
}

interface TodayBentoProps {
  scoreState: ScoreState;
  generating: boolean;
  onGenerateRecs: () => void;
  mood: MoodValue | null;
  isReturningAfterPause: boolean;
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  gratitude: string;
  onGratitudeChange: (v: string) => void;
  recRutinas: RutinaItem[];
  recDietas: DietaItem[];
  recetas?: GlobalRecipe[];
  recLecturas: LecturaItem[];
  meditaciones: MeditacionItem[];
  dailyRutina: RutinaItem | null;
  dailyLectura: LecturaItem | null;
  planError?: string | null;
  onGoToPlan: (filter?: 'rutinas' | 'meditacion' | 'dietas' | 'lecturas') => void;
}

type FocusMode = 'auto' | 'rutina' | 'lectura';

export default function TodayBento({
  scoreState,
  generating,
  onGenerateRecs,
  mood,
  isReturningAfterPause,
  checklist,
  onToggleChecklist,
  gratitude,
  onGratitudeChange,
  recRutinas,
  recDietas,
  recetas = [],
  recLecturas,
  meditaciones,
  dailyRutina,
  dailyLectura,
  planError,
  onGoToPlan,
}: TodayBentoProps) {
  const reduce = useReducedMotion() ?? false;
  const [focusMode, setFocusMode] = useState<FocusMode>('auto');
  const [gratitudeSaved, setGratitudeSaved] = useState(false);
  const returnBtnHover = useIconHover();
  const readNowHover = useIconHover();
  const cycleRoutineHover = useIconHover();
  const startRoutineHover = useIconHover();
  const cycleReadHover = useIconHover();
  const exploreHover = useIconHover();
  const nutritionLinkHover = useIconHover();
  const explorePlansHover = useIconHover();
  const gratitudeSubmitHover = useIconHover();

  const isLowEnergy = mood === 'baja_energia' || mood === 'dificil';
  const contextualMeditation = getContextualMeditation(meditaciones, mood);
  const mealOfMoment = getMealOfMoment(recDietas, recetas);
  const reflection = getDailyReflection();
  const gentleRoutine = pickGentlestRoutine(recRutinas) ?? dailyRutina;
  const activeRoutine = isLowEnergy ? gentleRoutine : dailyRutina;

  // Determine what to feature in the Hero Action Card
  const showReadingAsHero =
    focusMode === 'lectura' ||
    (focusMode === 'auto' && !activeRoutine && Boolean(dailyLectura));

  const heroRoutine = activeRoutine;
  const heroReading = dailyLectura ?? recLecturas[0] ?? null;

  const cycleFocus = () => {
    if (heroRoutine && heroReading) {
      setFocusMode((prev) => (prev === 'lectura' ? 'rutina' : 'lectura'));
    }
  };

  const completedChecklistCount = checklist.filter((c) => c.checked).length;

  return (
    <div className="me-today">
      {/* Gentle return banner after >= 3 days pause */}
      {isReturningAfterPause && (
        <div className="me-return-banner" role="status">
          <div className="me-return-copy">
            <strong>Te damos la bienvenida de nuevo.</strong>
            <span>
              Retomar también es parte del proceso. Empieza con algo breve de 1 a 5 minutos para volver a tu ritmo.
            </span>
          </div>
          {contextualMeditation && (
            <button
              type="button"
              className="me-return-btn"
              onClick={() => onGoToPlan('meditacion')}
              {...returnBtnHover.triggerProps}
            >
              Ver pausas breves
              <ChevronRightIcon ref={returnBtnHover.ref} size={16} aria-hidden />
            </button>
          )}
        </div>
      )}

      {/* Empty or error personalized scores prompt */}
      {(scoreState === 'empty' || scoreState === 'error') && (
        <div className="me-empty-plan-banner" role={scoreState === 'error' ? 'alert' : undefined}>
          <div className="me-empty-plan-icon" aria-hidden>
            <StarIcon size={22} />
          </div>
          <div className="me-empty-plan-text">
            <h3>
              {scoreState === 'error'
                ? 'No pudimos cargar tu plan personalizado'
                : 'Aún no tienes recomendaciones generadas'}
            </h3>
            <p>
              {scoreState === 'error'
                ? planError ?? 'Ocurrió un problema al generar tus recomendaciones. Inténtalo de nuevo.'
                : 'Genera tu selección personalizada de rutinas, meditaciones, alimentación y lecturas según tu perfil de bienestar.'}
            </p>
          </div>
          <button
            type="button"
            id="btn-generate-recommendations"
            className="me-primary-btn"
            onClick={onGenerateRecs}
            disabled={generating}
          >
            {generating
              ? 'Generando tu plan…'
              : scoreState === 'error'
                ? 'Reintentar'
                : 'Generar mis recomendaciones'}
          </button>
        </div>
      )}

      {/* ── ROW 1: Asymmetric Bento (Hero Action + Daily Micro-Actions) ── */}
      <div className="me-bento-row-top">
        {/* Hero Action Card */}
        <AnimatePresence mode="wait" initial={false}>
        {scoreState === 'loading' ? (
          <motion.div
            key="hero-loading"
            className="me-skeleton-card me-skeleton-card--hero"
            aria-hidden
            initial={false}
          />
        ) : (showReadingAsHero && heroReading) || heroRoutine ? (
          <motion.article
            key="hero-action"
            className={`me-hero-card ${showReadingAsHero && heroReading ? 'me-hero-card--reading' : 'me-hero-card--routine'}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            {/* Background gradients crossfade for a soft morph */}
            <AnimatePresence initial={false}>
              {showReadingAsHero && heroReading ? (
                <motion.div
                  key="bg-reading"
                  className="me-hero-bg"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  style={{
                    background:
                      'radial-gradient(circle at 90% 12%, rgba(128, 202, 205, 0.44) 0%, transparent 54%), radial-gradient(circle at 14% 86%, rgba(181, 113, 222, 0.32) 0%, transparent 56%), linear-gradient(135deg, #7498ea 0%, #4b6cb7 55%, #345294 100%)',
                  }}
                />
              ) : (
                <motion.div
                  key="bg-routine"
                  className="me-hero-bg"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  style={{
                    background:
                      'radial-gradient(circle at 90% 12%, rgba(244, 162, 97, 0.45) 0%, transparent 52%), radial-gradient(circle at 12% 88%, rgba(128, 202, 205, 0.34) 0%, transparent 55%), linear-gradient(135deg, #c189ec 0%, #9652cc 54%, #7539a6 100%)',
                  }}
                />
              )}
            </AnimatePresence>

            {/* Shader backgrounds crossfade for a soft morph */}
            <AnimatePresence initial={false}>
              {showReadingAsHero && heroReading ? (
                <motion.div
                  key="shader-reading"
                  className="me-card-shader"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.42 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                  <VitaliaShader
                    variant="organic-bloom"
                    palette="intense-blue"
                    speed={0.45}
                    intensity={0.8}
                    grain={1.1}
                    zoom={1.05}
                    offsetY={0.05}
                    budgetGroup="page-hero"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="shader-routine"
                  className="me-card-shader"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.35 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                  <VitaliaShader
                    variant="organic-bloom"
                    palette="monochrome-violet"
                    speed={0.5}
                    intensity={0.75}
                    grain={1.2}
                    zoom={1.05}
                    budgetGroup="page-hero"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="me-hero-head">
              <div style={{ display: 'grid', flex: 1, minWidth: 0 }}>
                <AnimatePresence initial={false}>
                  <motion.h2
                    key={showReadingAsHero && heroReading ? 'head-reading' : 'head-routine'}
                    className="me-card-title"
                    style={{ gridArea: '1 / 1' }}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(5px)' }}
                    animate={reduce ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(5px)' }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                  >
                    {showReadingAsHero && heroReading ? 'Lectura del día' : 'Rutina recomendada'}
                  </motion.h2>
                </AnimatePresence>
              </div>

              {(showReadingAsHero && heroReading ? heroReading.readingTime : heroRoutine?.duration) && (
                <span className="me-card-timer me-card-timer--on-gradient">
                  <ClockIcon size={13} aria-hidden />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={showReadingAsHero && heroReading ? `read-${heroReading.readingTime ?? heroReading.slug}` : `rut-${heroRoutine?.duration ?? 'none'}`}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, filter: 'blur(4px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, filter: 'blur(4px)' }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      style={{ display: 'inline-block' }}
                    >
                      {showReadingAsHero && heroReading
                        ? `${getMinutesFromDuration(heroReading.readingTime)} min`
                        : `${getMinutesFromDuration(heroRoutine?.duration)} min`}
                    </motion.span>
                  </AnimatePresence>
                </span>
              )}
            </div>

            <div className="me-hero-content">
              <div className="me-hero-morph-slot">
                <AnimatePresence initial={false}>
                  {showReadingAsHero && heroReading ? (
                    <motion.h3
                      key={`reading-title-${heroReading.slug}`}
                      className="me-hero-title"
                      style={{ gridArea: '1 / 1' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {heroReading.title}
                    </motion.h3>
                  ) : (
                    <motion.h3
                      key={`routine-title-${heroRoutine?.slug ?? 'none'}`}
                      className="me-hero-title"
                      style={{ gridArea: '1 / 1' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {heroRoutine?.title}
                    </motion.h3>
                  )}
                </AnimatePresence>
              </div>

              <div className="me-hero-morph-slot">
                <AnimatePresence initial={false}>
                  {showReadingAsHero && heroReading ? (
                    <motion.div
                      key="actions-reading"
                      className="me-hero-actions"
                      style={{ gridArea: '1 / 1', alignSelf: 'end' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                      transition={{ duration: 0.26, ease: 'easeOut' }}
                    >
                      <Link href={`/blog/${heroReading.slug}`} className="me-primary-btn" {...readNowHover.triggerProps}>
                        Leer ahora
                        <ChevronRightIcon ref={readNowHover.ref} size={17} aria-hidden />
                      </Link>
                      {heroRoutine && (
                        <button type="button" className="me-ghost-btn" onClick={cycleFocus} {...cycleRoutineHover.triggerProps}>
                          <RefreshCwIcon ref={cycleRoutineHover.ref} size={14} aria-hidden />
                          Ver rutina del día
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="actions-routine"
                      className="me-hero-actions"
                      style={{ gridArea: '1 / 1', alignSelf: 'end' }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
                      transition={{ duration: 0.26, ease: 'easeOut' }}
                    >
                      <Link href={`/rutinas/${heroRoutine?.slug ?? ''}`} className="me-primary-btn" {...startRoutineHover.triggerProps}>
                        Empezar rutina
                        <ChevronRightIcon ref={startRoutineHover.ref} size={17} aria-hidden />
                      </Link>
                      {heroReading && (
                        <button type="button" className="me-ghost-btn" onClick={cycleFocus} {...cycleReadHover.triggerProps}>
                          <RefreshCwIcon ref={cycleReadHover.ref} size={14} aria-hidden />
                          Prefiero leer algo
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.article>
        ) : (
          <motion.article
            key="hero-calm"
            className="me-hero-card me-hero-card--calm"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            <div className="me-hero-head">
              <h2 className="me-card-title">Tu espacio diario</h2>
            </div>
            <div className="me-hero-content">
              <h3 className="me-hero-title">Explora tu plan de bienestar</h3>
              <p className="me-hero-desc">
                Encuentra rutinas adaptadas, meditaciones guiadas y opciones de nutrición pensadas para tu ritmo.
              </p>
              <div className="me-hero-actions">
                <button type="button" className="me-primary-btn" onClick={() => onGoToPlan()} {...exploreHover.triggerProps}>
                  Explorar recursos
                  <ChevronRightIcon ref={exploreHover.ref} size={17} aria-hidden />
                </button>
              </div>
            </div>
          </motion.article>
        )}
        </AnimatePresence>

        {/* Right Card: Personalized Micro-Actions Checklist */}
        <section className="me-checklist-card" aria-label="Pequeñas acciones de hoy">
          <div className="me-card-head">
            <h2 className="me-card-title">Pequeñas acciones para hoy</h2>
            <span className="me-checklist-counter">
              {completedChecklistCount}/{checklist.length}
            </span>
          </div>

          <div className="me-checklist-items">
            {checklist.map((item) => (
              <SpringCheck
                key={item.id}
                label={item.text}
                checked={item.checked}
                onChange={() => onToggleChecklist(item.id)}
                strike="left"
                boxSize={20}
                boxRadius={6}
                doneOpacity={0.45}
                className={`me-checklist-item${item.checked ? ' is-checked' : ''}`}
              />
            ))}
          </div>
        </section>
      </div>

      {/* ── ROW 2: 3-column Bento (Inline Meditation, Meal of Moment, Reflection + Gratitude) ── */}
      <div className="me-bento-row-bottom">
        {/* 1. Inline Meditation Player */}
        <section className="me-bento-slot me-bento-slot--meditation" aria-label="Meditación">
          <div className="me-card-head">
            <h2 className="me-card-title">Meditación</h2>
            <div className="me-card-head-aside">
              {contextualMeditation && (
                <span className="me-card-timer">
                  <ClockIcon size={13} aria-hidden />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={contextualMeditation.duration}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, filter: 'blur(4px)' }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, filter: 'blur(4px)' }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      style={{ display: 'inline-block' }}
                    >
                      {getMinutesFromDuration(contextualMeditation.duration)} min
                    </motion.span>
                  </AnimatePresence>
                </span>
              )}
            </div>
          </div>
          {contextualMeditation && (
            <InlineAudioPlayer
              meditation={contextualMeditation}
              embedded
              hideEyebrow
            />
          )}
        </section>

        {/* 2. Practical Meal / Nutrition of the Moment */}
        <section className="me-nutrition-card" aria-label="Alimentación">
          <div className="me-card-shader" aria-hidden="true" style={{ opacity: 0.35 }}>
            <VitaliaShader
              variant="flowing-folds"
              palette="monochrome-coral"
              speed={0.45}
              intensity={0.7}
              grain={1.2}
              zoom={1.1}
              priority="ambient"
              budgetGroup="resource-cards"
            />
          </div>
          <div className="me-card-head">
            <h2 className="me-card-title">Alimentación</h2>
            <div className="me-card-head-aside">
              {mealOfMoment?.recipeTime && (
                <span className="me-card-timer">
                  <ClockIcon size={13} aria-hidden />
                  {getMinutesFromDuration(mealOfMoment.recipeTime)} min
                </span>
              )}
            </div>
          </div>

          {scoreState === 'loading' ? (
            <div className="me-skeleton-card" style={{ minHeight: '140px' }} aria-hidden />
          ) : mealOfMoment ? (
            <Link
              href={
                mealOfMoment.recipeId
                  ? `/dietas/${mealOfMoment.dietSlug}?recipe=${encodeURIComponent(mealOfMoment.recipeId)}`
                  : `/dietas/${mealOfMoment.dietSlug}`
              }
              className="me-nutrition-link"
              {...nutritionLinkHover.triggerProps}
            >
              <div className="me-nutrition-copy">
                <h3 className="me-nutrition-title">{mealOfMoment.recipeTitle}</h3>
                <p className="me-nutrition-plan">De tu plan: {mealOfMoment.dietTitle}</p>
              </div>
              <div className="me-nutrition-footer">
                <span className="me-primary-btn me-primary-btn--sm">
                  Ver receta
                  <ChevronRightIcon ref={nutritionLinkHover.ref} size={15} aria-hidden />
                </span>
              </div>
            </Link>
          ) : (
            <div className="me-nutrition-empty">
              <p>Explora recetas equilibradas pensadas para tu bienestar.</p>
              <Link href="/dietas" className="me-resource-cta" {...explorePlansHover.triggerProps}>
                Explorar recetas
                <ChevronRightIcon ref={explorePlansHover.ref} size={15} aria-hidden />
              </Link>
            </div>
          )}
        </section>

        {/* 3. Daily Reflection + Gratitude */}
        <section className="me-reflection-card" aria-label="Reflexión del día">
          <div className="me-card-head">
            <h2 className="me-card-title">Reflexión del día</h2>
          </div>
          <blockquote className="me-reflection-quote">“{reflection}”</blockquote>

          <form
            className="me-gratitude-box"
            onSubmit={(e) => {
              e.preventDefault();
              if (!gratitude.trim()) return;
              onGratitudeChange(gratitude.trim());
              setGratitudeSaved(true);
            }}
          >
            <label htmlFor="gratitude-input" className="me-gratitude-label">
              <HeartIcon size={13} aria-hidden />
              ¿Qué agradeces hoy?
            </label>
            <div className="me-gratitude-field">
              <input
                id="gratitude-input"
                type="text"
                value={gratitude}
                onChange={(e) => {
                  onGratitudeChange(e.target.value);
                  setGratitudeSaved(false);
                }}
                placeholder="Escribe algo breve de tu día…"
                maxLength={120}
                className="me-gratitude-input"
              />
              <button
                type="submit"
                className={`me-gratitude-submit ${gratitudeSaved ? 'is-saved' : ''}`}
                aria-label={gratitudeSaved ? 'Gratitud guardada' : 'Guardar gratitud'}
                disabled={!gratitude.trim()}
                {...gratitudeSubmitHover.triggerProps}
              >
                {gratitudeSaved ? <CheckIcon ref={gratitudeSubmitHover.ref} size={14} aria-hidden /> : <ChevronRightIcon ref={gratitudeSubmitHover.ref} size={16} aria-hidden />}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

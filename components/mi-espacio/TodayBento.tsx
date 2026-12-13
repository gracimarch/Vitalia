'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useIconHover } from '@animateicons/react';
import { FADE_FAST, SPRING_SOFT } from '@/lib/ease';
import {
  ChevronRightIcon,
  CheckIcon,
  ClockIcon,
  RefreshCwIcon,
  StarIcon,
  HeartIcon,
} from '@animateicons/react/lucide';
import InlineAudioPlayer from './InlineAudioPlayer';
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
        ) : showReadingAsHero && heroReading ? (
          <motion.article
            key={`reading-${heroReading.slug}`}
            className="me-hero-card me-hero-card--reading"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            <div className="me-hero-head">
              <h2 className="me-card-title">Lectura del día</h2>
              {heroReading.readingTime && (
                <span className="me-card-timer me-card-timer--on-gradient">
                  <ClockIcon size={13} aria-hidden />
                  {getMinutesFromDuration(heroReading.readingTime)} min
                </span>
              )}
            </div>
            <div className="me-hero-content">
              <h3 className="me-hero-title">{heroReading.title}</h3>
              <div className="me-hero-actions">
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
              </div>
            </div>
          </motion.article>
        ) : heroRoutine ? (
          <motion.article
            key={`routine-${heroRoutine.slug}`}
            className="me-hero-card me-hero-card--routine"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            <div className="me-hero-head">
              <h2 className="me-card-title">Rutina recomendada</h2>
              <span className="me-card-timer me-card-timer--on-gradient">
                <ClockIcon size={13} aria-hidden />
                {getMinutesFromDuration(heroRoutine.duration)} min
              </span>
            </div>

            <div className="me-hero-content">
              <h3 className="me-hero-title">{heroRoutine.title}</h3>

              <div className="me-hero-actions">
                <Link href={`/rutinas/${heroRoutine.slug}`} className="me-primary-btn" {...startRoutineHover.triggerProps}>
                  Empezar rutina
                  <ChevronRightIcon ref={startRoutineHover.ref} size={17} aria-hidden />
                </Link>
                {heroReading && (
                  <button type="button" className="me-ghost-btn" onClick={cycleFocus} {...cycleReadHover.triggerProps}>
                    <RefreshCwIcon ref={cycleReadHover.ref} size={14} aria-hidden />
                    Prefiero leer algo
                  </button>
                )}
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
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={item.checked}
                onClick={() => onToggleChecklist(item.id)}
                className={`me-checklist-item ${item.checked ? 'is-checked' : ''}`}
              >
                <span className="me-checklist-box" aria-hidden>
                  <AnimatePresence initial={false}>
                    {item.checked ? (
                      <motion.span
                        key="check"
                        className="me-checklist-check"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                        transition={reduce ? { duration: 0 } : SPRING_SOFT}
                      >
                        <CheckIcon size={13} />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </span>
                <span className="me-checklist-label">{item.text}</span>
              </button>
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
                  {getMinutesFromDuration(contextualMeditation.duration)} min
                </span>
              )}
            </div>
          </div>
          {contextualMeditation && (
            <InlineAudioPlayer
              key={contextualMeditation.id}
              meditation={contextualMeditation}
              embedded
              hideEyebrow
            />
          )}
        </section>

        {/* 2. Practical Meal / Nutrition of the Moment */}
        <section className="me-nutrition-card" aria-label="Alimentación">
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
                <p className="me-nutrition-meal">{mealOfMoment.mealLabel}</p>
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

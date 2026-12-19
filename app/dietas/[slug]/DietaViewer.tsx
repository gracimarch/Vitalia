'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  FADE_EXIT,
  FADE_FAST,
  OVERLAY_FADE,
  SPRING_LAYOUT,
  SPRING_POPOVER,
  SPRING_SHEET,
} from '@/lib/ease';
import { BookmarkIcon } from '@animateicons/react/lucide/bookmark-icon';
import { CalendarIcon } from '@animateicons/react/lucide/calendar-icon';
import { CheckIcon } from '@animateicons/react/lucide/check-icon';
import { ChevronDownIcon } from '@animateicons/react/lucide/chevron-down-icon';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { CoffeeIcon } from '@animateicons/react/lucide/coffee-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { InfoIcon } from '@animateicons/react/lucide/info-icon';
import { MoonIcon } from '@animateicons/react/lucide/moon-icon';
import { SlidersHorizontalIcon } from '@animateicons/react/lucide/sliders-horizontal-icon';
import { SunIcon } from '@animateicons/react/lucide/sun-icon';
import { UtensilsIcon } from '@animateicons/react/lucide/utensils-icon';
import { XIcon } from '@animateicons/react/lucide/x-icon';
import BackPill from '@/components/ui/BackPill';
import Pill, { type PillVariant } from '@/components/ui/Pill';
import DietCalendar, { SavedSchedule } from './DietCalendar';
import { normalizeImg } from '@/lib/content-helpers';

interface Recipe {
  id: string;
  name?: string;
  title?: string;
  time?: string;
  prep_time?: number | string;
  url?: string;
  image?: string;
  ingredients?: string[];
  recipe?: string[];
  instructions?: string;
}

interface MealOption {
  type?: string;
  name?: string;
  description?: string;
  recipeIds?: string[];
}

interface ScheduleStage {
  name: string;
  meals?: MealOption[];
}

interface Dieta {
  slug: string;
  title: string;
  type: string;
  duration: string;
  introduction?: string;
  image: string;
  schedule?: ScheduleStage[];
  recipes?: Recipe[];
  variations?: { type: string; description: string }[];
}

interface DietaViewerProps {
  dieta: Dieta;
  globalRecipes: Recipe[];
}

const FOOD_FALLBACK_IMG =
  'https://d3p3fw3rutb1if.cloudfront.net/photos/21959b22-63f4-4557-add8-55eb1586a369';

const DAYS_ES = [
  'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
  'miercoles', 'sabado',
];
const WEEKDAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT_MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function formatDietType(type: string): string {
  const raw = type.includes(':')
    ? type.split(':').slice(1).join(':').trim()
    : type.trim();
  if (!raw) return 'Nutrición';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatShortSchedule(schedule: SavedSchedule | null): string | null {
  if (!schedule) return null;
  const iso = schedule.date || schedule.startDate;
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${SHORT_MONTHS_ES[d.getMonth()]}`;
}

function getMealMomentKey(mealName: string) {
  const l = mealName.toLowerCase();
  if (l.includes('desayuno')) return 'desayuno';
  if (l.includes('almuerzo') || l.includes('comida')) return 'almuerzo';
  if (l.includes('snack') || l.includes('merienda')) return 'snack';
  if (l.includes('cena')) return 'cena';
  return 'default';
}

function getMealMomentVariant(mealName: string): PillVariant {
  const key = getMealMomentKey(mealName);
  if (key === 'desayuno') return 'orange';
  if (key === 'almuerzo') return 'turquoise';
  if (key === 'snack') return 'blue';
  return 'violet';
}

function getMealTimeLabel(label: string) {
  const l = label.toLowerCase();
  if (l.includes('desayuno')) return '7–10 AM';
  if (l.includes('almuerzo') || l.includes('comida')) return '12–2 PM';
  if (l.includes('snack') || l.includes('merienda')) return '3–5 PM';
  if (l.includes('cena')) return '7–9 PM';
  return '';
}

function MealMomentIcon({ mealName }: { mealName: string }) {
  const l = mealName.toLowerCase();
  if (l.includes('desayuno')) return <SunIcon size={15} aria-hidden />;
  if (l.includes('almuerzo') || l.includes('comida')) return <UtensilsIcon size={15} aria-hidden />;
  if (l.includes('snack') || l.includes('merienda')) return <CoffeeIcon size={15} aria-hidden />;
  if (l.includes('cena')) return <MoonIcon size={15} aria-hidden />;
  if (l.includes('opción')) return <HeartIcon size={15} aria-hidden />;
  return <UtensilsIcon size={15} aria-hidden />;
}

export default function DietaViewer({ dieta, globalRecipes }: DietaViewerProps) {
  const reduce = useReducedMotion() ?? false;
  const [activeTab, setActiveTab] = useState<'plan' | 'recetas'>('plan');
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [introOpen, setIntroOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [savedSchedule, setSavedSchedule] = useState<SavedSchedule | null>(null);

  const filterWrapRef = useRef<HTMLDivElement>(null);
  const calendarWrapRef = useRef<HTMLDivElement>(null);

  const schedule = useMemo(() => dieta.schedule || [], [dieta.schedule]);
  const multiDay = useMemo(
    () => schedule.length > 0 && DAYS_ES.includes(schedule[0].name.toLowerCase()),
    [schedule]
  );

  const isSinglePlanDiario =
    schedule.length === 1 && schedule[0]?.name?.toLowerCase() === 'plan diario';

  const stageCountLabel = useMemo(() => {
    const count = schedule.length;
    if (count === 0) return '';
    if (isSinglePlanDiario) {
      return `${schedule[0]?.meals?.length || 0} comidas`;
    }
    if (count > 1 && ['lunes', 'sábado', 'sabado'].includes(schedule[0]?.name?.toLowerCase())) {
      return `${count} días`;
    }
    return `${count} comidas`;
  }, [schedule, isSinglePlanDiario]);

  const calendarMode: 'single' | 'week' = useMemo(() => {
    const dur = (dieta.duration || '').toLowerCase();
    if (dur.includes('semana') || dur.includes('5 días') || multiDay) return 'week';
    return 'single';
  }, [dieta.duration, multiDay]);

  const getRecipeDetails = useCallback(
    (rId: string): Recipe | null => {
      const globalRec = globalRecipes.find((m) => m.id === rId);
      if (globalRec) return globalRec;
      const localRec = dieta.recipes?.find((r) => r.id === rId);
      if (localRec) return localRec;
      return null;
    },
    [globalRecipes, dieta.recipes]
  );

  const allRecipes = useMemo(() => {
    const ids = new Set<string>();
    schedule.forEach((day) => {
      day.meals?.forEach((option) => {
        option.recipeIds?.forEach((id) => ids.add(id));
      });
    });
    return Array.from(ids)
      .map((id) => getRecipeDetails(id))
      .filter((r): r is Recipe => r !== null);
  }, [schedule, getRecipeDetails]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`vitalia_plan_schedule_${dieta.slug}`);
      if (raw) {
        const parsed: SavedSchedule = JSON.parse(raw);
        queueMicrotask(() => setSavedSchedule(parsed));
      }
    } catch {
      /* ignore corrupted storage */
    }
  }, [dieta.slug]);

  const handleCloseRecipe = useCallback(() => {
    setSelectedRecipe(null);
  }, []);

  const handleOpenRecipe = (recipeId: string) => {
    const recipe = getRecipeDetails(recipeId);
    if (recipe) {
      setCheckedIngredients({});
      setSelectedRecipe(recipe);
    }
  };

  const searchParams = useSearchParams();

  useEffect(() => {
    const recipeId = searchParams.get('recipe') || searchParams.get('receta');
    if (!recipeId) return;
    const recipe = getRecipeDetails(recipeId);
    if (recipe) {
      queueMicrotask(() => {
        setCheckedIngredients({});
        setSelectedRecipe(recipe);
      });
    }
  }, [searchParams, getRecipeDetails]);

  useEffect(() => {
    if (selectedRecipe) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedRecipe]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedRecipe) {
          handleCloseRecipe();
        } else if (calendarOpen) {
          setCalendarOpen(false);
        } else if (filterOpen) {
          setFilterOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRecipe, calendarOpen, filterOpen, handleCloseRecipe]);

  useEffect(() => {
    if (!filterOpen && !calendarOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (filterOpen && filterWrapRef.current && !filterWrapRef.current.contains(target)) {
        setFilterOpen(false);
      }
      if (calendarOpen && calendarWrapRef.current && !calendarWrapRef.current.contains(target)) {
        setCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [filterOpen, calendarOpen]);

  const getImageUrl = (recipe?: Recipe | null) => {
    const raw = recipe?.image || recipe?.url;
    if (!raw) return FOOD_FALLBACK_IMG;
    return normalizeImg(raw);
  };

  const getRecipeTime = (recipe?: Recipe | null) => {
    if (!recipe) return '';
    if (recipe.time) return recipe.time;
    if (recipe.prep_time) return `Listo en ${recipe.prep_time} min`;
    return '';
  };

  const getDayPillLabel = (stage: ScheduleStage, idx: number) => {
    if (multiDay && savedSchedule?.startDate) {
      const start = new Date(`${savedSchedule.startDate}T00:00:00`);
      const current = new Date(start);
      current.setDate(current.getDate() + idx);
      return WEEKDAY_LABELS[current.getDay()];
    }
    return stage.name;
  };

  const checkedCount = useMemo(
    () => Object.values(checkedIngredients).filter(Boolean).length,
    [checkedIngredients]
  );

  const toggleIngredient = (idx: number) => {
    setCheckedIngredients((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const activeStage = schedule[activeDayIndex];
  const renderMealsAsSections = multiDay || isSinglePlanDiario;
  const heroThumbUrl = normalizeImg(dieta.image);
  const scheduledBadge = formatShortSchedule(savedSchedule);
  const hasVariations = Boolean(dieta.variations && dieta.variations.length > 0);

  const renderRecipeRow = (rId: string, keyPrefix: string) => {
    const recipe = getRecipeDetails(rId);
    if (!recipe) return null;
    const title = recipe.name || recipe.title || 'Receta';
    const imgUrl = getImageUrl(recipe);
    const timeStr = getRecipeTime(recipe);
    const ingCount = recipe.ingredients?.length || 0;

    return (
      <button
        key={`${keyPrefix}-${rId}`}
        type="button"
        className="meal-row"
        onClick={() => handleOpenRecipe(rId)}
      >
        <div className="meal-row__thumb">
          <img
            src={imgUrl}
            alt={title}
            className="meal-row__photo"
            onError={(e) => {
              const img = e.currentTarget;
              if (img.src !== FOOD_FALLBACK_IMG) {
                img.src = FOOD_FALLBACK_IMG;
              }
            }}
          />
        </div>
        <div className="meal-row__body">
          <span className="meal-row__title">{title}</span>
          {(timeStr || ingCount > 0) && (
            <span className="meal-row__meta">
              {timeStr && (
                <span className="meal-row__meta-item">
                  <ClockIcon size={13} aria-hidden />
                  <span>{timeStr}</span>
                </span>
              )}
              {timeStr && ingCount > 0 && <span aria-hidden>·</span>}
              {ingCount > 0 && <span>{ingCount} ingredientes</span>}
            </span>
          )}
        </div>
        <span className="meal-row__go" aria-hidden>
          <ChevronRightIcon size={17} />
        </span>
      </button>
    );
  };

  return (
    <div className="diet-shell">
      <BackPill fallbackHref="/dietas" />

      {/* HERO SECTION (structured like routine's first screen) */}
      <header className="diet-hero">
        <div className="diet-hero__header">
          <div className="diet-hero__meta">
            {dieta.type && (
              <Pill variant="article">{formatDietType(dieta.type)}</Pill>
            )}
            {dieta.duration && (
              <Pill variant="article" icon={<ClockIcon size={14} aria-hidden />}>
                {dieta.duration}
              </Pill>
            )}
            {stageCountLabel && (
              <Pill variant="article" icon={<UtensilsIcon size={14} aria-hidden />}>
                {stageCountLabel}
              </Pill>
            )}
          </div>

          <h1 className="diet-hero__title">{dieta.title}</h1>

          <div className="diet-hero__actions">
            <div className="diet-popover-anchor" ref={calendarWrapRef}>
              <button
                type="button"
                className={`diet-action-pill diet-action-pill--primary ${scheduledBadge ? 'is-scheduled' : ''} ${calendarOpen ? 'is-open' : ''}`}
                aria-expanded={calendarOpen}
                onClick={() => {
                  setFilterOpen(false);
                  setCalendarOpen((o) => !o);
                }}
              >
                <CalendarIcon size={15} aria-hidden />
                <span>{scheduledBadge ? `Programado · ${scheduledBadge}` : 'Programar plan'}</span>
              </button>

              <AnimatePresence>
                {calendarOpen && (
                  <motion.div
                    className="diet-popover diet-popover--calendar"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                    animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98, transition: FADE_EXIT }}
                    transition={reduce ? { duration: 0 } : SPRING_POPOVER}
                  >
                    <DietCalendar
                      slug={dieta.slug}
                      mode={calendarMode}
                      onScheduleChange={setSavedSchedule}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {hasVariations && (
              <div className="diet-popover-anchor" ref={filterWrapRef}>
                <button
                  type="button"
                  className={`diet-action-pill ${filterOpen ? 'is-open' : ''}`}
                  aria-expanded={filterOpen}
                  onClick={() => {
                    setCalendarOpen(false);
                    setFilterOpen((o) => !o);
                  }}
                >
                  <SlidersHorizontalIcon size={15} aria-hidden />
                  <span>Adaptar plan</span>
                </button>

                <AnimatePresence>
                  {filterOpen && (
                    <motion.div
                      className="diet-popover diet-popover--adapt"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98, transition: FADE_EXIT }}
                      transition={reduce ? { duration: 0 } : SPRING_POPOVER}
                    >
                      <div className="diet-popover__head">
                        <span>Opciones para adaptar este plan</span>
                        <button
                          type="button"
                          className="diet-popover__close"
                          onClick={() => setFilterOpen(false)}
                          aria-label="Cerrar opciones"
                        >
                          <XIcon size={15} aria-hidden />
                        </button>
                      </div>
                      <div className="diet-variations-list">
                        {dieta.variations!.map((v, i) => (
                          <div key={i} className="diet-variation-item">
                            <strong>{v.type}</strong>
                            <p>{v.description}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {dieta.introduction && (
              <button
                type="button"
                className={`diet-intro-toggle ${introOpen ? 'is-open' : ''}`}
                aria-expanded={introOpen}
                onClick={() => setIntroOpen((o) => !o)}
              >
                <InfoIcon size={14} aria-hidden />
                <span>{introOpen ? 'Ocultar guía' : 'Sobre este plan'}</span>
                <ChevronDownIcon
                  size={14}
                  aria-hidden
                  className={`diet-intro-toggle__chev ${introOpen ? 'is-open' : ''}`}
                />
              </button>
            )}
          </div>

          {dieta.introduction && (
            <AnimatePresence initial={false}>
              {introOpen && (
                <motion.div
                  className="diet-intro-body"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={reduce ? { duration: 0 } : FADE_FAST}
                >
                  <div
                    className="diet-intro-html"
                    dangerouslySetInnerHTML={{ __html: dieta.introduction }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        <figure className="diet-hero__media">
          <img
            src={heroThumbUrl}
            alt={dieta.title}
            className="diet-hero__img"
            onError={(e) => {
              const img = e.currentTarget;
              if (img.src !== FOOD_FALLBACK_IMG) {
                img.src = FOOD_FALLBACK_IMG;
              }
            }}
          />
        </figure>
      </header>

      {/* SEGMENTED TABS */}
      <nav className="diet-segmented" role="tablist" aria-label="Secciones del plan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'plan'}
          className={`diet-segmented__btn ${activeTab === 'plan' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('plan')}
        >
          {activeTab === 'plan' && (
            <motion.span
              layoutId="diet-tab-pill"
              className="diet-segmented__pill"
              transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
            />
          )}
          <span className="diet-segmented__label">
            <CalendarIcon size={15} aria-hidden />
            <span>Plan diario</span>
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'recetas'}
          className={`diet-segmented__btn ${activeTab === 'recetas' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('recetas')}
        >
          {activeTab === 'recetas' && (
            <motion.span
              layoutId="diet-tab-pill"
              className="diet-segmented__pill"
              transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
            />
          )}
          <span className="diet-segmented__label">
            <BookmarkIcon size={15} aria-hidden />
            <span>Recetas ({allRecipes.length})</span>
          </span>
        </button>
      </nav>

      {/* MAIN CONTENT */}
      <main className="diet-main">
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'plan' ? (
            <motion.section
              key="plan"
              role="tabpanel"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reduce ? { duration: 0 } : FADE_FAST}
            >
              {schedule.length > 1 && (
                <div className="diet-days" role="tablist" aria-label="Días o momentos">
                  {schedule.map((stage, idx) => (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={activeDayIndex === idx}
                      className={`diet-day-pill ${activeDayIndex === idx ? 'is-active' : ''}`}
                      onClick={() => setActiveDayIndex(idx)}
                    >
                      {getDayPillLabel(stage, idx)}
                    </button>
                  ))}
                </div>
              )}

              {activeStage && (
                <div className="diet-moments" key={activeDayIndex}>
                  {renderMealsAsSections ? (
                    activeStage.meals?.map((meal, mealIdx) => {
                      const label = meal.type || meal.name || `Comida ${mealIdx + 1}`;
                      const timeHint = getMealTimeLabel(label);

                      return (
                        <div key={mealIdx} className="diet-moment">
                          <div className="diet-moment__head">
                            <Pill
                              variant={getMealMomentVariant(label)}
                              size="sm"
                              icon={<MealMomentIcon mealName={label} />}
                            >
                              {label}
                            </Pill>
                            {timeHint && <span className="diet-moment__time">{timeHint}</span>}
                          </div>
                          <div className="diet-moment__list">
                            {meal.recipeIds?.map((rId, rIdx) =>
                              renderRecipeRow(rId, `${mealIdx}-${rIdx}`)
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="diet-moment">
                      <div className="diet-moment__head">
                        <Pill
                          variant={getMealMomentVariant(activeStage.name)}
                          size="sm"
                          icon={<MealMomentIcon mealName={activeStage.name} />}
                        >
                          {activeStage.name}
                        </Pill>
                        {getMealTimeLabel(activeStage.name) && (
                          <span className="diet-moment__time">
                            {getMealTimeLabel(activeStage.name)}
                          </span>
                        )}
                      </div>

                      <div className="diet-moment__list">
                        {activeStage.meals?.map((option, optIdx) => (
                          <React.Fragment key={optIdx}>
                            {optIdx > 0 && (
                              <div className="diet-or-divider">
                                <span>o también puedes elegir</span>
                              </div>
                            )}
                            {option.recipeIds?.map((rId, rIdx) =>
                              renderRecipeRow(rId, `${optIdx}-${rIdx}`)
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.section>
          ) : (
            <motion.section
              key="recetas"
              role="tabpanel"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reduce ? { duration: 0 } : FADE_FAST}
            >
              <div className="diet-recipes-grid">
                {allRecipes.map((recipe) => {
                  const title = recipe.name || recipe.title || 'Receta';
                  const imgUrl = getImageUrl(recipe);
                  const timeStr = getRecipeTime(recipe);
                  const ingCount = recipe.ingredients?.length || 0;

                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      className="recipe-tile"
                      onClick={() => handleOpenRecipe(recipe.id)}
                    >
                      <div className="recipe-tile__media">
                        <img
                          src={imgUrl}
                          alt={title}
                          loading="lazy"
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== FOOD_FALLBACK_IMG) {
                              img.src = FOOD_FALLBACK_IMG;
                            }
                          }}
                        />
                      </div>
                      <div className="recipe-tile__body">
                        <h3 className="recipe-tile__title">{title}</h3>
                        <span className="recipe-tile__meta">
                          {timeStr && (
                            <span className="recipe-tile__meta-item">
                              <ClockIcon size={12} aria-hidden />
                              <span>{timeStr}</span>
                            </span>
                          )}
                          {ingCount > 0 && (
                            <span>{timeStr ? `· ${ingCount} ing.` : `${ingCount} ingredientes`}</span>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* RECIPE DETAIL SHEET */}
      <AnimatePresence>
        {selectedRecipe && (
          <motion.div
            className="diet-sheet-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={selectedRecipe.name || selectedRecipe.title || 'Receta'}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseRecipe();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : OVERLAY_FADE}
          >
            <motion.div
              className="diet-sheet"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98, transition: FADE_EXIT }}
              transition={reduce ? { duration: 0 } : SPRING_SHEET}
            >
              <button
                type="button"
                className="diet-sheet__close"
                onClick={handleCloseRecipe}
                aria-label="Cerrar receta"
              >
                <XIcon size={18} aria-hidden />
              </button>

              <div className="diet-sheet__scroll">
                <div className="diet-sheet__hero">
                  <img
                    src={getImageUrl(selectedRecipe)}
                    alt={selectedRecipe.name || selectedRecipe.title || 'Receta'}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== FOOD_FALLBACK_IMG) {
                        img.src = FOOD_FALLBACK_IMG;
                      }
                    }}
                  />
                </div>

                <div className="diet-sheet__content">
                  <div className="diet-sheet__header">
                    <h2 className="diet-sheet__title">
                      {selectedRecipe.name || selectedRecipe.title}
                    </h2>

                    <div className="diet-sheet__badges">
                      {getRecipeTime(selectedRecipe) && (
                        <Pill variant="article" icon={<ClockIcon size={14} aria-hidden />}>
                          {getRecipeTime(selectedRecipe)}
                        </Pill>
                      )}
                      {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
                        <Pill variant="article" icon={<UtensilsIcon size={14} aria-hidden />}>
                          {selectedRecipe.ingredients.length} ingredientes
                        </Pill>
                      )}
                      {selectedRecipe.recipe && selectedRecipe.recipe.length > 0 && (
                        <Pill variant="article">
                          {selectedRecipe.recipe.length} pasos
                        </Pill>
                      )}
                    </div>
                  </div>

                  {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
                    <div className="diet-sheet__block">
                      <div className="diet-sheet__block-head">
                        <h3>Ingredientes</h3>
                        <div className="diet-sheet__block-actions">
                          <span className="diet-sheet__progress">
                            {checkedCount > 0
                              ? `${checkedCount} de ${selectedRecipe.ingredients.length} listos`
                              : 'Toca para marcar'}
                          </span>
                          {checkedCount > 0 && (
                            <button
                              type="button"
                              className="diet-sheet__reset"
                              onClick={() => setCheckedIngredients({})}
                            >
                              Reiniciar
                            </button>
                          )}
                        </div>
                      </div>
                      <ul className="diet-ingredients">
                        {selectedRecipe.ingredients.map((ing, i) => {
                          const checked = Boolean(checkedIngredients[i]);
                          return (
                            <li key={i}>
                              <button
                                type="button"
                                className={`diet-ingredient-btn ${checked ? 'is-checked' : ''}`}
                                aria-pressed={checked}
                                onClick={() => toggleIngredient(i)}
                              >
                                <span className="diet-ingredient-check" aria-hidden>
                                  {checked && <CheckIcon size={12} />}
                                </span>
                                <span className="diet-ingredient-text">{ing}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="diet-sheet__block">
                    <div className="diet-sheet__block-head">
                      <h3>Preparación</h3>
                    </div>
                    <div className="diet-instructions">
                      {selectedRecipe.recipe ? (
                        <ol className="diet-steps">
                          {selectedRecipe.recipe.map((step, i) => (
                            <li key={i} className="diet-step">
                              <span className="diet-step__num" aria-hidden>{i + 1}</span>
                              <span className="diet-step__text">{step}</span>
                            </li>
                          ))}
                        </ol>
                      ) : selectedRecipe.instructions ? (
                        <div className="diet-instructions__prose" dangerouslySetInnerHTML={{ __html: selectedRecipe.instructions }} />
                      ) : (
                        <p>Instrucciones no disponibles.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

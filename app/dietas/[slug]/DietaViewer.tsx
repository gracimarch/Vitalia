'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useIconHover } from '@animateicons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EASE_OUT, FADE_FAST } from '@/lib/ease';
import { FADE_EXIT, SPRING_SHEET } from '@/lib/ease';
import {
  CalendarIcon,
  BookmarkIcon,
  ClockIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  XIcon,
  HeartIcon,
  SlidersHorizontalIcon,
  UtensilsIcon,
} from '@animateicons/react/lucide';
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

const DAYS_ES = [
  'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
  'miercoles', 'sabado',
];
const WEEKDAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function getMealChipClass(mealName: string) {
  const l = mealName.toLowerCase();
  if (l.includes('desayuno')) return 'desayuno';
  if (l.includes('almuerzo') || l.includes('comida')) return 'almuerzo';
  if (l.includes('snack') || l.includes('merienda')) return 'snack';
  if (l.includes('cena')) return 'cena';
  return 'default';
}

function getMealTimeLabel(label: string) {
  const l = label.toLowerCase();
  if (l.includes('desayuno')) return '7–10 AM';
  if (l.includes('almuerzo') || l.includes('comida')) return '12–2 PM';
  if (l.includes('snack') || l.includes('merienda')) return '3–5 PM';
  if (l.includes('cena')) return '7–9 PM';
  return '';
}

function MealChipIcon({ mealName }: { mealName: string }) {
  const l = mealName.toLowerCase();
  if (l.includes('desayuno')) return <ClockIcon size={14} aria-hidden />;
  if (l.includes('almuerzo') || l.includes('comida')) return <ClockIcon size={14} aria-hidden />;
  if (l.includes('cena')) return <ClockIcon size={14} aria-hidden />;
  if (l.includes('snack') || l.includes('merienda')) return <ClockIcon size={14} aria-hidden />;
  if (l.includes('opción')) return <HeartIcon size={14} aria-hidden />;
  return <UtensilsIcon size={14} aria-hidden />;
}

export default function DietaViewer({ dieta, globalRecipes }: DietaViewerProps) {
  const reduce = useReducedMotion() ?? false;
  const planTabHover = useIconHover();
  const recetasTabHover = useIconHover();
  const filterHover = useIconHover({
    trigger: [
      { icon: 'sliders', trigger: 'hover' },
      { icon: 'chevron', trigger: 'hover' },
    ],
  });
  const modalCloseHover = useIconHover();
  const [activeTab, setActiveTab] = useState<'plan' | 'recetas'>('plan');
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [savedSchedule, setSavedSchedule] = useState<SavedSchedule | null>(null);

  const schedule = useMemo(() => dieta.schedule || [], [dieta.schedule]);
  const multiDay = useMemo(
    () => schedule.length > 0 && DAYS_ES.includes(schedule[0].name.toLowerCase()),
    [schedule]
  );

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

  const handleCloseRecipe = useCallback(() => {
    setSelectedRecipe(null);
  }, []);

  const handleOpenRecipe = (recipeId: string) => {
    const recipe = getRecipeDetails(recipeId);
    if (recipe) {
      setSelectedRecipe(recipe);
    }
  };

  const searchParams = useSearchParams();

  useEffect(() => {
    const recipeId = searchParams.get('recipe') || searchParams.get('receta');
    if (!recipeId) return;
    const recipe = getRecipeDetails(recipeId);
    if (recipe) {
      queueMicrotask(() => setSelectedRecipe(recipe));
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
    if (!selectedRecipe) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseRecipe();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRecipe, handleCloseRecipe]);

  const getImageUrl = (recipe?: Recipe | null) => {
    const raw = recipe?.image || recipe?.url;
    if (!raw) return '/assets/images/ui/icono-comida.webp';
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

  const activeStage = schedule[activeDayIndex];

  // Determine how to render the active stage:
  // 1) Multi-day (Lunes..Viernes / Sábado..Domingo) OR single "Plan Diario": each meal item is a distinct meal section (Desayuno, Almuerzo, etc.)
  // 2) Single-day stages (Desayuno, Almuerzo, Snack, Cena): stage.name is the meal section, and meals[] are alternatives ("también puedes elegir:")
  const isSinglePlanDiario =
    schedule.length === 1 && schedule[0]?.name?.toLowerCase() === 'plan diario';
  const renderMealsAsSections = multiDay || isSinglePlanDiario;

  const renderRecipeRow = (rId: string, keyPrefix: string) => {
    const recipe = getRecipeDetails(rId);
    if (!recipe) return null;
    const title = recipe.name || recipe.title || 'Receta';
    const imgUrl = getImageUrl(recipe);
    const timeStr = getRecipeTime(recipe);
    const isRealPhoto = !imgUrl.includes('icono-');

    return (
      <div
        key={`${keyPrefix}-${rId}`}
        className="meal-item meal-item--recipe"
        role="button"
        tabIndex={0}
        onClick={() => handleOpenRecipe(rId)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenRecipe(rId);
          }
        }}
      >
        <div className="meal-item__icon">
          <img
            src={imgUrl}
            alt={title}
            className={isRealPhoto ? 'meal-item__photo' : 'meal-item__fallback-icon'}
          />
        </div>
        <div className="meal-item__body">
          <h4 className="meal-item__title">{title}</h4>
          {timeStr && (
            <div className="meal-item__time">
              <ClockIcon size={12} aria-hidden />
              <span>{timeStr}</span>
            </div>
          )}
        </div>
        <div className="meal-item__arrow">
          <ChevronRightIcon size={18} aria-hidden />
        </div>
      </div>
    );
  };

  return (
    <div className="diet-content-wrapper">
      {/* Sticky Tabs */}
      <nav className="diet-tabs-wrapper" role="tablist" aria-label="Secciones del plan">
        <div className="diet-tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'plan'}
            className={`diet-tab ${activeTab === 'plan' ? 'active' : ''}`}
            onClick={() => setActiveTab('plan')}
            {...planTabHover.triggerProps}
          >
            <CalendarIcon ref={planTabHover.ref} size={16} aria-hidden />
            <span>Plan</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recetas'}
            className={`diet-tab ${activeTab === 'recetas' ? 'active' : ''}`}
            onClick={() => setActiveTab('recetas')}
            {...recetasTabHover.triggerProps}
          >
            <BookmarkIcon ref={recetasTabHover.ref} size={16} aria-hidden />
            <span>Recetas ({allRecipes.length})</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="diet-content">
        <AnimatePresence initial={false}>
        {/* PANEL: PLAN */}
        {activeTab === 'plan' && (
          <motion.section
            key="plan"
            className="diet-panel active"
            role="tabpanel"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            {dieta.introduction && (
              <div
                className="diet-intro-card"
                dangerouslySetInnerHTML={{ __html: dieta.introduction }}
              />
            )}

            <div className="plan-layout">
              <div className="plan-layout__schedule">
                <p className="diet-section-title">Programa alimenticio</p>

                {schedule.length > 1 && (
                  <div className="day-pills" role="tablist" aria-label="Días o comidas">
                    {schedule.map((stage, idx) => (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={activeDayIndex === idx}
                        className={`day-pill ${activeDayIndex === idx ? 'active' : ''}`}
                        onClick={() => setActiveDayIndex(idx)}
                      >
                        {getDayPillLabel(stage, idx)}
                      </button>
                    ))}
                  </div>
                )}

                {activeStage && (
                  <div className="day-panel active" key={activeDayIndex}>
                    {renderMealsAsSections ? (
                      activeStage.meals?.map((meal, mealIdx) => {
                        const label = meal.type || meal.name || `Comida ${mealIdx + 1}`;
                        const chipClass = getMealChipClass(label);
                        const timeHint = getMealTimeLabel(label);

                        return (
                          <div key={mealIdx} className="meal-section">
                            <div className="meal-section__header">
                              <div className={`meal-section__chip meal-section__chip--${chipClass}`}>
                                <MealChipIcon mealName={label} />
                                <span>{label}</span>
                              </div>
                              {timeHint && <span className="meal-section__time">{timeHint}</span>}
                              <div className="meal-section__line" />
                            </div>
                            <div className="meal-section__cards">
                              {meal.recipeIds?.map((rId, rIdx) =>
                                renderRecipeRow(rId, `${mealIdx}-${rIdx}`)
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="meal-section">
                        <div className="meal-section__header">
                          <div
                            className={`meal-section__chip meal-section__chip--${getMealChipClass(activeStage.name)}`}
                          >
                            <MealChipIcon mealName={activeStage.name} />
                            <span>{activeStage.name}</span>
                          </div>
                          {getMealTimeLabel(activeStage.name) && (
                            <span className="meal-section__time">
                              {getMealTimeLabel(activeStage.name)}
                            </span>
                          )}
                          <div className="meal-section__line" />
                        </div>

                        <div className="meal-section__cards">
                          {activeStage.meals?.map((option, optIdx) => (
                            <React.Fragment key={optIdx}>
                              {optIdx > 0 && (
                                <div className="meal-option-sep">
                                  <span>también puedes elegir:</span>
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
              </div>

              <aside className="plan-layout__calendar">
                <DietCalendar
                  slug={dieta.slug}
                  mode={calendarMode}
                  onScheduleChange={setSavedSchedule}
                />
              </aside>
            </div>
          </motion.section>
        )}

        {/* PANEL: RECIPES */}
        {activeTab === 'recetas' && (
          <motion.section
            key="recetas"
            className="diet-panel active"
            role="tabpanel"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : FADE_FAST}
          >
            <div className="recipes-panel-header">
              <p className="diet-section-title" style={{ margin: 0 }}>
                Todas las recetas
              </p>

              {dieta.variations && dieta.variations.length > 0 && (
                <div className="diet-filter">
                  <button
                    type="button"
                    className="diet-filter__toggle"
                    aria-expanded={filterOpen}
                    onClick={() => setFilterOpen((o) => !o)}
                    {...filterHover.trigger}
                  >
                    <SlidersHorizontalIcon {...filterHover.icon.sliders} size={15} aria-hidden />
                    <span>Adaptar plan</span>
                    <ChevronDownIcon {...filterHover.icon.chevron} className="diet-filter__chevron" size={15} aria-hidden />
                  </button>
                  <AnimatePresence>
                    {filterOpen && (
                      <motion.div
                        className="diet-filter__menu"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={reduce ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT }}
                      >
                        {dieta.variations.map((v, i) => (
                          <div key={i} className="diet-variation-item">
                            <strong>{v.type}</strong>
                            <p>{v.description}</p>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            <div className="recipes-grid">
              {allRecipes.map((recipe) => {
                const title = recipe.name || recipe.title || 'Receta';
                const imgUrl = getImageUrl(recipe);
                const timeStr = getRecipeTime(recipe);

                return (
                  <article
                    key={recipe.id}
                    className="recipe-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenRecipe(recipe.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenRecipe(recipe.id);
                      }
                    }}
                  >
                    <div className="recipe-card__thumb">
                      <img src={imgUrl} alt={title} className="recipe-card__img" loading="lazy" />
                    </div>
                    <div className="recipe-card__body">
                      <h3 className="recipe-card__title">{title}</h3>
                      {timeStr && (
                        <div className="recipe-card__meta">
                          <ClockIcon size={12} aria-hidden />
                          <span>{timeStr}</span>
                        </div>
                      )}
                    </div>
                    <div className="recipe-card__arrow">
                      <ChevronRightIcon size={18} aria-hidden />
                    </div>
                  </article>
                );
              })}
            </div>
          </motion.section>
        )}
        </AnimatePresence>
      </main>

      {/* RECIPE MODAL DRAWER */}
      <AnimatePresence>
      {selectedRecipe && (
        <motion.div
          className="diet-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedRecipe.name || selectedRecipe.title || 'Receta'}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseRecipe();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.2 }}
        >
          <motion.div
            className="diet-modal-wrapper"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98, transition: FADE_EXIT }}
            transition={reduce ? { duration: 0 } : SPRING_SHEET}
          >
            <div className="diet-modal">
              <button
                type="button"
                className="diet-modal__close"
                onClick={handleCloseRecipe}
                aria-label="Cerrar receta"
                {...modalCloseHover.triggerProps}
              >
                <XIcon ref={modalCloseHover.ref} size={18} aria-hidden />
              </button>

              <div className="diet-modal__img-wrap">
                <img
                  className="diet-modal__img"
                  src={getImageUrl(selectedRecipe)}
                  alt={selectedRecipe.name || selectedRecipe.title || 'Receta'}
                />
              </div>

              <div className="diet-modal__body">
                <div className="diet-modal__header">
                  <h2 className="diet-modal__title">
                    {selectedRecipe.name || selectedRecipe.title}
                  </h2>
                </div>

                {getRecipeTime(selectedRecipe) && (
                  <div className="diet-modal__time">
                    <ClockIcon size={14} aria-hidden />
                    <span>{getRecipeTime(selectedRecipe)}</span>
                  </div>
                )}

                {selectedRecipe.ingredients && selectedRecipe.ingredients.length > 0 && (
                  <>
                    <p className="diet-modal__ingredients-title">Ingredientes</p>
                    <ul className="diet-modal__ingredients">
                      {selectedRecipe.ingredients.map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </>
                )}

                <p className="diet-modal__instructions-title">Preparación</p>
                <div className="diet-modal__instructions">
                  {selectedRecipe.recipe ? (
                    <ol>
                      {selectedRecipe.recipe.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  ) : selectedRecipe.instructions ? (
                    <div dangerouslySetInnerHTML={{ __html: selectedRecipe.instructions }} />
                  ) : (
                    <p>Instrucciones no disponibles.</p>
                  )}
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

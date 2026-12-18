'use client';

import React from 'react';
import '@/components/ui/FilterPills.css';
import type { Ref } from 'react';
import { AnimatePresence } from 'motion/react';
import { LayoutHighlight } from '@/components/ui/motion-primitives';
import { useIconHover, type IconHandle } from '@animateicons/react';
import { BookmarkIcon } from '@animateicons/react/lucide/bookmark-icon';
import { DumbbellIcon } from '@animateicons/react/lucide/dumbbell-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { LeafIcon } from '@animateicons/react/lucide/leaf-icon';
import { LightbulbIcon } from '@animateicons/react/lucide/lightbulb-icon';
import { SparklesIcon } from '@animateicons/react/lucide/sparkles-icon';
import { SunIcon } from '@animateicons/react/lucide/sun-icon';
import { UtensilsIcon } from '@animateicons/react/lucide/utensils-icon';
import {
  BlogCategoryConfig,
  DEFAULT_BLOG_CATEGORIES,
} from '@/lib/blog-categories';

const CATEGORY_ICONS = {
  lightbulb: LightbulbIcon,
  dumbbell: DumbbellIcon,
  utensils: UtensilsIcon,
  sparkles: SparklesIcon,
  leaf: LeafIcon,
  heart: HeartIcon,
  sun: SunIcon,
  bookmark: BookmarkIcon,
} as const;

function CategoryIcon({ name, iconRef }: { name: string; iconRef?: Ref<IconHandle | null> }) {
  const Icon =
    CATEGORY_ICONS[name as keyof typeof CATEGORY_ICONS] ?? BookmarkIcon;
  return <Icon ref={iconRef} size={15} aria-hidden />;
}

interface CategoryPillButtonProps {
  cat: BlogCategoryConfig;
  idPrefix: string;
  isActive: boolean;
  showCount: boolean;
  count?: number;
  onSelect: () => void;
}

function CategoryPillButton({
  cat,
  idPrefix,
  isActive,
  showCount,
  count,
  onSelect,
}: CategoryPillButtonProps) {
  const pillHover = useIconHover();

  return (
    <button
      type="button"
      id={`${idPrefix}-${cat.id}`}
      className={`category-pill ${cat.legacyClass || ''} ${isActive ? 'active' : ''}`.trim()}
      onClick={onSelect}
      aria-pressed={isActive}
      aria-label={`Filtrar por ${cat.label}${isActive ? ' (filtro activo, clic para desactivar)' : ''}`}
      style={
        {
          '--pill-gradient': cat.gradient,
          '--pill-accent': cat.accentColor,
          '--pill-rgb': cat.rgb,
          '--pill-shadow': cat.shadowColor,
          '--pill-glow': cat.glowColor,
          '--pill-glow-hover': cat.glowHover,
        } as React.CSSProperties
      }
      {...pillHover.triggerProps}
    >
      <AnimatePresence initial={false}>
        {isActive ? (
          <LayoutHighlight
            layoutId={`${idPrefix}-active-pill`}
            className="category-pill-active"
          />
        ) : null}
      </AnimatePresence>
      <div className="pill-icon" aria-hidden="true">
        <CategoryIcon name={cat.icon} iconRef={pillHover.ref} />
      </div>
      <span className="pill-text">{cat.label}</span>
      {showCount && typeof count === 'number' && (
        <span className="pill-count" aria-hidden="true">
          {count}
        </span>
      )}
    </button>
  );
}

export interface CategoryPillsProps {
  /**
   * Array of category configurations to display.
   * Defaults to DEFAULT_BLOG_CATEGORIES.
   */
  categories?: BlogCategoryConfig[];
  /**
   * Currently active category ID (or null when all are shown).
   */
  activeCategoryId?: string | null;
  /**
   * Callback fired when a category pill is clicked.
   * If the clicked pill was already active, passes `null` to toggle off.
   */
  onSelectCategory: (categoryId: string | null) => void;
  /**
   * Optional map of category counts (keyed by category ID).
   */
  counts?: Record<string, number>;
  /**
   * Whether to display item counts inside the pills.
   */
  showCount?: boolean;
  /**
   * Whether to include a "Todos" pill at the start.
   */
  showAllOption?: boolean;
  /**
   * Additional CSS class for the container.
   */
  className?: string;
  /**
   * ID attribute prefix for each pill button.
   */
  idPrefix?: string;
}

export default function CategoryPills({
  categories = DEFAULT_BLOG_CATEGORIES,
  activeCategoryId = null,
  onSelectCategory,
  counts,
  showCount = false,
  showAllOption = false,
  className = '',
  idPrefix = 'category-pill',
}: CategoryPillsProps) {
  const isAllActive = !activeCategoryId || activeCategoryId === 'todos';

  return (
    <nav
      className={`categories-pill-row ${className}`.trim()}
      aria-label="Filtro de categorías del blog"
      role="toolbar"
    >
      {showAllOption && (
        <button
          type="button"
          id={`${idPrefix}-todos`}
          className={`category-pill all-pill ${isAllActive ? 'active' : ''}`}
          onClick={() => onSelectCategory(null)}
          aria-pressed={isAllActive}
          aria-label="Mostrar todos los artículos"
          style={
            {
              '--pill-gradient': 'linear-gradient(135deg, #B571DE 0%, #80CACD 100%)',
              '--pill-accent': '#B571DE',
              '--pill-rgb': '181, 113, 222',
              '--pill-shadow': 'rgba(181, 113, 222, 0.35)',
              '--pill-glow': 'rgba(181, 113, 222, 0.18)',
              '--pill-glow-hover': 'rgba(181, 113, 222, 0.35)',
            } as React.CSSProperties
          }
        >
          <AnimatePresence initial={false}>
            {isAllActive ? (
              <LayoutHighlight
                layoutId={`${idPrefix}-active-pill`}
                className="category-pill-active"
              />
            ) : null}
          </AnimatePresence>
          <span className="pill-text">Todos</span>
        </button>
      )}

      {categories.map((cat) => {
        const isActive = activeCategoryId === cat.id;

        return (
          <CategoryPillButton
            key={cat.id}
            cat={cat}
            idPrefix={idPrefix}
            isActive={isActive}
            showCount={showCount}
            count={counts?.[cat.id]}
            onSelect={() => onSelectCategory(isActive ? null : cat.id)}
          />
        );
      })}
    </nav>
  );
}


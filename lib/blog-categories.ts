/* ═══════════════════════════════════════════════════════════════
   VITALIA — BLOG CATEGORIES CONFIGURATION & HELPERS
   Scalable, typed registry for blog categories and filter pills.
   ═══════════════════════════════════════════════════════════════ */

export interface BlogCategoryConfig {
  /** Unique category identifier / slug */
  id: string;
  /** Human-readable display label */
  label: string;
  /** FontAwesome icon class (e.g. 'fa-solid fa-lightbulb') */
  icon: string;
  /** CSS linear-gradient for the circular icon */
  gradient: string;
  /** Primary accent color hex */
  accentColor: string;
  /** Accent color RGB triplet for CSS rgba usage (e.g. '166, 117, 209') */
  rgb: string;
  /** Box shadow for the circular icon */
  shadowColor: string;
  /** Soft drop-shadow / glow for the pill container in resting state */
  glowColor: string;
  /** Elevated drop-shadow / glow for the pill container in hover / active state */
  glowHover: string;
  /** Legacy class name for 1:1 compatibility with legacy styles */
  legacyClass: string;
  /** List of dataset category strings or aliases matching this pill */
  matchAliases: string[];
}

/**
 * Core category definitions matching the legacy Vitalia design and palette.
 * To add a new category in the future, simply append an entry to this array.
 */
export const DEFAULT_BLOG_CATEGORIES: BlogCategoryConfig[] = [
  {
    id: 'productividad',
    label: 'Productividad',
    icon: 'fa-solid fa-lightbulb',
    gradient: 'linear-gradient(135deg, #bfa0e0 0%, #a675d1 100%)',
    accentColor: '#a675d1',
    rgb: '166, 117, 209',
    shadowColor: 'rgba(166, 117, 209, 0.35)',
    glowColor: 'rgba(166, 117, 209, 0.18)',
    glowHover: 'rgba(166, 117, 209, 0.35)',
    legacyClass: 'productiv-pill',
    matchAliases: [
      'productividad',
      'Productividad',
      'productivity',
    ],
  },
  {
    id: 'ejercicio',
    label: 'Ejercicio',
    icon: 'fa-solid fa-dumbbell',
    gradient: 'linear-gradient(135deg, #80cacd 0%, #5fb3b6 100%)',
    accentColor: '#5fb3b6',
    rgb: '128, 202, 205',
    shadowColor: 'rgba(128, 202, 205, 0.35)',
    glowColor: 'rgba(128, 202, 205, 0.22)',
    glowHover: 'rgba(128, 202, 205, 0.38)',
    legacyClass: 'ejercita-pill',
    matchAliases: [
      'ejercicio',
      'Ejercicio',
      'ejercicios',
      'Actividad física y movilidad',
      'Actividad fisica y movilidad',
      'actividad fisica',
      'fitness',
      'movilidad',
      'rutinas',
    ],
  },
  {
    id: 'alimentacion',
    label: 'Alimentación',
    icon: 'fa-solid fa-bowl-rice',
    gradient: 'linear-gradient(135deg, #f4a261 0%, #e76f51 100%)',
    accentColor: '#e76f51',
    rgb: '231, 111, 81',
    shadowColor: 'rgba(231, 111, 81, 0.35)',
    glowColor: 'rgba(231, 111, 81, 0.20)',
    glowHover: 'rgba(231, 111, 81, 0.36)',
    legacyClass: 'alimentate-pill',
    matchAliases: [
      'alimentacion',
      'alimentación',
      'Alimentación',
      'Alimentacion',
      'Hábitos alimenticios',
      'Habitos alimenticios',
      'habitos alimenticios',
      'dieta',
      'dietas',
      'nutricion',
      'nutrición',
    ],
  },
  {
    id: 'salud-mental',
    label: 'Salud Mental',
    icon: 'fa-solid fa-spa',
    gradient: 'linear-gradient(135deg, #345e8a 0%, #1d3557 100%)',
    accentColor: '#1d3557',
    rgb: '29, 53, 87',
    shadowColor: 'rgba(29, 53, 87, 0.35)',
    glowColor: 'rgba(29, 53, 87, 0.18)',
    glowHover: 'rgba(29, 53, 87, 0.32)',
    legacyClass: 'salud-pill',
    matchAliases: [
      'salud-mental',
      'salud mental',
      'Salud Mental',
      'Salud mental y bienestar',
      'salud mental y bienestar',
      'bienestar',
      'mindfulness',
      'meditacion',
      'meditación',
    ],
  },
];

/**
 * Normalizes strings by lowercasing, removing diacritics / accents, and trimming.
 */
export function normalizeCategory(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Finds a registered BlogCategoryConfig by id, label, or any match alias.
 */
export function findCategoryConfig(
  identifier: string | null | undefined,
  categories: BlogCategoryConfig[] = DEFAULT_BLOG_CATEGORIES
): BlogCategoryConfig | undefined {
  if (!identifier) return undefined;
  const target = normalizeCategory(identifier);

  return categories.find((cat) => {
    if (normalizeCategory(cat.id) === target) return true;
    if (normalizeCategory(cat.label) === target) return true;
    return cat.matchAliases.some((alias) => normalizeCategory(alias) === target);
  });
}

/**
 * Checks whether an article's category string matches the currently active category ID/query.
 * Returns true if no category is active (null, empty, or 'todos').
 */
export function isArticleInActiveCategory(
  articleCategory: string,
  activeCategoryId: string | null | undefined,
  categories: BlogCategoryConfig[] = DEFAULT_BLOG_CATEGORIES
): boolean {
  if (!activeCategoryId) return true;
  const normActive = normalizeCategory(activeCategoryId);
  if (normActive === 'todos' || normActive === 'all' || normActive === '') {
    return true;
  }

  const config = findCategoryConfig(activeCategoryId, categories);
  const normArticle = normalizeCategory(articleCategory);

  if (config) {
    if (normalizeCategory(config.id) === normArticle) return true;
    if (normalizeCategory(config.label) === normArticle) return true;
    return config.matchAliases.some((alias) => normalizeCategory(alias) === normArticle);
  }

  // Fallback to direct normalized string comparison
  return normArticle === normActive;
}

/**
 * Returns the accent color for a given category name, checking known configs or falling back.
 */
export function getCategoryColor(
  category: string,
  categories: BlogCategoryConfig[] = DEFAULT_BLOG_CATEGORIES
): string {
  const found = findCategoryConfig(category, categories);
  return found?.accentColor ?? '#B571DE';
}

/**
 * Dynamic category resolver: ensures scalability if the CMS or dataset introduces
 * categories that haven't been manually registered in DEFAULT_BLOG_CATEGORIES.
 */
const PALETTE_FALLBACKS: Array<{
  gradient: string;
  accent: string;
  rgb: string;
  icon: string;
}> = [
  {
    gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    accent: '#059669',
    rgb: '5, 150, 105',
    icon: 'fa-solid fa-leaf',
  },
  {
    gradient: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
    accent: '#db2777',
    rgb: '219, 39, 119',
    icon: 'fa-solid fa-heart',
  },
  {
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    accent: '#d97706',
    rgb: '217, 119, 6',
    icon: 'fa-solid fa-sun',
  },
  {
    gradient: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
    accent: '#4f46e5',
    rgb: '79, 70, 229',
    icon: 'fa-solid fa-bookmark',
  },
];

export function resolveCategoryConfig(
  rawCategory: string,
  categories: BlogCategoryConfig[] = DEFAULT_BLOG_CATEGORIES
): BlogCategoryConfig {
  const existing = findCategoryConfig(rawCategory, categories);
  if (existing) return existing;

  // Derive stable fallback config for unexpected categories
  const norm = normalizeCategory(rawCategory);
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = (hash << 5) - hash + norm.charCodeAt(i);
    hash |= 0;
  }
  const palette = PALETTE_FALLBACKS[Math.abs(hash) % PALETTE_FALLBACKS.length];

  return {
    id: norm.replace(/\s+/g, '-'),
    label: rawCategory,
    icon: palette.icon,
    gradient: palette.gradient,
    accentColor: palette.accent,
    rgb: palette.rgb,
    shadowColor: `rgba(${palette.rgb}, 0.35)`,
    glowColor: `rgba(${palette.rgb}, 0.18)`,
    glowHover: `rgba(${palette.rgb}, 0.34)`,
    legacyClass: 'custom-pill',
    matchAliases: [rawCategory, norm],
  };
}


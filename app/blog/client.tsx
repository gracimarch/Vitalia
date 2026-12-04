'use client';

import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import CategoryPills from '@/components/blog/CategoryPills';
import {
  DEFAULT_BLOG_CATEGORIES,
  findCategoryConfig,
  isArticleInActiveCategory,
  getCategoryColor,
} from '@/lib/blog-categories';
import './blog.css';

/* ── Types ─────────────────────────────────────────────────── */
interface Article {
  slug: string;
  title: string;
  category: string;
  readingTime: string;
  description: string;
  image: string;
  introduction: string;
}

interface Props {
  articles: Article[];
}

/* ── Strip HTML tags for plain-text preview ─────────────────── */
function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, '').slice(0, 140);
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '181, 113, 222';
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/* ── Normalize image path ───────────────────────────────────── */
function normalizeImg(raw: string): string {
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  const clean = raw.replace(/^\.\.\//, '');
  return `/${clean}`;
}

/* ══════════════════════════════════════════════════════════
   FEATURED ARTICLE CARD (hero left-column)
   ══════════════════════════════════════════════════════════ */
function FeaturedArticle({ article }: { article: Article }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const color = getCategoryColor(article.category);

  return (
    <Link href={`/blog/${article.slug}`} className="blog-featured-card" aria-label={`Artículo destacado: ${article.title}`}>
      <div className={`blog-featured-img ${!imgLoaded && !imgErr ? 'blog-skeleton' : ''}`}>
        {!imgErr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={normalizeImg(article.image)}
            alt={article.title}
            onLoad={() => setImgLoaded(true)}
            onError={() => { setImgErr(true); setImgLoaded(true); }}
            style={{ opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.4s ease' }}
            ref={(el) => { if (el && el.complete && !imgLoaded) setImgLoaded(true); }}
          />
        ) : (
          <div className="blog-card-thumb-fallback">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
        )}
        <div className="blog-featured-overlay">
          <span className="blog-featured-badge" style={{ background: color }}>
            {article.category}
          </span>
          <h2 className="blog-featured-title">{article.title}</h2>
          <span className="blog-featured-meta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={13} height={13} aria-hidden>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {article.readingTime}
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ══════════════════════════════════════════════════════════
   ARTICLE CARD
   ══════════════════════════════════════════════════════════ */
function ArticleCard({ article, index }: { article: Article; index: number }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(article.introduction);
  const color = getCategoryColor(article.category);

  return (
    <article
      className="blog-card"
      style={{
        '--card-accent': color,
        '--card-accent-rgb': hexToRgb(color),
        animationDelay: `${index * 0.06}s`,
      } as React.CSSProperties}
      aria-label={article.title}
    >
      {/* Thumbnail */}
      <div className={`blog-card-thumb ${!imgLoaded && !imgErr ? 'blog-skeleton' : ''}`}>
        {!imgErr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={normalizeImg(article.image)}
            alt={article.title}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => { setImgErr(true); setImgLoaded(true); }}
            style={{ opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.3s ease, transform 0.4s ease' }}
            ref={(el) => {
              if (el && el.complete && !imgLoaded) {
                setImgLoaded(true);
              }
            }}
          />
        ) : (
          <div className="blog-card-thumb-fallback">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
        )}
        <span className="blog-card-category" style={{ background: color }}>{article.category}</span>
      </div>

      {/* Body */}
      <div className="blog-card-body">
        <h2 className="blog-card-title">{article.title}</h2>
        <p className="blog-card-excerpt">{preview}…</p>
        <footer className="blog-card-footer">
          <span className="blog-card-time">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14} aria-hidden>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {article.readingTime}
          </span>
          <Link href={`/blog/${article.slug}`} className="blog-card-link" aria-label={`Leer: ${article.title}`}>
            Leer artículo
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14} aria-hidden>
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
        </footer>
      </div>
    </article>
  );
}

/* ══════════════════════════════════════════════════════════
   BLOG PAGE CLIENT
   ══════════════════════════════════════════════════════════ */
export default function BlogClient({ articles }: Props) {
  const searchParams = useSearchParams();
  const urlParam = searchParams.get('categoria');

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(() => {
    if (!urlParam) return null;
    const config = findCategoryConfig(urlParam);
    return config ? config.id : urlParam;
  });

  // Synchronize when URL search param changes from external navigation (e.g. footer links)
  const [prevUrlParam, setPrevUrlParam] = useState(urlParam);
  if (urlParam !== prevUrlParam) {
    setPrevUrlParam(urlParam);
    const config = urlParam ? findCategoryConfig(urlParam) : null;
    setActiveCategory(config ? config.id : urlParam);
  }

  /* Category selection with toggle behavior and URL query synchronization */
  const handleSelectCategory = useCallback((categoryId: string | null) => {
    setActiveCategory(categoryId);

    // Keep URL in sync without triggering full page reload
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (categoryId) {
        url.searchParams.set('categoria', categoryId);
      } else {
        url.searchParams.delete('categoria');
      }
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }, []);

  /* Pre-calculate article count for each category pill */
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of DEFAULT_BLOG_CATEGORIES) {
      counts[cat.id] = articles.filter((a) =>
        isArticleInActiveCategory(a.category, cat.id)
      ).length;
    }
    return counts;
  }, [articles]);

  /* Resolve active category config for UI badges/labels */
  const activeCategoryConfig = useMemo(() => {
    return activeCategory ? findCategoryConfig(activeCategory) : null;
  }, [activeCategory]);

  /* Filter articles by category and search query */
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return articles.filter((a) => {
      const matchCat = isArticleInActiveCategory(a.category, activeCategory);
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [articles, search, activeCategory]);

  const handleClearFilters = useCallback(() => {
    setSearch('');
    handleSelectCategory(null);
  }, [handleSelectCategory]);

  return (
    <div className="blog-page" id="main-content">
      {/* ── Hero header ───────────────────────────────────── */}
      <header className="blog-hero">
        <div className="blog-hero-inner">
          {/* Left: Featured article */}
          {articles[0] && (
            <div className="blog-hero-featured">
              <p className="blog-featured-eyebrow">Artículo destacado</p>
              <FeaturedArticle article={articles[0]} />
            </div>
          )}

          {/* Right: Title, subtitle, search */}
          <div className="blog-hero-content">
            <h1 className="blog-hero-title">
              Explora nuestro blog
            </h1>
            <p className="blog-hero-subtitle">
              Artículos escritos por especialistas para acompañarte en tu camino hacia
              una vida más saludable, consciente y plena.
            </p>

            {/* Search */}
            <div className="blog-search-wrap">
              <svg className="blog-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={18} height={18} aria-hidden>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="blogSearch"
                type="search"
                className="blog-search-input"
                placeholder="Buscar artículos…"
                aria-label="Buscar artículos"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* ── Category Pills ── */}
        <div className="blog-hero-pills">
          <CategoryPills
            activeCategoryId={activeCategory}
            onSelectCategory={handleSelectCategory}
            counts={categoryCounts}
          />
        </div>

        {/* Decorative blobs */}
        <div className="blog-hero-blob blog-hero-blob--1" aria-hidden />
        <div className="blog-hero-blob blog-hero-blob--2" aria-hidden />
      </header>

      {/* ── Articles grid ─────────────────────────────────── */}
      <section className="blog-grid-wrap" aria-live="polite" aria-label="Artículos">
        <div className="blog-grid-toolbar">
          <div className="blog-count-wrap">
            <p className="blog-count">
              <strong>{filtered.length}</strong> artículo{filtered.length !== 1 ? 's' : ''}
              {activeCategoryConfig && (
                <> en <span className="blog-active-cat-name">{activeCategoryConfig.label}</span></>
              )}
            </p>
          </div>

          {(activeCategory || search) && (
            <button
              type="button"
              className="blog-clear-filter-btn"
              onClick={handleClearFilters}
              aria-label="Limpiar filtros"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
              Limpiar filtros
            </button>
          )}
        </div>

        {filtered.length > 0 ? (
          <div className="blog-grid">
            {filtered.map((a, i) => (
              <ArticleCard key={a.slug} article={a} index={i} />
            ))}
          </div>
        ) : (
          <div className="blog-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width={48} height={48} aria-hidden>
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p>
              No se encontraron artículos
              {search && <> para <strong>&ldquo;{search}&rdquo;</strong></>}
              {activeCategoryConfig && <> en la categoría <strong>{activeCategoryConfig.label}</strong></>}.
            </p>
            <button className="blog-reset-btn" onClick={handleClearFilters}>
              Ver todos los artículos
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

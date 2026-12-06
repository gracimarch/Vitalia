"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CategoryPills from "@/components/blog/CategoryPills";
import {
  DEFAULT_BLOG_CATEGORIES,
  findCategoryConfig,
  isArticleInActiveCategory,
  resolveCategoryConfig,
} from "@/lib/blog-categories";
import "./blog.css";
import "./article-card.css";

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

/* ── 12-hour seeded featured article selector ───────────────── */
const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

/** Pick a deterministic pseudo-random article index that rotates every 12 hours. */
function getFeaturedIndexForWindow(length: number, nowMs: number): number {
  if (length <= 1) return 0;
  const windowId = Math.floor(nowMs / TWELVE_HOURS_MS);
  let x = (windowId ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x % length;
}

/* ── Strip HTML tags for plain-text preview ─────────────────── */
function stripHtml(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
}

/* ── Shorten reading time label (e.g. "12 minutos de lectura" -> "12 min") ─ */
function formatReadingTime(raw: string): string {
  const match = raw.match(/\d+/);
  return match ? `${match[0]} min` : raw;
}

/* ── Normalize image path ───────────────────────────────────── */
function normalizeImg(raw: string): string {
  if (raw.startsWith("http") || raw.startsWith("/")) return raw;
  const clean = raw.replace(/^\.\.\//, "");
  return `/${clean}`;
}

/* ══════════════════════════════════════════════════════════
   FEATURED ARTICLE CARD (hero right-column)
   ══════════════════════════════════════════════════════════ */
function FeaturedArticle({ article }: { article: Article }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(article.introduction || article.description);

  return (
    <>
      <p className="blog-featured-eyebrow">Destacado</p>
      <Link
        href={`/blog/${article.slug}`}
        className="blog-featured-card"
        aria-label={`Artículo destacado: ${article.title}`}
      >
        <div className="blog-featured-body">
          <h2 className="blog-featured-title">{article.title}</h2>
          {preview && <p className="blog-featured-excerpt">{preview}</p>}
        </div>

        <div
          className={`blog-featured-img ${!imgLoaded && !imgErr ? "blog-skeleton" : ""}`}
        >
          {!imgErr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={normalizeImg(article.image)}
              alt={article.title}
              onLoad={() => setImgLoaded(true)}
              onError={() => {
                setImgErr(true);
                setImgLoaded(true);
              }}
              style={{
                opacity: imgLoaded ? 1 : 0,
              }}
              ref={(el) => {
                if (el && el.complete && !imgLoaded) setImgLoaded(true);
              }}
            />
          ) : (
            <div className="blog-card-thumb-fallback">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
          )}
          <div className="blog-featured-scrim" aria-hidden="true" />
          <span className="blog-featured-cta">
            Leer artículo
            <span className="blog-featured-cta-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </div>
      </Link>
    </>
  );
}

/* ══════════════════════════════════════════════════════════
   ARTICLE CARD
   ══════════════════════════════════════════════════════════ */
function ArticleCard({ article, index }: { article: Article; index: number }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(article.introduction);
  const readingTimeLabel = formatReadingTime(article.readingTime);
  const catConfig = resolveCategoryConfig(article.category);

  return (
    <article
      className="blog-article-card-item"
      style={{ animationDelay: `${index * 0.06}s` }}
      aria-label={article.title}
    >
      <Link
        href={`/blog/${article.slug}`}
        className="blog-article-card"
        aria-label={`Leer artículo: ${article.title}`}
      >
        {/* Top metadata row */}
        <div className="blog-article-card-meta">
          <span
            className="blog-article-card-category"
            style={{
              background: `rgba(${catConfig.rgb}, 0.14)`,
              color: catConfig.accentColor,
            }}
          >
            {article.category}
          </span>
          <span className="blog-article-card-time">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              width={13}
              height={13}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9.5" />
              <polyline points="12 7 12 12 15.5 14" />
            </svg>
            {readingTimeLabel}
          </span>
        </div>

        {/* Title & 2-3 line excerpt */}
        <h2 className="blog-article-card-title">{article.title}</h2>
        <p className="blog-article-card-excerpt">{preview}</p>

        {/* Inset rounded cover image with gradient scrim & frosted-glass pill */}
        <div
          className={`blog-article-card-media ${!imgLoaded && !imgErr ? "blog-skeleton" : ""}`}
        >
          {!imgErr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={normalizeImg(article.image)}
              alt={article.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => {
                setImgErr(true);
                setImgLoaded(true);
              }}
              style={{ opacity: imgLoaded ? 1 : 0 }}
              ref={(el) => {
                if (el && el.complete && !imgLoaded) {
                  setImgLoaded(true);
                }
              }}
            />
          ) : (
            <div className="blog-card-thumb-fallback">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
          )}
          <div className="blog-article-card-scrim" aria-hidden="true" />
          <span className="blog-article-card-cta">
            Leer artículo
            <span className="blog-article-card-cta-arrow" aria-hidden="true">
              →
            </span>
          </span>
        </div>
      </Link>
    </article>
  );
}

/* ══════════════════════════════════════════════════════════
   BLOG PAGE CLIENT
   ══════════════════════════════════════════════════════════ */
export default function BlogClient({ articles }: Props) {
  const searchParams = useSearchParams();
  const urlParam = searchParams.get("categoria");

  const [search, setSearch] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    if (articles.length <= 1) return;

    let timer: ReturnType<typeof setTimeout>;
    const syncFeatured = () => {
      const now = Date.now();
      setFeaturedIndex(getFeaturedIndexForWindow(articles.length, now));
      const msUntilNextWindow = TWELVE_HOURS_MS - (now % TWELVE_HOURS_MS);
      timer = setTimeout(syncFeatured, msUntilNextWindow + 50);
    };

    syncFeatured();
    return () => clearTimeout(timer);
  }, [articles.length]);

  const featuredArticle = articles[featuredIndex] ?? articles[0];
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
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (categoryId) {
        url.searchParams.set("categoria", categoryId);
      } else {
        url.searchParams.delete("categoria");
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, []);

  /* Pre-calculate article count for each category pill */
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of DEFAULT_BLOG_CATEGORIES) {
      counts[cat.id] = articles.filter((a) =>
        isArticleInActiveCategory(a.category, cat.id),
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
    const isUnfiltered = !activeCategory && !q;
    const featuredSlug = featuredArticle?.slug;

    return articles.filter((a) => {
      if (isUnfiltered && featuredSlug && a.slug === featuredSlug) {
        return false;
      }
      const matchCat = isArticleInActiveCategory(a.category, activeCategory);
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [articles, search, activeCategory, featuredArticle]);

  const handleClearFilters = useCallback(() => {
    setSearch("");
    handleSelectCategory(null);
  }, [handleSelectCategory]);

  return (
    <div className="blog-page" id="main-content">
      {/* ── Hero header ───────────────────────────────────── */}
      <header className="blog-hero">
        <div className="blog-hero-inner">
          {/* Left: Title & subtitle */}
          <div className="blog-hero-content">
            <h1 className="blog-hero-title">Explora nuestro blog</h1>
            <p className="blog-hero-subtitle">
              Artículos pensados para acompañarte en tu camino hacia una vida
              más saludable, consciente y plena.
            </p>
          </div>

          {/* Right: Featured article */}
          {featuredArticle && (
            <div className="blog-hero-featured">
              <FeaturedArticle article={featuredArticle} />
            </div>
          )}
        </div>

        {/* Decorative blobs */}
        <div className="blog-hero-blob blog-hero-blob--1" aria-hidden />
        <div className="blog-hero-blob blog-hero-blob--2" aria-hidden />
      </header>

      {/* ── Articles grid ─────────────────────────────────── */}
      <section
        className="blog-grid-wrap"
        aria-live="polite"
        aria-label="Artículos"
      >
        <div className="blog-grid-toolbar">
          <div className="blog-toolbar-pills">
            <CategoryPills
              activeCategoryId={activeCategory}
              onSelectCategory={handleSelectCategory}
              counts={categoryCounts}
              showAllOption={true}
            />
          </div>

          <div className="blog-toolbar-right">
            <div className="blog-search-wrap">
              <svg
                className="blog-search-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                width={15}
                height={15}
                aria-hidden
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="blogSearch"
                type="search"
                className="blog-search-input"
                placeholder="Buscar…"
                aria-label="Buscar artículos"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <p className="blog-count">
              <strong>{filtered.length}</strong> artículo
              {filtered.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="blog-grid">
            {filtered.map((a, i) => (
              <ArticleCard key={a.slug} article={a} index={i} />
            ))}
          </div>
        ) : (
          <div className="blog-empty">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              width={48}
              height={48}
              aria-hidden
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p>
              No se encontraron artículos
              {search && (
                <>
                  {" "}
                  para <strong>&ldquo;{search}&rdquo;</strong>
                </>
              )}
              {activeCategoryConfig && (
                <>
                  {" "}
                  en la categoría <strong>{activeCategoryConfig.label}</strong>
                </>
              )}
              .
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

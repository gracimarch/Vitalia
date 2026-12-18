"use client";

import { useIconHover } from '@animateicons/react';
import { useState, useMemo, useCallback, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CategoryPills from "@/components/blog/CategoryPills";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { ContentEmptyState, ContentHubShell } from "@/components/ui/ContentHub";
import { VitaliaShader } from "@/components/ui/VitaliaShader";
import { normalizeImg, stripHtml } from "@/lib/content-helpers";
import { FADE_FAST, SPRING_LAYOUT } from "@/lib/ease";
import { ArrowRightIcon } from '@animateicons/react/lucide/arrow-right-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { FileIcon } from '@animateicons/react/lucide/file-icon';
import { SearchIcon } from '@animateicons/react/lucide/search-icon';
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

/* ── Shorten reading time label (e.g. "12 minutos de lectura" -> "12 min") ─ */
function formatReadingTime(raw: string): string {
  const match = raw.match(/\d+/);
  return match ? `${match[0]} min` : raw;
}

/* ══════════════════════════════════════════════════════════
   FEATURED ARTICLE CARD (hero right-column)
   ══════════════════════════════════════════════════════════ */
function FeaturedArticle({ article }: { article: Article }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(article.introduction || article.description, 260);

  const arrowHover = useIconHover();
  return (
    <>
      <p className="blog-featured-eyebrow">Destacado</p>
      <Link
        href={`/blog/${article.slug}`}
        className="blog-featured-card"
        aria-label={`Artículo destacado: ${article.title}`}
        {...arrowHover.triggerProps}
      >
        <div className="blog-featured-body">
          <h2 className="blog-featured-title">{article.title}</h2>
          {preview && <p className="blog-featured-excerpt">{preview}</p>}
        </div>

        <div
          className={`blog-featured-img ${!imgLoaded && !imgErr ? "hub-skeleton" : ""}`}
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
            <div className="hub-card-thumb-fallback">
              <FileIcon size={48} aria-hidden />
            </div>
          )}
          <div className="blog-featured-scrim" aria-hidden="true" />
          <span className="ui-btn ui-btn--gradient ui-btn--tone-white ui-btn--xs ui-btn--pill blog-featured-cta">
            Leer artículo
            <ArrowRightIcon ref={arrowHover.ref} size={14} aria-hidden />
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
  const reduce = useReducedMotion() ?? false;
  const preview = stripHtml(article.introduction, 260);
  const readingTimeLabel = formatReadingTime(article.readingTime);
  const catConfig = resolveCategoryConfig(article.category);

  const arrowHover = useIconHover();
  return (
    <motion.article
      layout
      className="blog-article-card-item"
      style={{ animationDelay: `${index * 0.06}s` }}
      aria-label={article.title}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
      transition={
        reduce
          ? { duration: 0 }
          : { layout: SPRING_LAYOUT, opacity: FADE_FAST, y: FADE_FAST }
      }
    >
      <Link
        href={`/blog/${article.slug}`}
        className="blog-article-card"
        aria-label={`Leer artículo: ${article.title}`}
        {...arrowHover.triggerProps}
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
            <ClockIcon size={13} aria-hidden />
            {readingTimeLabel}
          </span>
        </div>

        {/* Title & 2-3 line excerpt */}
        <h2 className="blog-article-card-title">{article.title}</h2>
        <p className="blog-article-card-excerpt">{preview}</p>

        {/* Inset rounded cover image with gradient scrim & frosted-glass pill */}
        <div
          className={`blog-article-card-media ${!imgLoaded && !imgErr ? "hub-skeleton" : ""}`}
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
            <div className="hub-card-thumb-fallback">
              <FileIcon size={48} aria-hidden />
            </div>
          )}
          <div className="blog-article-card-scrim" aria-hidden="true" />
          <span className="ui-btn ui-btn--gradient ui-btn--tone-white ui-btn--xs ui-btn--pill blog-article-card-cta">
            Leer artículo
            <ArrowRightIcon ref={arrowHover.ref} size={14} aria-hidden />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}

/* ══════════════════════════════════════════════════════════
   BLOG PAGE CLIENT
   ══════════════════════════════════════════════════════════ */
function FeaturedArticleSkeleton() {
  return (
    <div className="blog-featured-skeleton" aria-hidden="true">
      <div className="blog-featured-skeleton-body">
        <div className="blog-featured-skeleton-line blog-featured-skeleton-line--title" />
        <div className="blog-featured-skeleton-line blog-featured-skeleton-line--title short" />
        <div className="blog-featured-skeleton-line" />
        <div className="blog-featured-skeleton-line short" />
      </div>
      <div className="blog-featured-skeleton-media hub-skeleton" />
    </div>
  );
}

export default function BlogClient({ articles }: Props) {
  const searchParams = useSearchParams();
  const urlParam = searchParams.get("categoria");

  const [search, setSearch] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredReady, setFeaturedReady] = useState(articles.length <= 1);

  useEffect(() => {
    if (articles.length <= 1) return;

    let timer: ReturnType<typeof setTimeout>;
    const syncFeatured = () => {
      const now = Date.now();
      setFeaturedIndex(getFeaturedIndexForWindow(articles.length, now));
      setFeaturedReady(true);
      const msUntilNextWindow = TWELVE_HOURS_MS - (now % TWELVE_HOURS_MS);
      timer = setTimeout(syncFeatured, msUntilNextWindow + 50);
    };

    // Defer initial sync to avoid synchronous setState inside the effect.
    timer = setTimeout(syncFeatured, 0);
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
    <div className="blog-page">
      <ContentHubShell
        title="Explora nuestro blog"
        subtitle="Artículos pensados para acompañarte en tu camino hacia una vida más saludable, consciente y plena."
        sectionLabel="Artículos"
        ariaLive="polite"
        heroAside={
          featuredArticle ? (
            <div className="blog-hero-featured">
              {featuredReady ? (
                <FeaturedArticle article={featuredArticle} />
              ) : (
                <>
                  <p className="blog-featured-eyebrow">Destacado</p>
                  <FeaturedArticleSkeleton />
                </>
              )}
            </div>
          ) : undefined
        }
        heroDecor={
          <>
            <div className="blog-hero-shader" aria-hidden="true">
              <VitaliaShader
                variant="liquid-ribbons"
                palette="white"
                speed={0.35}
                intensity={0.55}
                grain={0.2}
                zoom={1.0}
                budgetGroup="page-hero"
                style={{ background: "transparent" }}
              />
            </div>
            <div className="blog-hero-blob blog-hero-blob--1" aria-hidden />
            <div className="blog-hero-blob blog-hero-blob--2" aria-hidden />
        </>
      }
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
            <SearchIcon className="blog-search-icon" size={15} aria-hidden />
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

      <AnimatePresence mode="popLayout" initial={false}>
        {filtered.length > 0 ? (
          <motion.div
            key="blog-grid"
            layout
            className="hub-grid"
            transition={{ layout: SPRING_LAYOUT }}
          >
            {filtered.map((a, i) => (
              <ArticleCard key={a.slug} article={a} index={i} />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="blog-empty"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={FADE_FAST}
          >
            <ContentEmptyState
              icon={<SearchIcon size={48} aria-hidden />}
              description={
                <>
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
                </>
              }
              action={
                <Button variant="primary" shape="pill" onClick={handleClearFilters}>
                  Ver todos los artículos
                </Button>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
      </ContentHubShell>
    </div>
  );
}

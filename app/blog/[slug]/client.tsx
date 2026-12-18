'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import { useState, useEffect, useMemo, useRef } from 'react';
import { getCategoryColor } from '@/lib/blog-categories';
import { normalizeImg } from '@/lib/content-helpers';
import { useAuth } from '@/lib/auth-context';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { ChevronDownIcon } from '@animateicons/react/lucide/chevron-down-icon';
import { ListIcon } from '@animateicons/react/lucide/list-icon';
import './article.css';

/* ── Types ──────────────────────────────────────────────────── */
interface TocEntry { id: string; title: string; }
interface Section  { id: string; title: string; content: string; }
interface Article {
  slug: string;
  title: string;
  category: string;
  readingTime: string;
  description: string;
  image: string;
  introduction: string;
  tableOfContents: TocEntry[];
  sections: Section[];
  keywords?: string;
}

/* ── Category color ─────────────────────────────────────────── */
function catColor(cat: string) { return getCategoryColor(cat); }

/* ── Reading progress hook ──────────────────────────────────── */
function useReadingProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const scrolled = el.scrollTop;
      const total = el.scrollHeight - el.clientHeight;
      setProgress(total > 0 ? (scrolled / total) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return progress;
}

/* ── Active section highlight ───────────────────────────────── */
/* Scroll-position based: the last heading above the reading line
   wins, which stays accurate when skipping through long sections
   and always lands on the final section at the bottom of the page. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    if (!ids.length) return;

    const sections = ids
      .map(id => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const readingLine = 132;

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;

      if (atBottom) {
        setActive(ids[ids.length - 1]);
        return;
      }

      let current = ids[0];
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= readingLine) current = el.id;
        else break;
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}

function TocNav({
  items,
  activeId,
}: {
  items: { id: string; title: string }[];
  activeId: string | null;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const [box, setBox] = useState<{ y: number; h: number; visible: boolean }>({
    y: 0,
    h: 0,
    visible: false,
  });

  const moveTo = (el: HTMLElement | null) => {
    const list = listRef.current;
    if (!el || !list) return;
    const listRect = list.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setBox({ y: rect.top - listRect.top, h: rect.height, visible: true });
  };

  const syncToActive = () => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>('.article-toc-link.active');
    if (active) moveTo(active);
    else setBox((b) => ({ ...b, visible: false }));
  };

  useEffect(() => {
    syncToActive();
    // Re-sync on resize (line wraps can change item height/position).
    window.addEventListener('resize', syncToActive);
    return () => window.removeEventListener('resize', syncToActive);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, items]);

  return (
    <div className="article-toc-list-wrap" onMouseLeave={syncToActive} onBlurCapture={syncToActive}>
      <div
        className="article-toc-hoverbox"
        aria-hidden
        style={{
          transform: `translateY(${box.y}px)`,
          height: box.h,
          opacity: box.visible ? 1 : 0,
        }}
      />
      <ol className="article-toc-list" ref={listRef}>
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={`article-toc-link${isActive ? ' active' : ''}`}
                aria-current={isActive ? 'location' : undefined}
                onMouseEnter={(e) => moveTo(e.currentTarget)}
                onFocus={(e) => moveTo(e.currentTarget)}
              >
                <span className="article-toc-link-text">{item.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ARTICLE CLIENT
   ══════════════════════════════════════════════════════════════ */
export default function ArticleClient({ article }: { article: Article }) {
  const tocSummaryHover = useIconHover({
    trigger: [
      { icon: 'list', trigger: 'hover' },
      { icon: 'chevron', trigger: 'hover' },
    ],
  });
  const progress = useReadingProgress();
  const sectionIds = useMemo(
    () => ['introduction', ...article.sections.map(s => s.id)],
    [article.sections]
  );
  const activeId = useActiveSection(sectionIds);
  const { user, loading: authLoading } = useAuth();
  const color    = catColor(article.category);
  const [imgErr, setImgErr] = useState(false);

  const tocItems = useMemo(
    () => [{ id: 'introduction', title: 'Introducción' }, ...article.tableOfContents],
    [article.tableOfContents]
  );

  const tocList = <TocNav items={tocItems} activeId={activeId} />;

  return (
    <>
      {/* Reading progress bar */}
      <div
        className="article-progress-bar"
        role="progressbar"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ width: `${progress}%`, '--progress-color': color } as React.CSSProperties}
      />

      <div className="article-page">

        {/* ── Editorial header ───────────────────────────── */}
        <header className="article-hero">
          <div className="article-hero-header">
            <div className="article-hero-meta">
              <span className="article-cat-badge">
                {article.category}
              </span>
              <span className="article-cat-badge">
                <ClockIcon size={14} aria-hidden />
                {article.readingTime}
              </span>
            </div>
            <h1 className="article-hero-title">{article.title}</h1>
          </div>

          <figure className="article-hero-media">
            {!imgErr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={normalizeImg(article.image)}
                alt={article.title}
                className="article-hero-img"
                onError={() => setImgErr(true)}
              />
            ) : (
              <div
                className="article-hero-img article-hero-fallback"
                style={{ background: `linear-gradient(135deg, ${color}18, ${color}06)` }}
              />
            )}
          </figure>
        </header>

        {/* ── Body: content + TOC rail ────────────────────── */}
        <div className="article-body">

          {/* Table of contents — collapsible on mobile / tablet */}
          <details
            className="article-toc-mobile"
            style={{ '--toc-accent': color } as React.CSSProperties}
          >
            <summary className="article-toc-mobile-summary" {...tocSummaryHover.trigger}>
              <span className="article-toc-mobile-label">
                <ListIcon {...tocSummaryHover.icon.list} size={15} aria-hidden />
                Contenidos
              </span>
              <ChevronDownIcon {...tocSummaryHover.icon.chevron} size={16} className="article-toc-mobile-chevron" aria-hidden />
            </summary>
            <nav aria-label="Tabla de contenidos">
              {tocList}
            </nav>
          </details>

          {/* Table of contents — sticky rail on desktop */}
          <aside
            className="article-toc"
            aria-label="Tabla de contenidos"
            style={{ '--toc-accent': color } as React.CSSProperties}
          >
            <h2 className="article-toc-title">Contenidos</h2>
            <nav>
              {tocList}
            </nav>
          </aside>

          {/* Main article content */}
          <article className="article-content" id="article-main">

            {/* Introduction */}
            <section id="introduction" className="article-section article-section--intro">
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: article.introduction }}
              />
            </section>

            {/* Sections */}
            {article.sections.map(section => (
              <section key={section.id} id={section.id} className="article-section">
                <h2 className="article-section-title" style={{ '--section-color': color } as React.CSSProperties}>
                  {section.title}
                </h2>
                <div
                  className="article-prose"
                  dangerouslySetInnerHTML={{ __html: section.content }}
                />
              </section>
            ))}

            {/* CTA (only for logged-out visitors) */}
            {!authLoading && !user && (
              <div className="article-cta">
                <div className="article-cta-icon" style={{ background: `linear-gradient(135deg, ${color}, #80CACD)` }}>
                  <HeartIcon size={22} color="white" aria-hidden />
                </div>
                <div>
                  <p className="article-cta-title">¿Quieres un plan personalizado?</p>
                  <p className="article-cta-text">Vitalia adapta rutinas, meditaciones y nutrición a tu perfil de bienestar único.</p>
                </div>
                <Link href="/crear-cuenta" className="article-cta-btn" style={{ background: color }}>
                  Empezar gratis
                </Link>
              </div>
            )}
          </article>
        </div>
      </div>
    </>
  );
}

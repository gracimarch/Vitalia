'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuthGuard from '@/components/auth/AuthGuard';
import { UisAngleRight } from '@iconscout/react-unicons-solid';
import { UilFrown } from '@iconscout/react-unicons';
import '@/app/blog/blog.css'; // Reusing the magic bento grid cards styles from blog

interface Dieta {
  slug: string;
  title: string;
  type: string;
  duration: string;
  introduction: string;
  image: string;
}

interface Props {
  dietas: Dieta[];
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, '').slice(0, 140);
}

function normalizeImg(raw: string): string {
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  const clean = raw.replace(/^\.\.\//, '');
  return `/${clean}`;
}

function DietaCard({ dieta, index }: { dieta: Dieta; index: number }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(dieta.introduction);
  const color = '#E1947F'; // Primary brand orange for nutrition

  const fallbackImg = 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=600&auto=format&fit=crop';
  const finalImage = (!dieta.image || imgErr) ? fallbackImg : normalizeImg(dieta.image);

  return (
    <article
      className="blog-card"
      style={{ '--card-accent': color, animationDelay: `${index * 0.06}s` } as React.CSSProperties}
      aria-label={dieta.title}
    >
      {/* Thumbnail */}
      <div className={`blog-card-thumb ${!imgLoaded ? 'blog-skeleton' : ''}`}>
        <img
          src={finalImage}
          alt={dieta.title}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => { if (!imgErr) setImgErr(true); setImgLoaded(true); }}
          style={{ opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.3s ease, transform 0.4s ease' }}
          ref={(el) => {
            if (el && el.complete && !imgLoaded) {
              setImgLoaded(true);
            }
          }}
        />
        <span className="blog-card-category" style={{ background: color }}>{dieta.duration}</span>
      </div>

      {/* Body */}
      <div className="blog-card-body">
        <h2 className="blog-card-title">{dieta.title}</h2>
        <p className="blog-card-excerpt">{preview}…</p>
        <footer className="blog-card-footer">
          <span className="blog-card-time">
            <i className="fa-solid fa-carrot" style={{marginRight: '6px'}} aria-hidden></i>
            Plan de {dieta.duration}
          </span>
          <Link href={`/dietas/${dieta.slug}`} className="blog-card-link" aria-label={`Ver dieta: ${dieta.title}`}>
            Ver plan
            <UisAngleRight size={14} aria-hidden />
          </Link>
        </footer>
      </div>
    </article>
  );
}

export default function DietasClient({ dietas }: Props) {
  return (
    <AuthGuard>
    <div className="blog-wrapper">
      <header className="blog-hero">
        <div className="blog-hero-inner">
          <h1 className="blog-hero-title">Planes de Nutrición</h1>
          <p className="blog-hero-subtitle">Cuida tu alimentación con calma y equilibrio. Explora el plan que mejor se adapte a tus gustos y necesidades.</p>
        </div>
      </header>
      <main className="blog-grid-wrap">
        {dietas.length > 0 ? (
          <div className="blog-grid" role="feed" aria-busy="false">
            {dietas.map((dieta, i) => (
              <DietaCard key={dieta.slug} dieta={dieta} index={i} />
            ))}
          </div>
        ) : (
          <div className="blog-empty">
            <UilFrown size={48} aria-hidden />
            <h2>Aún no hay planes disponibles</h2>
            <p>Estamos preparando nuevas opciones para ti. Vuelve pronto.</p>
          </div>
        )}
      </main>
    </div>
    </AuthGuard>
  );
}

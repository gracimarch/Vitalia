'use client';

import { useState } from 'react';
import Link from 'next/link';
import AuthGuard from '@/components/auth/AuthGuard';
import { UisAngleRight, UisClock } from '@iconscout/react-unicons-solid';
import { UilFrown } from '@iconscout/react-unicons';
import '@/app/blog/blog.css'; // Reusing the same magic bento grid cards styles from blog

interface Rutina {
  slug: string;
  title: string;
  level: string;
  duration: string;
  introduction: string;
  image: string;
}

interface Props {
  rutinas: Rutina[];
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, '').slice(0, 140);
}

function normalizeImg(raw: string): string {
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  const clean = raw.replace(/^\.\.\//, '');
  return `/${clean}`;
}

function RutinaCard({ rutina, index }: { rutina: Rutina; index: number }) {
  const [imgErr, setImgErr] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const preview = stripHtml(rutina.introduction);
  const color = '#B571DE'; // Primary brand purple

  const fallbackImg = 'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=600&auto=format&fit=crop';
  const finalImage = (!rutina.image || imgErr) ? fallbackImg : normalizeImg(rutina.image);

  return (
    <article
      className="blog-card"
      style={{ '--card-accent': color, animationDelay: `${index * 0.06}s` } as React.CSSProperties}
      aria-label={rutina.title}
    >
      {/* Thumbnail */}
      <div className={`blog-card-thumb ${!imgLoaded ? 'blog-skeleton' : ''}`}>
        <img
          src={finalImage}
          alt={rutina.title}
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
        <span className="blog-card-category" style={{ background: color }}>{rutina.level}</span>
      </div>

      {/* Body */}
      <div className="blog-card-body">
        <h2 className="blog-card-title">{rutina.title}</h2>
        <p className="blog-card-excerpt">{preview}…</p>
        <footer className="blog-card-footer">
          <span className="blog-card-time">
            <UisClock size={14} style={{ marginRight: '6px' }} aria-hidden />
            {rutina.duration.split(' ')[0]} min
          </span>
          <Link href={`/rutinas/${rutina.slug}`} className="blog-card-link" aria-label={`Ver rutina: ${rutina.title}`}>
            Ver rutina
            <UisAngleRight size={14} aria-hidden />
          </Link>
        </footer>
      </div>
    </article>
  );
}

export default function RutinasClient({ rutinas }: Props) {
  return (
    <AuthGuard>
    <div className="blog-wrapper">
      <header className="blog-hero">
        <div className="blog-hero-inner">
          <h1 className="blog-hero-title">Rutinas de Ejercicio</h1>
          <p className="blog-hero-subtitle">Encuentra la rutina perfecta para activar tu cuerpo y mente a tu propio ritmo.</p>
        </div>
      </header>
      <main className="blog-grid-wrap">
        {rutinas.length > 0 ? (
          <div className="blog-grid" role="feed" aria-busy="false">
            {rutinas.map((rutina, i) => (
              <RutinaCard key={rutina.slug} rutina={rutina} index={i} />
            ))}
          </div>
        ) : (
          <div className="blog-empty">
            <UilFrown size={48} aria-hidden />
            <h2>Aún no hay rutinas disponibles</h2>
            <p>Estamos preparando nuevas opciones para ti. Vuelve pronto.</p>
          </div>
        )}
      </main>
    </div>
    </AuthGuard>
  );
}

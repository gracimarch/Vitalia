'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthGuard from '@/components/auth/AuthGuard';
import {
  ContentEmptyState,
  ContentHubShell,
} from '@/components/ui/ContentHub';
import { AnnoyedIcon, HeadphonesIcon } from '@animateicons/react/lucide';
import { logSession } from '@/lib/progress';
import './meditaciones.css';

interface Meditation {
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  color: string;
}

interface Props {
  meditations: Meditation[];
}

function MeditationCard({
  meditation,
  index,
  isActive,
  onPlay,
}: {
  meditation: Meditation;
  index: number;
  isActive?: boolean;
  onPlay: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (isActive && cardRef.current && audioRef.current) {
      const timer = setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        audioRef.current?.play().catch((e) => console.log('Autoplay prevented:', e));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  return (
    <article
      ref={cardRef}
      className={`hub-card meditation-card${isActive ? ' active-meditation' : ''}`}
      style={
        {
          '--card-accent': '#27858C', // --accent-calm (deep, AA on white)
          animationDelay: `${index * 0.06}s`,
        } as React.CSSProperties
      }
      aria-label={meditation.title}
    >
      <div className="hub-card-body">
        <h2 className="hub-card-title">{meditation.title}</h2>
        <p className="hub-card-excerpt">{meditation.description}</p>
        <div className="meditation-player-container">
          <audio
            ref={audioRef}
            controls
            controlsList="nodownload"
            className="meditation-audio"
            onPlay={(e) => {
              const audios = document.querySelectorAll('audio');
              audios.forEach((a) => {
                if (a !== e.currentTarget) {
                  a.pause();
                }
              });
              onPlay();
            }}
            onEnded={() => {
              const minutes = parseInt(meditation.duration, 10) || 10;
              logSession(minutes);
            }}
          >
            <source src={meditation.src} type="audio/mpeg" />
            Tu navegador no soporta el elemento de audio.
          </audio>
        </div>
        <footer className="hub-card-footer meditation-card-footer">
          <span className="hub-card-meta">
            <HeadphonesIcon size={14} aria-hidden />
            {meditation.duration}
          </span>
        </footer>
      </div>
    </article>
  );
}

function MeditacionesGrid({ meditations }: { meditations: Meditation[] }) {
  const searchParams = useSearchParams();
  const playId = searchParams.get('play');
  const [selectedId, setSelectedId] = useState<string | null>(playId);
  const [prevPlayId, setPrevPlayId] = useState<string | null>(playId);

  if (playId !== prevPlayId) {
    setPrevPlayId(playId);
    if (playId) {
      setSelectedId(playId);
    }
  }

  return (
    <div className="hub-grid" role="feed" aria-busy="false">
      {meditations.map((meditation, i) => (
        <MeditationCard
          key={meditation.id}
          meditation={meditation}
          index={i}
          isActive={selectedId === meditation.id}
          onPlay={() => setSelectedId(meditation.id)}
        />
      ))}
    </div>
  );
}

export default function MeditacionClient({ meditations }: Props) {
  return (
    <AuthGuard>
      <ContentHubShell
        library
        title="Meditación y Mindfulness"
        subtitle="Un espacio de calma para pausar, respirar y reconectar contigo."
        sectionLabel="Meditaciones guiadas"
      >
        {meditations.length > 0 ? (
          <Suspense fallback={<div className="hub-grid">Cargando meditaciones...</div>}>
            <MeditacionesGrid meditations={meditations} />
          </Suspense>
        ) : (
          <ContentEmptyState
            icon={<AnnoyedIcon size={48} aria-hidden />}
            title="Aún no hay meditaciones disponibles"
            description="Estamos preparando nuevas sesiones para ti. Vuelve pronto."
          />
        )}
      </ContentHubShell>
    </AuthGuard>
  );
}

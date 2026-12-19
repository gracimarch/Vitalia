'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthGuard from '@/components/auth/AuthGuard';
import {
  ContentEmptyState,
  ContentHubShell,
} from '@/components/ui/ContentHub';
import { AnnoyedIcon } from '@animateicons/react/lucide/annoyed-icon';
import { HeadphonesIcon } from '@animateicons/react/lucide/headphones-icon';
import { PauseIcon } from '@animateicons/react/lucide/pause-icon';
import { PlayIcon } from '@animateicons/react/lucide/play-icon';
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

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const handleOtherPlay = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail !== meditation.id && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };
    window.addEventListener('vitalia:audio-play', handleOtherPlay);
    return () => window.removeEventListener('vitalia:audio-play', handleOtherPlay);
  }, [meditation.id]);

  useEffect(() => {
    if (isActive && cardRef.current && audioRef.current) {
      const timer = setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.dispatchEvent(new CustomEvent('vitalia:audio-play', { detail: meditation.id }));
        audioRef.current?.play().catch((e) => console.log('Autoplay prevented:', e));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isActive, meditation.id]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
      } catch (e) {
        console.log('Playback prevented:', e);
      }
    } else {
      audio.pause();
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration || 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = Number(e.target.value);
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const totalLabel = duration > 0 ? formatTime(duration) : meditation.duration;

  return (
    <article
      ref={cardRef}
      className={`hub-card meditation-card${isActive ? ' active-meditation' : ''}${isPlaying ? ' is-playing' : ''}`}
      style={
        {
          '--card-accent': '#27858C',
          animationDelay: `${index * 0.06}s`,
        } as React.CSSProperties
      }
      aria-label={meditation.title}
    >
      <div className="meditation-card-top">
        <div className="meditation-card-icon" aria-hidden="true">
          <HeadphonesIcon size={22} />
        </div>
        <span className="meditation-card-duration">
          {meditation.duration}
        </span>
      </div>

      <div className="hub-card-body meditation-card-body">
        <p className="meditation-card-eyebrow">Meditación guiada</p>
        <h2 className="hub-card-title meditation-card-title">{meditation.title}</h2>
        <p className="hub-card-excerpt meditation-card-desc">{meditation.description}</p>

        <div className="meditation-player" aria-label={`Reproductor de ${meditation.title}`}>
          <audio
            ref={audioRef}
            preload="none"
            className="meditation-audio-native"
            onPlay={() => {
              window.dispatchEvent(new CustomEvent('vitalia:audio-play', { detail: meditation.id }));
              setIsPlaying(true);
              onPlay();
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentTime(0);
              const minutes = parseInt(meditation.duration, 10) || 10;
              logSession(minutes);
            }}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onDurationChange={handleLoadedMetadata}
          >
            <source src={meditation.src} type="audio/mpeg" />
            Tu navegador no soporta el elemento de audio.
          </audio>

          <button
            type="button"
            className="meditation-play-btn"
            onClick={togglePlay}
            aria-label={isPlaying ? `Pausar ${meditation.title}` : `Reproducir ${meditation.title}`}
            aria-pressed={isPlaying}
          >
            {isPlaying ? <PauseIcon size={20} aria-hidden /> : <PlayIcon size={20} aria-hidden />}
          </button>

          <div className="meditation-player-main">
            <div className="meditation-progress-row">
              <input
                type="range"
                className="meditation-progress"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                aria-label={`Progreso de ${meditation.title}`}
                style={{ backgroundSize: `${progress}% 100%` }}
              />
            </div>
            <div className="meditation-time-row">
              <span className="meditation-time">{formatTime(currentTime)}</span>
              <span className="meditation-time meditation-time--total">{totalLabel}</span>
            </div>
          </div>
        </div>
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

'use client';

import { useEffect, useRef, useState } from 'react';
import { useIconHover } from '@animateicons/react';
import { MicIcon, PauseIcon, PlayIcon } from '@animateicons/react/lucide';
import { logSession } from '@/lib/progress';
import { useAuth } from '@/lib/auth-context';
import { recordResourceCompletion } from '@/lib/progress-service';
import type { MeditacionItem } from './types';

interface InlineAudioPlayerProps {
  meditation: MeditacionItem;
  compact?: boolean;
  embedded?: boolean;
  eyebrow?: string;
  hideEyebrow?: boolean;
  index?: number;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function InlineAudioPlayer({
  meditation,
  compact = false,
  embedded = false,
  eyebrow,
  hideEyebrow = false,
  index = 0,
}: InlineAudioPlayerProps) {
  const { user } = useAuth();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [completedOnce, setCompletedOnce] = useState(false);
  const playBtnHover = useIconHover();

  // Pause this player if another inline audio starts playing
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

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      window.dispatchEvent(new CustomEvent('vitalia:audio-play', { detail: meditation.id }));
      audio.play().catch(() => {
        setIsPlaying(false);
      });
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(nextTime)) return;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const variant = ((index % 3) + 3) % 3;

  return (
    <article
      className={`me-audio-card ${compact ? 'me-audio-card--compact' : ''} ${embedded ? 'me-audio-card--embedded' : `me-gradient-v${variant}`} ${isPlaying ? 'is-playing' : ''}`}
      aria-label={`Meditación: ${meditation.title}`}
    >
      <audio
        ref={audioRef}
        preload="metadata"
        src={meditation.src}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          const mins = parseInt(meditation.duration, 10) || 5;
          logSession(mins);
          if (user) {
            void recordResourceCompletion(user.uid, 'meditation', meditation.id, mins);
          }
          setCompletedOnce(true);
        }}
      />

      <button
        type="button"
        className="me-audio-play-btn"
        onClick={togglePlay}
        aria-label={isPlaying ? `Pausar ${meditation.title}` : `Reproducir ${meditation.title}`}
        aria-pressed={isPlaying}
        {...playBtnHover.triggerProps}
      >
        {isPlaying ? (
          <PauseIcon ref={playBtnHover.ref} size={20} aria-hidden />
        ) : (
          <PlayIcon ref={playBtnHover.ref} size={20} aria-hidden />
        )}
      </button>

      <div className="me-audio-body">
        {(!hideEyebrow || completedOnce) && (
          <div className="me-audio-meta">
            {!hideEyebrow && (
              <span className="me-audio-eyebrow">
                <MicIcon size={13} aria-hidden />
                {eyebrow ?? meditation.duration}
              </span>
            )}
            {completedOnce && (
              <span className="me-audio-done" aria-live="polite">
                Sesión registrada
              </span>
            )}
          </div>
        )}

        <h3 className="me-audio-title">{meditation.title}</h3>
        {!compact && <p className="me-audio-desc">{meditation.description}</p>}

        <div className="me-audio-scrubber">
          <span className="me-audio-time">{formatClock(currentTime)}</span>
          <div className="me-audio-track-wrap">
            <div className="me-audio-track-bg">
              <div className="me-audio-track-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={1}
              value={duration ? currentTime : 0}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label={`Progreso de ${meditation.title}`}
              className="me-audio-range"
              disabled={!duration}
            />
          </div>
          <span className="me-audio-time">
            {duration > 0 ? formatClock(duration) : meditation.duration}
          </span>
        </div>
      </div>
    </article>
  );
}

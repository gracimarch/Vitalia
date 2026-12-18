'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useIconHover } from '@animateicons/react';
import { MicIcon } from '@animateicons/react/lucide/mic-icon';
import { PauseIcon } from '@animateicons/react/lucide/pause-icon';
import { PlayIcon } from '@animateicons/react/lucide/play-icon';
import { logSession } from '@/lib/progress';
import { useAuth } from '@/lib/auth-context';
import { recordResourceCompletion } from '@/lib/progress-service';
import { VitaliaShader } from '@/components/ui/VitaliaShader';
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
  const reduce = useReducedMotion() ?? false;

  // Reset player state when the meditation changes (e.g. mood/context changes).
  const meditationKey = `${meditation.id}::${meditation.src}`;
  const [activeMeditationKey, setActiveMeditationKey] = useState(meditationKey);
  if (meditationKey !== activeMeditationKey) {
    setActiveMeditationKey(meditationKey);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCompletedOnce(false);
  }

  // Sync the underlying audio element when the source changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.load();
  }, [meditation.id, meditation.src]);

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
  const meditationShaders = [
    { speed: 0.2,  intensity: 1.2,  zoom: 0.8,  colorShift: -0.35, shape: 0.15 },
    { speed: 0.65, intensity: 0.7,  zoom: 1.4,  colorShift: 0.3,   shape: 0.85 },
    { speed: 0.35, intensity: 1.35, zoom: 0.65, colorShift: -0.55, shape: 0.4  },
    { speed: 0.9,  intensity: 0.85, zoom: 1.2,  colorShift: 0.15,  shape: 0.7  },
  ] as const;
  const shader = meditationShaders[((index % meditationShaders.length) + meditationShaders.length) % meditationShaders.length];

  return (
    <article
      className={`me-audio-card ${compact ? 'me-audio-card--compact' : ''} ${embedded ? 'me-audio-card--embedded' : `me-gradient-v${variant}`} ${isPlaying ? 'is-playing' : ''}`}
      aria-label={`Meditación: ${meditation.title}`}
    >
      {!embedded && (
        <VitaliaShader
          className="me-audio-card__shader"
          variant="living-waves"
          palette="glacial-duo"
          speed={isPlaying ? 2.5 : 0}
          intensity={shader.intensity}
          zoom={shader.zoom}
          colorShift={shader.colorShift}
          shape={shader.shape}
          priority={isPlaying ? "content" : "ambient"}
          budgetGroup="audio"
        />
      )}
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

        <AnimatePresence mode="wait" initial={false}>
          <motion.h3
            key={meditation.id + '-title'}
            className="me-audio-title"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(5px)' }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(5px)' }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
          >
            {meditation.title}
          </motion.h3>
        </AnimatePresence>
        {!compact && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={meditation.id + '-desc'}
              className="me-audio-desc"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(5px)' }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(5px)' }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
            >
              {meditation.description}
            </motion.p>
          </AnimatePresence>
        )}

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

'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useIconHover } from '@animateicons/react';
import { EASE_OUT } from '@/lib/ease';
import { SkipBackIcon } from '@animateicons/react/lucide/skip-back-icon';
import { SkipForwardIcon } from '@animateicons/react/lucide/skip-forward-icon';
import { XIcon } from '@animateicons/react/lucide/x-icon';
import { ChevronsRightIcon } from '@animateicons/react/lucide/chevrons-right-icon';
import { ArrowLeftIcon } from '@animateicons/react/lucide/arrow-left-icon';
import { PlayIcon } from '@animateicons/react/lucide/play-icon';
import { PauseIcon } from '@animateicons/react/lucide/pause-icon';
import { PartyPopperIcon } from '@animateicons/react/lucide/party-popper-icon';
import { VoiceService } from '@/lib/voice';
import {
  COMPLETION_SPEECH,
  COUNTDOWN_SECONDS,
  REST_PHRASES,
  exerciseSpeech,
  getWarmupDetail,
  restSpeech,
  warmupSpeech,
} from '@/lib/routine-speech';
import { logSession } from '@/lib/progress';
import { Button } from '@/components/ui/Button';
import SquareBreathing from './SquareBreathing';

interface ExerciseDetail {
  id: string;
  name: string;
  desc: string;
  media?: { type: string; url: string };
}

interface RoutineItem {
  exerciseId: string;
  duration: number;
  rest: number;
  sets?: number;
  title?: string;
  description?: string;
}

interface RoutineData {
  slug: string;
  title: string;
  duration: string;
  warmup_text?: string;
  image: string;
  exercises: RoutineItem[];
}

interface FlatExercise {
  exerciseId: string;
  title: string;
  description: string;
  videoSrc: string;
  duration: number;
  rest: number;
  setIndex: number;
  totalSets: number;
}

type PlayerScreen = 'idle' | 'warmup' | 'exercise' | 'rest' | 'finished';

function formatMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function RoutinePlayer({
  routine,
  exerciseDetails,
}: {
  routine: RoutineData;
  exerciseDetails: ExerciseDetail[];
}) {
  const reduce = useReducedMotion() ?? false;
  const [screen, setScreen] = useState<PlayerScreen>('idle');
  const startBtnHover = useIconHover();
  const warmupCloseHover = useIconHover();
  const warmupSkipHover = useIconHover();
  const exerciseCloseHover = useIconHover();
  const prevBtnHover = useIconHover();
  const playPauseHover = useIconHover();
  const nextBtnHover = useIconHover();
  const nextUpSkipHover = useIconHover();
  const restCloseHover = useIconHover();
  const restSkipHover = useIconHover();
  const finishCloseHover = useIconHover();
  const finishBackHover = useIconHover();
  const partyIconRef = useRef<{ startAnimation: () => void; stopAnimation: () => void } | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingMs, setRemainingMs] = useState(0);
  const [totalMs, setTotalMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showDesc, setShowDesc] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [restPhrase, setRestPhrase] = useState(REST_PHRASES[0]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const rafRef = useRef<number | null>(null);
  const endTimeRef = useRef<number>(0);
  const remainingRef = useRef<number>(0);
  const lastAnnouncedSecRef = useRef<number>(-1);
  const onCompleteRef = useRef<(() => void) | null>(null);
  const descTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPausedRef = useRef(false);
  const sessionLoggedRef = useRef(false);

  const flatExercises = useMemo<FlatExercise[]>(() => {
    const FALLBACK_VIDEO = 'https://www.pexels.com/es-es/download/video/33987363/';
    const EXERCISE_VIDEO_OVERRIDES: Record<string, string> = {
      worlds_greatest_stretch: 'https://www.pexels.com/es-es/download/video/9001923/',
      downward_dog: 'https://www.pexels.com/es-es/download/video/8534323/',
      dead_bug: 'https://www.pexels.com/es-es/download/video/2376809/',
      superman: 'https://www.pexels.com/es-es/download/video/6326662/',
    };
    const expanded: FlatExercise[] = [];
    routine.exercises.forEach((ex) => {
      const details = exerciseDetails.find((e) => e.id === ex.exerciseId);
      const sets = ex.sets || 1;
      const baseTitle = ex.title || details?.name || 'Ejercicio';
      const baseDesc = ex.description || details?.desc || '';
      const isBreathing = ex.exerciseId === 'square_breathing';
      const videoSrc =
        EXERCISE_VIDEO_OVERRIDES[ex.exerciseId] ||
        details?.media?.url ||
        (isBreathing ? '' : FALLBACK_VIDEO);

      for (let i = 0; i < sets; i++) {
        expanded.push({
          exerciseId: ex.exerciseId,
          title: sets > 1 ? `${baseTitle} (Serie ${i + 1}/${sets})` : baseTitle,
          description: baseDesc,
          videoSrc,
          duration: ex.duration,
          rest: ex.rest,
          setIndex: i + 1,
          totalSets: sets,
        });
      }
    });
    return expanded;
  }, [routine, exerciseDetails]);

  const totalRoutineMinutes = useMemo(() => {
    const totalSec = flatExercises.reduce((sum, ex) => sum + ex.duration + ex.rest, 0);
    return Math.max(1, Math.ceil(totalSec / 60));
  }, [flatExercises]);

  const cancelTimer = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const clearDescTimer = useCallback(() => {
    if (descTimerRef.current) {
      clearTimeout(descTimerRef.current);
      descTimerRef.current = null;
    }
  }, []);

  const tickRef = useRef<(isBreathing: boolean) => void>(() => {});

  const tick = useCallback(
    (isBreathing: boolean) => {
      if (isPausedRef.current) return;
      const now = performance.now();
      const rem = endTimeRef.current - now;
      remainingRef.current = Math.max(0, rem);
      setRemainingMs(remainingRef.current);

      const sec = Math.ceil(remainingRef.current / 1000);
      if (sec <= 3 && sec > 0 && sec !== lastAnnouncedSecRef.current) {
        if (!isBreathing) {
          VoiceService.speak(sec.toString(), true);
        }
        lastAnnouncedSecRef.current = sec;
      }

      if (rem <= 0) {
        cancelTimer();
        onCompleteRef.current?.();
      } else {
        rafRef.current = requestAnimationFrame(() => tickRef.current(isBreathing));
      }
    },
    [cancelTimer]
  );

  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const startCountdown = useCallback(
    (seconds: number, onComplete: () => void, isBreathing = false) => {
      cancelTimer();
      const ms = seconds * 1000;
      setTotalMs(ms);
      setRemainingMs(ms);
      remainingRef.current = ms;
      lastAnnouncedSecRef.current = -1;
      onCompleteRef.current = onComplete;
      isPausedRef.current = false;
      setIsPaused(false);
      endTimeRef.current = performance.now() + ms;
      rafRef.current = requestAnimationFrame(() => tick(isBreathing));
    },
    [cancelTimer, tick]
  );

  const finishRoutine = useCallback(() => {
    cancelTimer();
    clearDescTimer();
    setScreen('finished');
    VoiceService.speak(COMPLETION_SPEECH);
    if (!sessionLoggedRef.current) {
      sessionLoggedRef.current = true;
      logSession(totalRoutineMinutes);
    }
  }, [cancelTimer, clearDescTimer, totalRoutineMinutes]);

  const startExerciseRef = useRef<(idx: number) => void>(() => {});
  const startRestRef = useRef<(idx: number) => void>(() => {});

  const startRest = useCallback(
    (index: number) => {
      const ex = flatExercises[index];
      clearDescTimer();
      setShowDesc(false);
      setRestPhrase(REST_PHRASES[Math.floor(Math.random() * REST_PHRASES.length)]);
      setScreen('rest');

      const next = flatExercises[index + 1];
      VoiceService.speak(restSpeech(ex.rest, next?.title));

      if (next) {
        VoiceService.preload([
          exerciseSpeech(index + 1, next.title, next.description),
        ]);
      }

      startCountdown(ex.rest, () => {
        startExerciseRef.current(index + 1);
      });
    },
    [clearDescTimer, flatExercises, startCountdown]
  );

  const startExercise = useCallback(
    (index: number) => {
      if (index >= flatExercises.length) {
        finishRoutine();
        return;
      }

      const ex = flatExercises[index];
      const isBreathing = ex.exerciseId === 'square_breathing';
      setCurrentIndex(index);
      setScreen('exercise');

      clearDescTimer();
      if (!isBreathing && ex.description) {
        setShowDesc(true);
        descTimerRef.current = setTimeout(() => {
          setShowDesc(false);
        }, 8000);
      } else {
        setShowDesc(false);
      }

      if (!isBreathing) {
        VoiceService.speak(exerciseSpeech(index, ex.title, ex.description));
        if (ex.rest > 0) {
          VoiceService.preload([
            restSpeech(ex.rest, flatExercises[index + 1]?.title),
          ]);
        }
      }

      startCountdown(
        ex.duration,
        () => {
          if (ex.rest > 0) {
            startRestRef.current(index);
          } else {
            startExerciseRef.current(index + 1);
          }
        },
        isBreathing
      );
    },
    [clearDescTimer, finishRoutine, flatExercises, startCountdown]
  );

  useEffect(() => {
    startExerciseRef.current = startExercise;
    startRestRef.current = startRest;
  }, [startExercise, startRest]);

  const startWarmup = () => {
    VoiceService.init();
    VoiceService.preload(COUNTDOWN_SECONDS);
    sessionLoggedRef.current = false;
    setScreen('warmup');
    const detail = getWarmupDetail(routine);
    VoiceService.speak(warmupSpeech(detail));
    startCountdown(30, () => {
      startExercise(0);
    });
  };

  const closePlayer = useCallback(() => {
    cancelTimer();
    clearDescTimer();
    VoiceService.stop();
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsPaused(false);
    isPausedRef.current = false;
    setScreen('idle');
    setCurrentIndex(0);
  }, [cancelTimer, clearDescTimer]);

  const togglePause = () => {
    const currentEx = flatExercises[currentIndex];
    const isBreathing = currentEx?.exerciseId === 'square_breathing';

    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
      endTimeRef.current = performance.now() + remainingRef.current;
      if (videoRef.current && screen === 'exercise') {
        videoRef.current.play().catch(() => {});
      }
      VoiceService.resume();
      rafRef.current = requestAnimationFrame(() => tick(isBreathing));
    } else {
      cancelTimer();
      isPausedRef.current = true;
      setIsPaused(true);
      if (videoRef.current) videoRef.current.pause();
      VoiceService.pause();
    }
  };

  const handleNext = () => {
    cancelTimer();
    clearDescTimer();
    VoiceService.stop();
    if (screen === 'warmup') {
      startExercise(0);
    } else if (screen === 'exercise' || screen === 'rest') {
      startExercise(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    cancelTimer();
    clearDescTimer();
    VoiceService.stop();
    startExercise(Math.max(0, currentIndex - 1));
  };

  useEffect(() => {
    VoiceService.onSpeakingStateChange = (speaking) => {
      setIsSpeaking(speaking);
    };
    return () => {
      VoiceService.onSpeakingStateChange = null;
      cancelTimer();
      clearDescTimer();
      VoiceService.stop();
    };
  }, [cancelTimer, clearDescTimer]);

  useEffect(() => {
    if (screen !== 'idle') {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== 'finished' || reduce) return;
    partyIconRef.current?.startAnimation();
    const id = window.setInterval(() => {
      partyIconRef.current?.startAnimation();
    }, 1800);
    return () => window.clearInterval(id);
  }, [screen, reduce]);

  if (screen === 'idle') {
    return (
      <Button
        type="button"
        variant="gradient"
        tone="violet"
        size="lg"
        className="overview-start-btn"
        onClick={startWarmup}
        {...startBtnHover.triggerProps}
      >
        <PlayIcon ref={startBtnHover.ref} size={18} aria-hidden />
        <span>Comenzar rutina</span>
      </Button>
    );
  }

  const currentEx = flatExercises[currentIndex];
  const nextEx = currentIndex + 1 < flatExercises.length ? flatExercises[currentIndex + 1] : null;
  const progressPct = totalMs > 0 ? Math.max(0, (remainingMs / totalMs) * 100) : 0;
  const isBreathing = currentEx?.exerciseId === 'square_breathing';

  return (
    <>
      {/* SCREEN 2: WARMUP */}
      {screen === 'warmup' && (
        <section className="screen screen--warmup active" role="dialog" aria-modal="true" aria-label="Calentamiento">
          <button
            type="button"
            className="screen-close-btn"
            onClick={closePlayer}
            aria-label="Cerrar calentamiento"
            {...warmupCloseHover.triggerProps}
          >
            <XIcon ref={warmupCloseHover.ref} size={20} aria-hidden />
          </button>

          <div className="warmup-content">
            <h1 className="warmup-question">¿Preparado?</h1>
            <div className="hourglass-timer">
              <div className="hourglass-fill" style={{ height: `${progressPct}%` }} />
              <span className="hourglass-number">{formatMs(remainingMs)}</span>
            </div>
            <p className="warmup-detail">{getWarmupDetail(routine)}</p>
            <Button
              type="button"
              variant="gradient"
              tone="white"
              size="md"
              className="warmup-skip-btn"
              onClick={handleNext}
              {...warmupSkipHover.triggerProps}
            >
              <span>Saltar calentamiento</span>
              <ChevronsRightIcon ref={warmupSkipHover.ref} size={16} aria-hidden />
            </Button>
          </div>
        </section>
      )}

      {/* SCREEN 3: EXERCISE EXECUTION */}
      {screen === 'exercise' && currentEx && (
        <section className="screen screen--exercise active" role="dialog" aria-modal="true" aria-label={currentEx.title}>
          {currentEx.videoSrc && (
            <video
              key={currentEx.videoSrc}
              ref={videoRef}
              src={currentEx.videoSrc}
              className="exercise-video-bg"
              playsInline
              muted
              loop
              autoPlay
            />
          )}
          <div className="exercise-overlay" />

          <div className="exercise-top-bar">
            <button
              type="button"
              className="screen-close-btn"
              onClick={closePlayer}
              aria-label="Cerrar rutina"
              {...exerciseCloseHover.triggerProps}
            >
              <XIcon ref={exerciseCloseHover.ref} size={20} aria-hidden />
            </button>
            <span className="exercise-counter">
              {currentIndex + 1} / {flatExercises.length}
            </span>
          </div>

          <div className={`exercise-center ${showDesc && !isBreathing ? 'show-desc' : ''}`}>
            <p className={`exercise-desc ${isSpeaking ? 'tts-speaking' : ''}`}>
              {currentEx.description}
            </p>
          </div>

          <SquareBreathing active={isBreathing} isPaused={isPaused} />

          <div className="exercise-hud">
            <div className="exercise-timer-area">
              <div className="exercise-timer-row">
                <h2 className={`exercise-title ${isSpeaking ? 'tts-speaking' : ''}`}>
                  {currentEx.title}
                </h2>
                <span className="exercise-timer">{formatMs(remainingMs)}</span>
              </div>
              <div className="exercise-progress-track">
                <div className="exercise-progress-bar" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="exercise-controls">
              <button
                type="button"
                className="control-btn"
                onClick={handlePrev}
                aria-label="Ejercicio anterior"
                {...prevBtnHover.triggerProps}
              >
                <SkipBackIcon ref={prevBtnHover.ref} size={20} aria-hidden />
              </button>
              <button
                type="button"
                className="control-btn control-btn--main"
                onClick={togglePause}
                aria-label={isPaused ? 'Reanudar' : 'Pausar'}
                {...playPauseHover.triggerProps}
              >
                {isPaused ? (
                  <PlayIcon ref={playPauseHover.ref} size={26} aria-hidden />
                ) : (
                  <PauseIcon ref={playPauseHover.ref} size={26} aria-hidden />
                )}
              </button>
              <button
                type="button"
                className="control-btn"
                onClick={handleNext}
                aria-label="Siguiente ejercicio"
                {...nextBtnHover.triggerProps}
              >
                <SkipForwardIcon ref={nextBtnHover.ref} size={20} aria-hidden />
              </button>
            </div>

            <AnimatePresence>
              {nextEx && (
                <motion.div
                  key={nextEx.title}
                  className="next-up-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: reduce ? 0 : 0.2, ease: EASE_OUT }}
                >
                  <div className="next-up-info">
                    <span className="next-up-label">Siguiente</span>
                    <span className="next-up-title">{nextEx.title}</span>
                  </div>
                  <button
                    type="button"
                    className="next-up-skip"
                    onClick={handleNext}
                    aria-label="Saltar al siguiente"
                    {...nextUpSkipHover.triggerProps}
                  >
                    <ChevronsRightIcon ref={nextUpSkipHover.ref} size={16} aria-hidden />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* SCREEN 4: REST */}
      {screen === 'rest' && (
        <section className="screen screen--rest active" role="dialog" aria-modal="true" aria-label="Descanso">
          <button
            type="button"
            className="screen-close-btn"
            onClick={closePlayer}
            aria-label="Cerrar rutina"
            {...restCloseHover.triggerProps}
          >
            <XIcon ref={restCloseHover.ref} size={20} aria-hidden />
          </button>

          <div className="rest-content">
            <h1 className="rest-label">Descanso</h1>
            <div className="hourglass-timer">
              <div className="hourglass-fill" style={{ height: `${progressPct}%` }} />
              <span className="hourglass-number">{formatMs(remainingMs)}</span>
            </div>
            <p className="rest-motivation">{restPhrase}</p>
          </div>

          <AnimatePresence>
            {nextEx && (
              <motion.div
                key={nextEx.title}
                className="rest-next-up"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: reduce ? 0 : 0.2, ease: EASE_OUT }}
              >
                <span className="rest-next-label">Siguiente ejercicio</span>
                <span className="rest-next-title">{nextEx.title}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button type="button" className="rest-skip-btn" onClick={handleNext} {...restSkipHover.triggerProps}>
            <span>Saltar descanso</span>
            <ChevronsRightIcon ref={restSkipHover.ref} size={16} aria-hidden />
          </button>
        </section>
      )}

      {/* SCREEN 5: FINISH */}
      {screen === 'finished' && (
        <section className="screen screen--finish active" role="dialog" aria-modal="true" aria-label="Rutina completada">
          <button
            type="button"
            className="screen-close-btn"
            onClick={closePlayer}
            aria-label="Cerrar"
            {...finishCloseHover.triggerProps}
          >
            <XIcon ref={finishCloseHover.ref} size={20} aria-hidden />
          </button>

          <div className="finish-content">
            <div className={`finish-celebration${reduce ? ' is-reduced' : ''}`} aria-hidden>
              <span className="finish-confetti finish-confetti--a" />
              <span className="finish-confetti finish-confetti--b" />
              <span className="finish-confetti finish-confetti--c" />
              <span className="finish-confetti finish-confetti--d" />
              <span className="finish-confetti finish-confetti--e" />
              <span className="finish-confetti finish-confetti--f" />
              <span className="finish-confetti finish-confetti--g" />
              <span className="finish-confetti finish-confetti--h" />
              <PartyPopperIcon ref={partyIconRef} size={72} className="finish-party-icon" aria-hidden />
            </div>

            <h1 className="finish-title">¡Rutina completada!</h1>
            <p className="finish-subtitle">
              Excelente trabajo. Has dado lo mejor de ti hoy.
            </p>

            <div className="finish-stats">
              <div className="finish-stat">
                <span className="finish-stat-value">{flatExercises.length}</span>
                <span className="finish-stat-label">Ejercicios</span>
              </div>
              <div className="finish-stat">
                <span className="finish-stat-value">{totalRoutineMinutes}</span>
                <span className="finish-stat-label">Minutos</span>
              </div>
            </div>

            <Link href="/mi-espacio" className="finish-btn" onClick={closePlayer} {...finishBackHover.triggerProps}>
              <ArrowLeftIcon ref={finishBackHover.ref} size={16} aria-hidden />
              <span>Volver a Mi Espacio</span>
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

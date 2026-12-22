import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Collapsible } from '@/components/ui/Collapsible';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { SignalIcon } from '@animateicons/react/lucide/signal-icon';
import { TimerIcon } from '@animateicons/react/lucide/timer-icon';
import AuthGuard from '@/components/auth/AuthGuard';
import Pill from '@/components/ui/Pill';
import ResourceHero from '@/components/ui/ResourceHero';
import rutinaData from '@/public/data/rutina.json';
import ejerciciosData from '@/public/data/ejercicios.json';
import { formatRoutineLevel, normalizeImg } from '@/lib/content-helpers';
import './rutina.css';
import RoutinePlayer from './RoutinePlayer';
import { RoutineImage, RoutineVideoPreview } from './RoutineMedia';

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return rutinaData.rutinas.map((r) => ({
    slug: r.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const rutina = rutinaData.rutinas.find((r) => r.slug === resolvedParams.slug);
  if (!rutina) return { title: 'Rutina no encontrada' };

  return {
    title: `${rutina.title} | Vitalia`,
    description: `Rutina de ${rutina.level} - ${rutina.duration}.`,
  };
}

function getExerciseDetails(exerciseId: string) {
  return ejerciciosData.exercises.find((e) => e.id === exerciseId);
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `0:${seconds.toString().padStart(2, '0')}`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default async function RutinaPage({ params }: Props) {
  const resolvedParams = await params;
  const rutina = rutinaData.rutinas.find((r) => r.slug === resolvedParams.slug);

  if (!rutina) {
    notFound();
  }

  const imgUrl = normalizeImg(rutina.image);
  const FALLBACK_VIDEO = 'https://www.pexels.com/es-es/download/video/33987363/';
  const EXERCISE_VIDEO_OVERRIDES: Record<string, string> = {
    worlds_greatest_stretch: 'https://www.pexels.com/es-es/download/video/9001923/',
    downward_dog: 'https://www.pexels.com/es-es/download/video/8534323/',
  };
  const displayTitle = rutina.title.replace(/_/g, ' ');

  let totalSeconds = 0;
  let totalExercisesCount = 0;
  rutina.exercises.forEach((exItem) => {
    const sets = (exItem as { sets?: number }).sets || 1;
    totalSeconds += (exItem.duration + exItem.rest) * sets;
    totalExercisesCount += sets;
  });
  const totalMin = Math.max(1, Math.ceil(totalSeconds / 60));

  return (
    <AuthGuard>
      <div className="routine-page">
        <ResourceHero
          backFallbackHref="/mi-espacio"
          badges={
            <>
              <Pill variant="article" icon={<ClockIcon size={14} aria-hidden />}>
                {totalMin} min
              </Pill>
              <Pill variant="article" icon={<SignalIcon size={14} aria-hidden />}>
                {formatRoutineLevel(rutina.level)}
              </Pill>
              <Pill variant="article" icon={<TimerIcon size={14} aria-hidden />}>
                {totalExercisesCount} ejercicios
              </Pill>
            </>
          }
          title={displayTitle}
          description={
            rutina.introduction ? (
              <div dangerouslySetInnerHTML={{ __html: rutina.introduction }} />
            ) : undefined
          }
          actions={
            <RoutinePlayer
              routine={rutina as unknown as Parameters<typeof RoutinePlayer>[0]['routine']}
              exerciseDetails={
                (() => {
                  const usedIds = new Set(rutina.exercises.map((e) => e.exerciseId));
                  return ejerciciosData.exercises
                    .filter((e) => usedIds.has(e.id))
                    .map((e) => ({
                      id: e.id,
                      name: e.name,
                      desc: e.desc,
                      media: e.media,
                    })) as unknown as Parameters<typeof RoutinePlayer>[0]['exerciseDetails'];
                })()
              }
            />
          }
          media={<RoutineImage src={imgUrl} alt={displayTitle} className="overview-photo" />}
        />

        <div className="overview-shell">
          {/* Exercise Grid for quick scan */}
          <section className="overview-exercises" aria-labelledby="overview-exercises-heading">
            <div className="overview-section-head">
              <h2 id="overview-exercises-heading" className="overview-section-title">
                Ejercicios
              </h2>
            </div>

            <div className="overview-exercise-grid">
              {(() => {
                type ExItem = (typeof rutina.exercises)[number];
                const grouped: Array<{
                  exerciseId: string;
                  duration: number;
                  rest: number;
                  totalSets: number;
                }> = [];

                for (const exItem of rutina.exercises as Array<ExItem & { sets?: number }>) {
                  const sets = exItem.sets || 1;
                  const prev = grouped[grouped.length - 1];
                  // Group consecutive entries of the same exercise (e.g. left/right)
                  if (prev && prev.exerciseId === exItem.exerciseId) {
                    prev.totalSets += sets;
                    prev.rest = Math.max(prev.rest, exItem.rest);
                  } else {
                    grouped.push({
                      exerciseId: exItem.exerciseId,
                      duration: exItem.duration,
                      rest: exItem.rest,
                      totalSets: sets,
                    });
                  }
                }

                return grouped.map((exItem, index) => {
                  const details = getExerciseDetails(exItem.exerciseId);
                  const title = details?.name || 'Ejercicio';
                  const sets = exItem.totalSets;
                  const muscles = details?.muscle_focus?.slice(0, 2).join(' · ');
                  const stepNum = String(index + 1).padStart(2, '0');

                  const previewUrl =
                    EXERCISE_VIDEO_OVERRIDES[exItem.exerciseId] ||
                    details?.media?.url ||
                    FALLBACK_VIDEO;

                  return (
                    <article
                      key={`${exItem.exerciseId}-${index}`}
                      className="overview-ex-card"
                    >
                      <div className="overview-ex-card__top">
                        <span className="overview-ex-step" aria-hidden="true">
                          {stepNum}
                        </span>
                        <span className="overview-ex-duration">
                          {formatDuration(exItem.duration)}
                        </span>
                      </div>

                      <div className="overview-ex-media" aria-hidden="true">
                        <RoutineVideoPreview src={previewUrl} className="overview-ex-media__video" />
                      </div>

                      <div className="overview-ex-card__body">
                        <h3 className="overview-ex-name">{title}</h3>
                        {muscles && <p className="overview-ex-muscles">{muscles}</p>}
                      </div>

                      {(sets > 1 || exItem.rest > 0) && (
                        <p className="overview-ex-meta">
                          {sets > 1 ? `${sets} series` : ''}
                          {sets > 1 && exItem.rest > 0 ? ' · ' : ''}
                          {exItem.rest > 0 ? `Pausa ${exItem.rest}s` : ''}
                        </p>
                      )}
                    </article>
                  );
                });
              })()}
            </div>
          </section>

          {(rutina.preparation || rutina.conclusion) && (
            <Collapsible
              className="overview-notes"
              title="Preparación y recomendaciones"
              summaryClassName="overview-notes__summary"
              bodyClassName="overview-notes__body"
            >
              {rutina.preparation && (
                <div
                  className="overview-notes__section"
                  dangerouslySetInnerHTML={{ __html: rutina.preparation }}
                />
              )}
              {rutina.conclusion && (
                <div
                  className="overview-notes__section"
                  dangerouslySetInnerHTML={{ __html: rutina.conclusion }}
                />
              )}
            </Collapsible>
          )}
        </div>
      </div>
    </AuthGuard>
  );
}

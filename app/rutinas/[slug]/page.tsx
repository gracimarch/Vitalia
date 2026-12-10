import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ClockIcon,
  SignalIcon,
  TimerIcon,
  TriangleIcon,
} from '@animateicons/react/lucide';
import BackIconLink from '@/components/ui/BackIconLink';
import rutinaData from '@/public/data/rutina.json';
import ejerciciosData from '@/public/data/ejercicios.json';
import { formatRoutineLevel } from '@/lib/content-helpers';
import './rutina.css';
import RoutinePlayer from './RoutinePlayer';
import AuthWrapper from './AuthWrapper';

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

  const imgUrl =
    rutina.image.startsWith('http') || rutina.image.startsWith('/')
      ? rutina.image
      : `/${rutina.image.replace(/^\.\.\//, '')}`;

  let totalSeconds = 0;
  let totalExercisesCount = 0;
  rutina.exercises.forEach((exItem) => {
    const sets = (exItem as { sets?: number }).sets || 1;
    totalSeconds += (exItem.duration + exItem.rest) * sets;
    totalExercisesCount += sets;
  });
  const totalMin = Math.max(1, Math.ceil(totalSeconds / 60));

  return (
    <AuthWrapper>
      <div className="routine-page">
        {/* Hero */}
        <section className="overview-hero">
          <img src={imgUrl} alt={rutina.title} className="overview-hero__img" />
          <div className="overview-hero__overlay" />

          <BackIconLink href="/rutinas" className="overview-back-btn" ariaLabel="Volver a Rutinas" />

          <div className="overview-hero__content">
            <span className="overview-eyebrow">Rutina guiada</span>
            <h1 className="overview-title">{rutina.title}</h1>
            <div className="overview-badges">
              <span className="overview-badge">
                <ClockIcon size={15} aria-hidden />
                <span>{totalMin} min</span>
              </span>
              <span className="overview-badge">
                <SignalIcon size={15} aria-hidden />
                <span>{formatRoutineLevel(rutina.level)}</span>
              </span>
              <span className="overview-badge">
                <TimerIcon size={15} aria-hidden />
                <span>{totalExercisesCount} ejercicios</span>
              </span>
            </div>
          </div>
        </section>

        {/* Body */}
        <main className="overview-body">
          {rutina.introduction && (
            <div
              className="overview-description"
              dangerouslySetInnerHTML={{ __html: rutina.introduction }}
            />
          )}

          <RoutinePlayer
            routine={rutina as unknown as Parameters<typeof RoutinePlayer>[0]['routine']}
            exerciseDetails={
              ejerciciosData.exercises as unknown as Parameters<typeof RoutinePlayer>[0]['exerciseDetails']
            }
          />

          <div className="overview-exercise-list">
            <span className="overview-group-label">Ejercicios</span>

            {rutina.exercises.map((exItem, index) => {
              const details = getExerciseDetails(exItem.exerciseId);
              const title = details?.name || 'Ejercicio';
              const sets = (exItem as { sets?: number }).sets || 1;

              return (
                <div key={`${exItem.exerciseId}-${index}`} className="overview-exercise-item">
                  <div className="overview-exercise-thumb">
                    <TriangleIcon size={18} style={{ transform: 'rotate(90deg)' }} aria-hidden />
                  </div>
                  <div className="overview-exercise-info">
                    <div className="overview-exercise-name">{title}</div>
                    <div className="overview-exercise-duration">
                      {formatDuration(exItem.duration)}
                      {sets > 1 && <span className="overview-exercise-sets"> · {sets} series</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {(rutina.preparation || rutina.conclusion) && (
            <details className="overview-notes">
              <summary className="overview-notes__summary">
                Preparación y recomendaciones
              </summary>
              <div className="overview-notes__body">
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
              </div>
            </details>
          )}
        </main>
      </div>
    </AuthWrapper>
  );
}

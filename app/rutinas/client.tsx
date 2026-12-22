'use client';

import AuthGuard from '@/components/auth/AuthGuard';
import {
  ContentCard,
  ContentEmptyState,
  ContentHubShell,
} from '@/components/ui/ContentHub';
import { formatRoutineLevel, stripHtml } from '@/lib/content-helpers';
import { AnnoyedIcon } from '@animateicons/react/lucide/annoyed-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';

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

const ROUTINE_ACCENT = 'var(--accent-routine)'; // AA on light & dark surfaces
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=600&auto=format&fit=crop';

export default function RutinasClient({ rutinas }: Props) {
  return (
    <AuthGuard>
      <ContentHubShell
        library
        title="Rutinas de Ejercicio"
        subtitle="Encuentra la rutina perfecta para activar tu cuerpo y mente a tu propio ritmo."
        sectionLabel="Rutinas de ejercicio"
        toolbar={
          rutinas.length > 0 ? (
            <p className="hub-count" style={{ paddingLeft: 24, marginLeft: 8 }}>
              <strong>{rutinas.length}</strong>{' '}
              {rutinas.length === 1 ? 'rutina disponible' : 'rutinas disponibles'}
            </p>
          ) : undefined
        }
      >
        {rutinas.length > 0 ? (
          <div className="hub-grid hub-grid--photo" role="feed" aria-busy="false">
            {rutinas.map((rutina, i) => (
              <ContentCard
                key={rutina.slug}
                className="hub-card--routine"
                index={i}
                title={rutina.title}
                excerpt={`${stripHtml(rutina.introduction)}…`}
                accentColor={ROUTINE_ACCENT}
                image={rutina.image}
                fallbackImage={FALLBACK_IMG}
                badge={formatRoutineLevel(rutina.level)}
                meta={`${rutina.duration.split(' ')[0]} min`}
                metaIcon={<ClockIcon size={14} aria-hidden />}
                href={`/rutinas/${rutina.slug}`}
                ctaLabel="Ver rutina"
                linkAriaLabel={`Ver rutina: ${rutina.title}`}
              />
            ))}
          </div>
        ) : (
          <ContentEmptyState
            icon={<AnnoyedIcon size={48} aria-hidden />}
            title="Aún no hay rutinas disponibles"
            description="Estamos preparando nuevas opciones para ti. Vuelve pronto."
          />
        )}
      </ContentHubShell>
    </AuthGuard>
  );
}

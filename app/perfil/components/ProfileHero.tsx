import VitaliaAvatar from '@/components/ui/VitaliaAvatar';
import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  FlameIcon,
  StarIcon,
  TargetIcon,
} from '@animateicons/react/lucide';

export interface ProfileHeroProps {
  seed: string;
  name: string;
  email: string;
  planLabel: string;
  memberSince: string;
  completion: number;
  goalsCount: number;
  activeDays: number;
  streak: number;
  isNewProfile: boolean;
}

function completionMessage(completion: number): string {
  if (completion >= 100) return 'Tu perfil está completo. Tu plan puede ajustarse con precisión.';
  if (completion >= 60) return 'Ya casi está. Completa tus preferencias para afinar tu plan.';
  if (completion > 0) return 'Cada detalle nos ayuda a acompañarte mejor.';
  return 'Completa tu perfil para personalizar tu experiencia.';
}

export default function ProfileHero({
  seed,
  name,
  email,
  planLabel,
  memberSince,
  completion,
  goalsCount,
  activeDays,
  streak,
  isNewProfile,
}: ProfileHeroProps) {
  const safeCompletion = Math.min(100, Math.max(0, completion));

  const metrics = [
    {
      icon: TargetIcon,
      value: goalsCount,
      label: goalsCount === 1 ? 'Objetivo activo' : 'Objetivos activos',
      tone: 'purple',
    },
    {
      icon: CalendarCheckIcon,
      value: activeDays,
      label: activeDays === 1 ? 'Día activo' : 'Días activos',
      tone: 'teal',
    },
    {
      icon: FlameIcon,
      value: streak,
      label: streak === 1 ? 'Día de racha' : 'Días de racha',
      tone: 'orange',
    },
  ] as const;

  return (
    <section className="profile-hero" aria-labelledby="profile-hero-name">
      <div className="profile-hero-main">
        <div className="profile-hero-identity">
          <div className="profile-hero-avatar">
            <VitaliaAvatar
              seed={seed}
              size={92}
              style={{ borderRadius: '50%' }}
            />
          </div>

          <div className="profile-hero-info">
            <p className="profile-hero-eyebrow">
              {isNewProfile ? 'Tu nuevo espacio personal' : 'Mi perfil'}
            </p>
            <h1 className="profile-hero-name" id="profile-hero-name">
              {name}
            </h1>
            <p className="profile-hero-email">{email}</p>

            <div className="profile-hero-badges">
              <span className="profile-badge profile-badge--plan">
                <StarIcon size={12} aria-hidden />
                {planLabel}
              </span>
              <span className="profile-badge">
                <CalendarDaysIcon size={12} aria-hidden />
                Miembro desde {memberSince}
              </span>
            </div>
          </div>
        </div>

        <div className="profile-hero-side">
          <div className="profile-completion">
            <div className="profile-completion-head">
              <span>Perfil de bienestar</span>
              <strong>{safeCompletion}%</strong>
            </div>
            <div
              className="profile-completion-track"
              role="progressbar"
              aria-valuenow={safeCompletion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Perfil completado"
            >
              <span
                className="profile-completion-fill"
                style={{ width: `${safeCompletion}%` }}
              />
            </div>
            <p>{completionMessage(safeCompletion)}</p>
          </div>
        </div>
      </div>

      <div className="profile-hero-metrics" aria-label="Resumen de tu bienestar">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={`profile-metric profile-metric--${metric.tone}`}
            >
              <span className="profile-metric-icon" aria-hidden>
                <Icon size={16} />
              </span>
              <span className="profile-metric-value">{metric.value}</span>
              <span className="profile-metric-label">{metric.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

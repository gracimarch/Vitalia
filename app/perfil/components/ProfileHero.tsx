import VitaliaAvatar from '@/components/ui/VitaliaAvatar';
import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  FlameIcon,
  SparklesIcon,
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

  return (
    <>
      <section className="profile-hero" aria-labelledby="profile-hero-name">
        <div className="profile-hero-main">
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
              {safeCompletion >= 100 ? (
                <span className="profile-badge profile-badge--complete">
                  <SparklesIcon size={12} aria-hidden />
                  Perfil completo
                </span>
              ) : null}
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

        <div className="profile-hero-glow profile-hero-glow--one" aria-hidden />
        <div className="profile-hero-glow profile-hero-glow--two" aria-hidden />
      </section>

      <section className="profile-stats" aria-label="Resumen de tu bienestar">
        <div className="profile-stat-card profile-stat-card--purple">
          <span className="profile-stat-icon" aria-hidden>
            <TargetIcon size={19} />
          </span>
          <div className="profile-stat-copy">
            <span className="profile-stat-value">{goalsCount}</span>
            <span className="profile-stat-label">
              {goalsCount === 1 ? 'Objetivo activo' : 'Objetivos activos'}
            </span>
          </div>
        </div>

        <div className="profile-stat-card profile-stat-card--teal">
          <span className="profile-stat-icon" aria-hidden>
            <CalendarCheckIcon size={19} />
          </span>
          <div className="profile-stat-copy">
            <span className="profile-stat-value">{activeDays}</span>
            <span className="profile-stat-label">
              {activeDays === 1 ? 'Día activo' : 'Días activos'}
            </span>
          </div>
        </div>

        <div className="profile-stat-card profile-stat-card--orange">
          <span className="profile-stat-icon" aria-hidden>
            <FlameIcon size={19} />
          </span>
          <div className="profile-stat-copy">
            <span className="profile-stat-value">{streak}</span>
            <span className="profile-stat-label">
              {streak === 1 ? 'Día de racha' : 'Días de racha'}
            </span>
          </div>
        </div>
      </section>
    </>
  );
}

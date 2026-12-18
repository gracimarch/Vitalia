import VitaliaAvatar from '@/components/ui/VitaliaAvatar';
import { VitaliaShader } from '@/components/ui/VitaliaShader';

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
  completion,
}: Pick<ProfileHeroProps, 'seed' | 'name' | 'email' | 'completion'>) {
  const safeCompletion = Math.min(100, Math.max(0, completion));

  return (
    <section className="profile-hero" aria-labelledby="profile-hero-name">
      <VitaliaShader
        className="profile-hero-shader"
        variant="liquid-ribbons"
        palette="monochrome-violet"
        speed={0.35}
        intensity={0.5}
        zoom={1.1}
        spread={0.6}
        waveAmp={0.45}
        budgetGroup="page-hero"
      />
      <div className="profile-hero-main">
        <div className="profile-hero-identity">
          <div className="profile-hero-avatar">
            <VitaliaAvatar
              seed={seed}
              size={104}
              style={{ borderRadius: '50%' }}
            />
          </div>

          <div className="profile-hero-info">
            <p className="profile-hero-eyebrow">Tu perfil</p>
            <h1 className="profile-hero-name" id="profile-hero-name">
              {name}
            </h1>
            <p className="profile-hero-email">{email}</p>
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
    </section>
  );
}

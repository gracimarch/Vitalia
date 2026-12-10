'use client';

import { Button } from '@/components/ui/Button';
import { useIconHover } from '@animateicons/react';
import {
  CalendarDaysIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  KeyRoundIcon,
  LogOutIcon,
  MailIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
} from '@animateicons/react/lucide';
import {
  ProfileBanner,
  ProfileSection,
} from './controls';

export type AsyncActionState = 'idle' | 'sending' | 'sent' | 'error';

export default function AccountTab({
  email,
  emailVerified,
  planLabel,
  memberSince,
  isDemoUser,
  resetState,
  verificationState,
  loggingOut,
  onResetPassword,
  onSendVerification,
  onLogout,
}: {
  email: string;
  emailVerified: boolean;
  planLabel: string;
  memberSince: string;
  isDemoUser: boolean;
  resetState: AsyncActionState;
  verificationState: AsyncActionState;
  loggingOut: boolean;
  onResetPassword: () => void;
  onSendVerification: () => void;
  onLogout: () => void;
}) {
  const isFreePlan = planLabel.toLowerCase().includes('gratuito');
  const upgradeHover = useIconHover();
  const resetPwHover = useIconHover();
  const verifyEmailHover = useIconHover();
  const logoutHover = useIconHover();

  return (
    <>
      {isDemoUser ? (
        <ProfileBanner tone="info" title="Modo local activo">
          Estás explorando con el usuario de desarrollo. Los cambios de perfil se
          guardan localmente y las acciones de seguridad no están disponibles.
        </ProfileBanner>
      ) : null}

      <ProfileSection
        icon={<ShieldCheckIcon size={17} />}
        title="Cuenta"
        description="Información de acceso y estado de tu cuenta Vitalia."
        tone="purple"
      >
        <div className="profile-account-list">
          <div className="profile-account-row">
            <span className="profile-account-icon" aria-hidden>
              <MailIcon size={17} />
            </span>
            <div className="profile-account-info">
              <span className="profile-account-label">Correo electrónico</span>
              <span className="profile-account-value">{email || 'Sin correo asociado'}</span>
            </div>
            <span
              className={`profile-status ${
                emailVerified ? 'profile-status--ok' : 'profile-status--warn'
              }`}
            >
              {emailVerified ? (
                <CircleCheckIcon size={12} aria-hidden />
              ) : (
                <CircleAlertIcon size={12} aria-hidden />
              )}
              {emailVerified ? 'Verificado' : 'Pendiente'}
            </span>
          </div>

          <div className="profile-account-row">
            <span className="profile-account-icon" aria-hidden>
              <CalendarDaysIcon size={17} />
            </span>
            <div className="profile-account-info">
              <span className="profile-account-label">Miembro desde</span>
              <span className="profile-account-value">{memberSince}</span>
            </div>
          </div>

          <div className="profile-plan-card">
            <span className="profile-plan-icon" aria-hidden>
              <StarIcon size={20} />
            </span>
            <div className="profile-plan-copy">
              <span className="profile-account-label">Tu plan actual</span>
              <strong>{planLabel}</strong>
              <p>
                {isFreePlan
                  ? 'Accede a tu plan de bienestar personalizado y a todos tus recursos.'
                  : 'Disfruta de todas las ventajas de tu plan Vitalia.'}
              </p>
            </div>
            {isFreePlan ? (
              <Button variant="soft" href="/#premium" {...upgradeHover.triggerProps}>
                <SparklesIcon ref={upgradeHover.ref} size={15} aria-hidden />
                Mejorar plan
              </Button>
            ) : null}
          </div>
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<KeyRoundIcon size={17} />}
        title="Seguridad"
        description="Protege tu cuenta y mantén tu acceso al día."
        tone="teal"
      >
        <div className="profile-setting-row">
          <div className="profile-setting-copy">
            <strong>Contraseña</strong>
            <p>
              Te enviaremos un enlace seguro a tu correo para restablecer tu
              contraseña.
            </p>
            {resetState === 'sent' ? (
              <span className="profile-inline-status profile-inline-status--ok">
                <CircleCheckIcon size={13} aria-hidden />
                Enlace enviado. Revisa tu bandeja de entrada y la carpeta de spam.
              </span>
            ) : resetState === 'error' ? (
              <span className="profile-inline-status profile-inline-status--error">
                <CircleAlertIcon size={13} aria-hidden />
                No pudimos enviar el correo. Inténtalo de nuevo.
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={onResetPassword}
            disabled={isDemoUser}
            loading={resetState === 'sending'}
            loadingText="Enviando…"
            {...resetPwHover.triggerProps}
          >
            <SendIcon ref={resetPwHover.ref} size={15} aria-hidden />
            Restablecer contraseña
          </Button>
        </div>

        {!emailVerified ? (
          <div className="profile-setting-row">
            <div className="profile-setting-copy">
              <strong>Verificación del correo</strong>
              <p>
                Verifica tu correo para asegurar que podemos contactarte y
                recuperar tu cuenta.
              </p>
              {verificationState === 'sent' ? (
                <span className="profile-inline-status profile-inline-status--ok">
                  <CircleCheckIcon size={13} aria-hidden />
                  Correo de verificación enviado.
                </span>
              ) : verificationState === 'error' ? (
                <span className="profile-inline-status profile-inline-status--error">
                  <CircleAlertIcon size={13} aria-hidden />
                  No pudimos enviar la verificación. Inténtalo de nuevo.
                </span>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={onSendVerification}
              disabled={isDemoUser}
              loading={verificationState === 'sending'}
              loadingText="Enviando…"
              {...verifyEmailHover.triggerProps}
            >
              <MailIcon ref={verifyEmailHover.ref} size={15} aria-hidden />
              Verificar correo
            </Button>
          </div>
        ) : null}
      </ProfileSection>

      <ProfileSection
        icon={<LogOutIcon size={17} />}
        title="Sesión"
        description="Cierra sesión de forma segura en este dispositivo."
        tone="orange"
      >
        <div className="profile-setting-row">
          <div className="profile-setting-copy">
            <strong>Cerrar sesión</strong>
            <p>
              Podrás volver a entrar cuando quieras con tu correo y contraseña.
            </p>
          </div>
          <Button
            type="button"
            variant="danger"
            onClick={onLogout}
            loading={loggingOut}
            loadingText="Cerrando sesión…"
            {...logoutHover.triggerProps}
          >
            <LogOutIcon ref={logoutHover.ref} size={15} aria-hidden />
            Cerrar sesión
          </Button>
        </div>
      </ProfileSection>
    </>
  );
}

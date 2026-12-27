'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useIconHover } from '@animateicons/react';
import { CalendarDaysIcon } from '@animateicons/react/lucide/calendar-days-icon';
import { CircleAlertIcon } from '@animateicons/react/lucide/circle-alert-icon';
import { CircleCheckIcon } from '@animateicons/react/lucide/circle-check-icon';
import { KeyRoundIcon } from '@animateicons/react/lucide/key-round-icon';
import { LogOutIcon } from '@animateicons/react/lucide/log-out-icon';
import { MailIcon } from '@animateicons/react/lucide/mail-icon';
import { SendIcon } from '@animateicons/react/lucide/send-icon';
import { ShieldCheckIcon } from '@animateicons/react/lucide/shield-check-icon';
import { SparklesIcon } from '@animateicons/react/lucide/sparkles-icon';
import { StarIcon } from '@animateicons/react/lucide/star-icon';
import { Trash2Icon } from '@animateicons/react/lucide/trash-2-icon';
import {
  ProfileBanner,
  ProfileSection,
} from './controls';

export type AsyncActionState = 'idle' | 'sending' | 'sent' | 'error';

export default function AccountTab({
  email,
  emailVerified,
  hasPasswordProvider,
  hasGoogleProvider,
  planLabel,
  memberSince,
  isDemoUser,
  resetState,
  verificationState,
  googleLinkState,
  googleLinkError,
  loggingOut,
  deletingAccount = false,
  deleteAccountError = null,
  onResetPassword,
  onSendVerification,
  onLinkGoogle,
  onLogout,
  onDeleteAccount,
}: {
  email: string;
  emailVerified: boolean;
  hasPasswordProvider: boolean;
  hasGoogleProvider: boolean;
  planLabel: string;
  memberSince: string;
  isDemoUser: boolean;
  resetState: AsyncActionState;
  verificationState: AsyncActionState;
  googleLinkState: AsyncActionState;
  googleLinkError: string | null;
  loggingOut: boolean;
  deletingAccount?: boolean;
  deleteAccountError?: string | null;
  onResetPassword: () => void;
  onSendVerification: () => void;
  onLinkGoogle: () => void;
  onLogout: () => void;
  onDeleteAccount?: () => void;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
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
        {hasPasswordProvider ? (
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
        ) : (
          <div className="profile-setting-row">
            <div className="profile-setting-copy">
              <strong>Contraseña</strong>
              <p>
                Tu cuenta utiliza inicio de sesión con Google. La seguridad y
                contraseña se gestionan directamente desde tu cuenta de Google.
              </p>
            </div>
          </div>
        )}

        <div className="profile-setting-row">
          <div className="profile-setting-copy">
            <strong>Cuenta de Google</strong>
            <p>
              {hasGoogleProvider
                ? 'Puedes iniciar sesión en Vitalia directamente con tu cuenta de Google.'
                : 'Conecta tu cuenta de Google para poder iniciar sesión con un clic.'}
            </p>
            {googleLinkState === 'sent' && hasGoogleProvider ? (
              <span className="profile-inline-status profile-inline-status--ok">
                <CircleCheckIcon size={13} aria-hidden />
                Cuenta de Google vinculada correctamente.
              </span>
            ) : googleLinkState === 'error' && googleLinkError ? (
              <span className="profile-inline-status profile-inline-status--error">
                <CircleAlertIcon size={13} aria-hidden />
                {googleLinkError}
              </span>
            ) : null}
          </div>
          {hasGoogleProvider ? (
            <span className="profile-status profile-status--ok">
              <CircleCheckIcon size={12} aria-hidden />
              Conectado
            </span>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={onLinkGoogle}
              disabled={isDemoUser}
              loading={googleLinkState === 'sending'}
              loadingText="Conectando…"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.02 21.18 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.02 14.03c-.25-.74-.39-1.53-.39-2.34 0-.81.14-1.6.39-2.34V6.21H1.01C.37 7.49 0 8.95 0 10.5c0 1.55.37 3.01 1.01 4.29l4.01-2.76Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.02 2.82 1.01 6.91l4.01 3.14c.98-2.95 3.73-5.3 6.98-5.3Z"
                />
              </svg>
              Conectar con Google
            </Button>
          )}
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

        <div className="profile-setting-row">
          <div className="profile-setting-copy">
            <strong>Borrar cuenta</strong>
            <p>
              {confirmingDelete
                ? '¿Estás seguro? Se eliminarán tu cuenta y todos tus datos de forma permanente.'
                : 'Elimina permanentemente tu cuenta y tus datos asociados. Esta acción no se puede deshacer.'}
            </p>
            {deleteAccountError ? (
              <span className="profile-inline-status profile-inline-status--error">
                <CircleAlertIcon size={13} aria-hidden />
                {deleteAccountError}
              </span>
            ) : null}
          </div>
          {confirmingDelete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              <Button
                type="button"
                variant="ghost"
                disabled={deletingAccount}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={isDemoUser}
                loading={deletingAccount}
                loadingText="Borrando…"
                onClick={onDeleteAccount}
              >
                <Trash2Icon size={15} aria-hidden />
                Confirmar
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="danger"
              disabled={isDemoUser}
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2Icon size={15} aria-hidden />
              Borrar cuenta
            </Button>
          )}
        </div>
      </ProfileSection>
    </>
  );
}

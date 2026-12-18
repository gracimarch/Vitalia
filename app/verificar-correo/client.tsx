'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { sendEmailVerification } from 'firebase/auth';
import { CircleAlertIcon } from '@animateicons/react/lucide/circle-alert-icon';
import { CircleCheckIcon } from '@animateicons/react/lucide/circle-check-icon';
import { LogOutIcon } from '@animateicons/react/lucide/log-out-icon';
import { MailIcon } from '@animateicons/react/lucide/mail-icon';
import { RefreshCwIcon } from '@animateicons/react/lucide/refresh-cw-icon';
import { sanitizeRedirectPath, useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import HeroBotanicalLandscape from '@/components/ui/HeroBotanicalLandscape';
import '../auth.css';

const RESEND_COOLDOWN_SECONDS = 60;

type StatusTone = 'info' | 'success' | 'error';

interface StatusFeedback {
  tone: StatusTone;
  message: string;
}

function mapVerificationError(code: string): string {
  const map: Record<string, string> = {
    'auth/too-many-requests':
      'Demasiados intentos seguidos. Espera unos minutos antes de solicitar otro correo.',
    'auth/network-request-failed':
      'Sin conexión. Revisa tu conexión a internet e inténtalo de nuevo.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  };
  return map[code] ?? 'No pudimos completar la solicitud. Inténtalo de nuevo en unos momentos.';
}

function getSafeRedirectTarget(): string {
  if (typeof window === 'undefined') return '/mi-espacio';
  const redirectParam = new URLSearchParams(window.location.search).get('redirect');
  return sanitizeRedirectPath(redirectParam, '/mi-espacio');
}

function getVerifiedDestination(hasProfile: boolean | null): string {
  const safeTarget = getSafeRedirectTarget();
  // Only users with a confirmed onboarding profile may continue to their
  // destination. A missing/failed profile check must go through onboarding.
  if (hasProfile !== true) {
    return safeTarget !== '/mi-espacio'
      ? `/completar-perfil?redirect=${encodeURIComponent(safeTarget)}`
      : '/completar-perfil';
  }
  return safeTarget;
}

export default function VerificarCorreoClient() {
  const router = useRouter();
  const { user, emailVerified, hasProfile, loading, logout, refreshUser } = useAuth();

  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState<StatusFeedback | null>(() => {
    if (typeof window === 'undefined') return null;
    const sent = new URLSearchParams(window.location.search).get('sent');
    if (sent === '0') {
      return {
        tone: 'error',
        message:
          'No pudimos enviar el correo automático. Pulsa "Reenviar correo" para intentarlo de nuevo.',
      };
    }
    return null;
  });

  const lastAutoCheckRef = useRef(0);
  const checkingRef = useRef(false);
  const initialCheckRef = useRef(false);

  // Redirect unauthenticated users to login and already-verified users to onboarding or destination
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/iniciar-sesion');
      return;
    }
    if (emailVerified && hasProfile !== null) {
      router.replace(getVerifiedDestination(hasProfile));
    }
  }, [loading, user, emailVerified, hasProfile, router]);

  // Cooldown timer for resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const checkVerification = useCallback(
    async (silent = false) => {
      if (!user || checkingRef.current) return;
      checkingRef.current = true;
      if (!silent) {
        setChecking(true);
        setFeedback(null);
      }

      try {
        const verified = await refreshUser();
        if (verified) {
          setFeedback({
            tone: 'success',
            message: 'Correo verificado correctamente. Redirigiendo…',
          });
          return;
        }
        if (!silent) {
          setFeedback({
            tone: 'info',
            message:
              'Tu correo aún aparece pendiente de verificación. Revisa tu bandeja de entrada o spam e inténtalo de nuevo.',
          });
        }
      } catch (err) {
        if (!silent) {
          const code = (err as { code?: string }).code ?? '';
          setFeedback({
            tone: 'error',
            message: mapVerificationError(code),
          });
        }
      } finally {
        checkingRef.current = false;
        if (!silent) {
          setChecking(false);
        }
      }
    },
    [user, refreshUser],
  );

  // Check once on mount: a verified email may already be stored in Firebase
  // while the cached token still says otherwise (e.g. after returning to the
  // tab or reloading this page).
  useEffect(() => {
    if (loading || !user || emailVerified || initialCheckRef.current) return;
    initialCheckRef.current = true;
    const timer = window.setTimeout(() => {
      void checkVerification(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [loading, user, emailVerified, checkVerification]);

  // Automatically check when the user returns to this tab after clicking the verification link
  useEffect(() => {
    if (loading || !user || emailVerified) return;

    const triggerAutoCheck = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastAutoCheckRef.current < 4000) return;
      lastAutoCheckRef.current = now;
      void checkVerification(true);
    };

    window.addEventListener('focus', triggerAutoCheck);
    document.addEventListener('visibilitychange', triggerAutoCheck);
    return () => {
      window.removeEventListener('focus', triggerAutoCheck);
      document.removeEventListener('visibilitychange', triggerAutoCheck);
    };
  }, [loading, user, emailVerified, checkVerification]);

  const handleResend = async () => {
    if (!user || resending || cooldown > 0) return;
    setResending(true);
    setFeedback(null);

    try {
      await sendEmailVerification(user);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setFeedback({
        tone: 'success',
        message: `Enviamos un nuevo enlace de verificación a ${user.email ?? 'tu correo'}.`,
      });
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/too-many-requests') {
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
      setFeedback({
        tone: 'error',
        message: mapVerificationError(code),
      });
    } finally {
      setResending(false);
    }
  };

  const handleSwitchAccount = async () => {
    setSigningOut(true);
    try {
      await logout();
      router.replace('/iniciar-sesion');
    } catch {
      setSigningOut(false);
      setFeedback({
        tone: 'error',
        message: 'No pudimos cerrar sesión. Inténtalo de nuevo.',
      });
    }
  };

  if (loading || !user || emailVerified) {
    return (
      <div className="loader-container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/favicons/vitalia-favicon.svg"
          alt=""
          aria-hidden
          className="loader-logo"
        />
      </div>
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-card auth-card--wide auth-card--compact">
        {/* Left panel */}
        <aside className="auth-left" aria-hidden="true">
          <HeroBotanicalLandscape
            variant="auth"
            className="auth-left-botanical"
          />
          <div className="auth-left-scrim" />
          <div className="auth-left-logo">
            <Link href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/images/ui/vitalia-logo.svg"
                alt="Vitalia — inicio"
              />
            </Link>
          </div>
        </aside>

        {/* Right panel */}
        <section
          className="auth-right"
          aria-label="Verificación de correo electrónico"
        >
          <div className="auth-right-form verify-panel">
            <div className="verify-badge" aria-hidden="true">
              <MailIcon size={20} />
            </div>

            <div className="reg-section-header verify-header">
              <h1 className="reg-title">Verifica tu correo electrónico</h1>
              <p className="reg-subtitle">
                Para proteger tu cuenta y acceder a Mi Espacio y tus planes
                personalizados, confirma tu dirección de correo antes de
                continuar.
              </p>
            </div>

            <div className="verify-email-card">
              <span className="verify-email-label">Correo pendiente de verificación</span>
              <strong className="verify-email-address">
                {user.email ?? 'Tu correo electrónico'}
              </strong>
            </div>

            <ol className="verify-steps">
              <li>Abre tu bandeja de entrada (revisa también la carpeta de spam o promociones).</li>
              <li>Haz clic en el enlace de verificación que te enviamos.</li>
              <li>Vuelve aquí o pulsa <strong>Ya verifiqué mi correo</strong> para entrar.</li>
            </ol>

            {feedback && (
              <div
                className={`verify-feedback verify-feedback--${feedback.tone}`}
                role={feedback.tone === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {feedback.tone === 'success' ? (
                  <CircleCheckIcon size={16} aria-hidden />
                ) : (
                  <CircleAlertIcon size={16} aria-hidden />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="verify-actions">
              <Button
                type="button"
                variant="primary"
                shape="rounded"
                fullWidth
                onClick={() => checkVerification(false)}
                loading={checking}
                loadingText="Comprobando..."
                disabled={resending || signingOut}
              >
                <RefreshCwIcon size={16} aria-hidden />
                Ya verifiqué mi correo
              </Button>

              <Button
                type="button"
                variant="secondary"
                shape="rounded"
                fullWidth
                onClick={handleResend}
                loading={resending}
                loadingText="Enviando correo..."
                disabled={cooldown > 0 || checking || signingOut}
              >
                <MailIcon size={16} aria-hidden />
                {cooldown > 0
                  ? `Reenviar correo (${cooldown}s)`
                  : 'Reenviar correo de verificación'}
              </Button>
            </div>

            <div className="verify-footer">
              <button
                type="button"
                className="auth-text-btn verify-signout-btn"
                onClick={handleSwitchAccount}
                disabled={signingOut || checking || resending}
              >
                <LogOutIcon size={14} aria-hidden />
                {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión o usar otro correo'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

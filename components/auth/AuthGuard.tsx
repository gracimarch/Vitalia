'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { sanitizeRedirectPath, useAuth } from '@/lib/auth-context';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Si true, redirige a /mi-espacio (o /verificar-correo si no está verificado) cuando el usuario YA está autenticado */
  redirectIfAuthenticated?: boolean;
  /** Evita redirigir mientras el flujo de registro termina de guardar el perfil y generar el plan */
  disableRedirect?: boolean;
}

function AuthLoader() {
  return (
    <div className="loader-container">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/favicons/vitalia-favicon.svg" alt="" aria-hidden className="loader-logo" />
    </div>
  );
}

function getQueryRedirect(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('redirect');
}

function buildRedirectQuery(pathname: string | null): string {
  if (!pathname) return '';
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const fullPath = `${pathname}${search}`;
  const safe = sanitizeRedirectPath(fullPath, '');
  return safe ? `?redirect=${encodeURIComponent(safe)}` : '';
}

export default function AuthGuard({
  children,
  redirectIfAuthenticated = false,
  disableRedirect = false,
}: AuthGuardProps) {
  const { user, emailVerified, hasProfile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const awaitingProfileCheck =
    !loading && Boolean(user) && emailVerified && hasProfile === null && !disableRedirect;

  const shouldRedirectToLogin = !loading && !user && !redirectIfAuthenticated;
  const shouldRedirectToVerify =
    !loading &&
    Boolean(user) &&
    !emailVerified &&
    !disableRedirect;
  const shouldRedirectToOnboarding =
    !loading &&
    Boolean(user) &&
    emailVerified &&
    hasProfile === false &&
    !disableRedirect;
  const shouldRedirectToSpace =
    !loading &&
    Boolean(user) &&
    emailVerified &&
    hasProfile === true &&
    redirectIfAuthenticated &&
    !disableRedirect;

  useEffect(() => {
    if (shouldRedirectToLogin) {
      router.replace(`/iniciar-sesion${buildRedirectQuery(pathname)}`);
    } else if (shouldRedirectToVerify) {
      if (redirectIfAuthenticated) {
        const existingRedirect = sanitizeRedirectPath(getQueryRedirect(), '');
        const query = existingRedirect
          ? `?redirect=${encodeURIComponent(existingRedirect)}`
          : '';
        router.replace(`/verificar-correo${query}`);
      } else {
        router.replace(`/verificar-correo${buildRedirectQuery(pathname)}`);
      }
    } else if (shouldRedirectToOnboarding) {
      if (redirectIfAuthenticated) {
        const existingRedirect = sanitizeRedirectPath(getQueryRedirect(), '');
        const query = existingRedirect
          ? `?redirect=${encodeURIComponent(existingRedirect)}`
          : '';
        router.replace(`/completar-perfil${query}`);
      } else {
        router.replace(`/completar-perfil${buildRedirectQuery(pathname)}`);
      }
    } else if (shouldRedirectToSpace) {
      const target = sanitizeRedirectPath(getQueryRedirect(), '/mi-espacio');
      router.replace(target);
    }
  }, [
    shouldRedirectToLogin,
    shouldRedirectToVerify,
    shouldRedirectToOnboarding,
    shouldRedirectToSpace,
    redirectIfAuthenticated,
    pathname,
    router,
  ]);

  if (
    loading ||
    awaitingProfileCheck ||
    shouldRedirectToLogin ||
    shouldRedirectToVerify ||
    shouldRedirectToOnboarding ||
    shouldRedirectToSpace
  ) {
    return <AuthLoader />;
  }

  return <>{children}</>;
}

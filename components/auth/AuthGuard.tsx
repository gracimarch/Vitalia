'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Si true, redirige a /mi-espacio cuando el usuario YA está autenticado (para login/register) */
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

export default function AuthGuard({
  children,
  redirectIfAuthenticated = false,
  disableRedirect = false,
}: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const shouldRedirectToLogin = !loading && !user && !redirectIfAuthenticated;
  const shouldRedirectToSpace = !loading && Boolean(user) && redirectIfAuthenticated && !disableRedirect;

  useEffect(() => {
    if (shouldRedirectToLogin) {
      router.replace('/iniciar-sesion');
    } else if (shouldRedirectToSpace) {
      router.replace('/mi-espacio');
    }
  }, [shouldRedirectToLogin, shouldRedirectToSpace, router]);

  if (loading || shouldRedirectToLogin || shouldRedirectToSpace) {
    return <AuthLoader />;
  }

  return <>{children}</>;
}

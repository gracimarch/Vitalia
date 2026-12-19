'use client';

import { GoogleAuthProvider, signInWithPopup, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase-auth';
import { resolveUserProfileExists } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';

export interface GoogleAuthResult {
  user: User;
  hasProfile: boolean;
}

/**
 * Authenticates with Google via popup and checks whether the user already has
 * a completed profile document in Firestore (`users/{uid}`).
 */
export async function authenticateWithGoogle(): Promise<GoogleAuthResult> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credential = await signInWithPopup(auth, provider);
  // Reuse the token-aware lookup: it retries with a fresh ID token when the
  // first read is rejected, and treats transient read failures as "keep the
  // existing account" instead of forcing onboarding.
  const hasProfile = await resolveUserProfileExists(credential.user);

  return {
    user: credential.user,
    hasProfile,
  };
}

export function mapGoogleAuthError(code: string): string | null {
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  const map: Record<string, string> = {
    'auth/popup-blocked':
      'Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
    'auth/account-exists-with-different-credential':
      'Ya existe una cuenta con este correo usando otro método de acceso. Inicia sesión con tu correo y contraseña.',
    'auth/operation-not-allowed':
      'El acceso con Google aún no está habilitado en Firebase Authentication.',
    'auth/network-request-failed':
      'Sin conexión. Revisa tu conexión a internet e inténtalo de nuevo.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  };
  return map[code] ?? 'No pudimos conectar con Google. Inténtalo de nuevo.';
}

interface GoogleAuthButtonProps {
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function GoogleAuthButton({
  label = 'Continuar con Google',
  loading = false,
  disabled = false,
  onClick,
}: GoogleAuthButtonProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      shape="rounded"
      fullWidth
      loading={loading}
      loadingText="Conectando con Google..."
      disabled={disabled}
      onClick={onClick}
      className="auth-google-btn"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="auth-google-icon"
      >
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
      <span>{label}</span>
    </Button>
  );
}

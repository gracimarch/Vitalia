'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  DEV_USER,
  ensureDevProfile,
  isLocalDevMode,
  saveDevProfile,
} from './local-dev';
import type { UserProfile } from './user-profile';

export { DEV_USER, isLocalDevMode, isLocalDev } from './local-dev';

const TRUSTED_OAUTH_PROVIDERS = new Set([
  'google.com',
  'apple.com',
  'microsoft.com',
  'github.com',
]);

/**
 * Returns true when the user has a verified email or signed in through a
 * trusted OAuth provider whose emails are already verified.
 */
export function isUserEmailVerified(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.emailVerified) return true;
  const providers = user.providerData ?? [];
  return providers.some(
    (provider) =>
      Boolean(provider?.providerId) &&
      TRUSTED_OAUTH_PROVIDERS.has(provider.providerId),
  );
}

const AUTH_FLOW_ROUTES = new Set([
  '/iniciar-sesion',
  '/crear-cuenta',
  '/verificar-correo',
  '/completar-perfil',
]);

/**
 * Validates an internal redirect target to prevent open redirects and loops.
 */
export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback = '/mi-espacio',
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  const basePath = trimmed.split('?')[0]?.split('#')[0] ?? '';
  if (AUTH_FLOW_ROUTES.has(basePath)) {
    return fallback;
  }
  return trimmed;
}

interface AuthContextValue {
  user: User | null;
  emailVerified: boolean;
  hasProfile: boolean | null;
  loading: boolean;
  logout: () => Promise<void>;
  loginAsDev: (profile?: UserProfile, options?: { hasProfile?: boolean }) => void;
  refreshUser: () => Promise<boolean>;
  markProfileCompleted: () => void;
  isDev: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  emailVerified: false,
  hasProfile: null,
  loading: true,
  logout: async () => {},
  loginAsDev: () => {},
  refreshUser: async () => false,
  markProfileCompleted: () => {},
  isDev: false,
});

type ProfileLookup = 'exists' | 'missing' | 'unknown';

/**
 * Reads the onboarding profile document without collapsing errors into a
 * boolean. `permission-denied` right after verifying an email means the cached
 * ID token still carries `email_verified: false`; it must not be interpreted as
 * "the user already has a profile" or new users skip onboarding.
 */
async function lookupUserProfile(uid: string): Promise<ProfileLookup> {
  try {
    const [{ doc, getDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('@/lib/firebase'),
    ]);
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? 'exists' : 'missing';
  } catch (error) {
    const code = (error as { code?: string }).code ?? '';
    console.warn('[AuthContext] Could not check profile existence:', error);
    // Authentication/authorization failures are usually a stale token. Report
    // the document as missing so the caller can refresh the token and retry.
    if (code === 'permission-denied' || code === 'unauthenticated') {
      return 'missing';
    }
    // Network/server failures should not force a returning user back through
    // onboarding and overwrite an existing profile.
    return 'unknown';
  }
}

/**
 * Backwards-compatible boolean helper. Unknown lookups default to `true` so a
 * transient Firestore failure never sends an existing user to onboarding.
 */
export async function checkUserProfileExists(uid: string): Promise<boolean> {
  const result = await lookupUserProfile(uid);
  return result !== 'missing';
}

/**
 * Resolves whether the user has completed onboarding, refreshing the ID token
 * once when the first read is rejected/missing. This is what makes the email
 * verification -> onboarding redirect reliable: the refreshed token includes
 * `email_verified: true`, which Firestore rules require before reading
 * `users/{uid}`.
 */
export async function resolveUserProfileExists(user: User): Promise<boolean> {
  const first = await lookupUserProfile(user.uid);
  if (first !== 'missing') return first === 'exists';

  try {
    await user.getIdToken(true);
  } catch (error) {
    console.warn('[AuthContext] Could not refresh ID token:', error);
    // Offline or transient Auth failure: preserve access for returning users.
    return true;
  }

  const retried = await lookupUserProfile(user.uid);
  return retried !== 'missing';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDev = isLocalDevMode();
  const [user, setUser] = useState<User | null>(() => {
    if (!isDev) return null;
    // Seed the fixed dev profile once, and honour the "logged out" flag.
    ensureDevProfile();
    if (
      typeof window !== 'undefined' &&
      sessionStorage.getItem('vitalia_dev_logged_out') === 'true'
    ) {
      return null;
    }
    return DEV_USER;
  });
  const [emailVerified, setEmailVerified] = useState<boolean>(() => {
    if (!isDev) return false;
    if (
      typeof window !== 'undefined' &&
      sessionStorage.getItem('vitalia_dev_logged_out') === 'true'
    ) {
      return false;
    }
    return true;
  });
  const [hasProfile, setHasProfile] = useState<boolean | null>(() => {
    if (!isDev) return null;
    if (
      typeof window !== 'undefined' &&
      sessionStorage.getItem('vitalia_dev_logged_out') === 'true'
    ) {
      return null;
    }
    return true;
  });
  const [loading, setLoading] = useState(!isDev);
  const [authRevision, setAuthRevision] = useState(0);

  useEffect(() => {
    // Local dev bypass is completely isolated from Firebase Authentication:
    // no listener, no sign-in/sign-out calls, no real user data.
    if (isDev) return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let currentUid: string | null = null;

    Promise.all([import('firebase/auth'), import('@/lib/firebase-auth')])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          currentUid = firebaseUser?.uid ?? null;

          if (firebaseUser) {
            const verified = isUserEmailVerified(firebaseUser);
            setUser(firebaseUser);
            setEmailVerified(verified);
            if (verified) {
              setHasProfile(null);
              const exists = await resolveUserProfileExists(firebaseUser);
              // Ignore a late result if the signed-in user changed meanwhile.
              if (cancelled || currentUid !== firebaseUser.uid) return;
              setHasProfile(exists);
            } else {
              setHasProfile(null);
            }
          } else {
            setUser(null);
            setEmailVerified(false);
            setHasProfile(null);
          }
          if (!cancelled) {
            setAuthRevision((rev) => rev + 1);
            setLoading(false);
          }
        });
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [isDev]);

  const logout = useCallback(async () => {
    if (isDev) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('vitalia_dev_logged_out', 'true');
      }
      setUser(null);
      setEmailVerified(false);
      setHasProfile(null);
      return;
    }

    setUser(null);
    setEmailVerified(false);
    setHasProfile(null);
    setAuthRevision((rev) => rev + 1);
    try {
      const [{ signOut }, { auth }] = await Promise.all([
        import('firebase/auth'),
        import('@/lib/firebase-auth'),
      ]);
      await signOut(auth);
    } catch {
      // ignore
    }
  }, [isDev]);

  const loginAsDev = useCallback(
    (profile?: UserProfile, options?: { hasProfile?: boolean }) => {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('vitalia_dev_logged_out');
      }
      if (profile) {
        saveDevProfile(profile);
      } else {
        ensureDevProfile();
      }
      setUser(DEV_USER);
      setEmailVerified(true);
      setHasProfile(options?.hasProfile ?? true);
      setAuthRevision((rev) => rev + 1);
    },
    [],
  );

  const markProfileCompleted = useCallback(() => {
    setHasProfile(true);
    setAuthRevision((rev) => rev + 1);
  }, []);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    if (isDev && user?.uid === DEV_USER.uid) {
      setEmailVerified(true);
      setHasProfile(true);
      return true;
    }

    try {
      const { auth } = await import('@/lib/firebase-auth');
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setUser(null);
        setEmailVerified(false);
        setHasProfile(null);
        setAuthRevision((rev) => rev + 1);
        return false;
      }

      await currentUser.reload();
      const verified = isUserEmailVerified(currentUser);
      setUser(currentUser);
      setEmailVerified(verified);
      if (verified) {
        // Signal that the profile lookup is in flight so route guards wait
        // instead of briefly treating the account as onboarding-incomplete.
        setHasProfile(null);
        const exists = await resolveUserProfileExists(currentUser);
        // Ignore the result if the session changed while the lookup ran.
        if (auth.currentUser?.uid !== currentUser.uid) return verified;
        setHasProfile(exists);
      } else {
        setHasProfile(null);
      }
      setAuthRevision((rev) => rev + 1);
      return verified;
    } catch (error) {
      console.error('[AuthContext] Error reloading Firebase user:', error);
      throw error;
    }
  }, [isDev, user?.uid]);

  const value = useMemo(
    () => ({
      user,
      emailVerified,
      hasProfile,
      loading,
      logout,
      loginAsDev,
      refreshUser,
      markProfileCompleted,
      isDev,
      _rev: authRevision,
    }),
    [
      user,
      emailVerified,
      hasProfile,
      loading,
      logout,
      loginAsDev,
      refreshUser,
      markProfileCompleted,
      isDev,
      authRevision,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

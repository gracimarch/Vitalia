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

/**
 * Returns true if running in local development mode and dev bypass is enabled.
 */
export const isLocalDev = (): boolean => {
  if (process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === 'false') return false;
  return process.env.NODE_ENV === 'development';
};

/**
 * Mock user object used in local dev mode to allow exploring protected pages
 * like "Mi Espacio" without needing real Firebase credentials.
 */
export const DEV_USER = {
  uid: 'dev-user-local',
  email: 'dev@vitalia.local',
  displayName: 'Dev Vitalia',
  photoURL: null,
  emailVerified: true,
  isAnonymous: false,
  phoneNumber: null,
  providerId: 'firebase',
  tenantId: null,
  metadata: {
    creationTime: '2024-01-01T00:00:00.000Z',
    lastSignInTime: new Date().toISOString(),
  },
  providerData: [],
  refreshToken: '',
  delete: async () => {},
  getIdToken: async () => 'mock-dev-token',
  getIdTokenResult: async () => ({
    token: 'mock-dev-token',
    signInProvider: 'custom',
    claims: {},
    authTime: '2024-01-01T00:00:00.000Z',
    issuedAtTime: '2024-01-01T00:00:00.000Z',
    expirationTime: '2099-01-01T00:00:00.000Z',
  } as any),
  reload: async () => {},
  toJSON: () => ({ uid: 'dev-user-local', email: 'dev@vitalia.local' }),
} as unknown as User;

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
  loginAsDev: () => void;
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

async function checkUserProfileExists(uid: string): Promise<boolean> {
  try {
    const [{ doc, getDoc }, { db }] = await Promise.all([
      import('firebase/firestore'),
      import('@/lib/firebase'),
    ]);
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists();
  } catch (error) {
    console.warn('[AuthContext] Could not check profile existence:', error);
    return true;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDev = isLocalDev();
  const [user, setUser] = useState<User | null>(isDev ? DEV_USER : null);
  const [emailVerified, setEmailVerified] = useState<boolean>(
    isDev ? true : false,
  );
  const [hasProfile, setHasProfile] = useState<boolean | null>(
    isDev ? true : null,
  );
  const [loading, setLoading] = useState(!isDev);
  const [authRevision, setAuthRevision] = useState(0);

  useEffect(() => {
    if (isDev && typeof window !== 'undefined') {
      if (sessionStorage.getItem('vitalia_dev_logged_out') === 'true') {
        setUser(null);
        setEmailVerified(false);
        setHasProfile(null);
      }
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    Promise.all([import('firebase/auth'), import('@/lib/firebase-auth')])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          if (firebaseUser) {
            const verified = isUserEmailVerified(firebaseUser);
            setUser(firebaseUser);
            setEmailVerified(verified);
            if (verified) {
              const exists = await checkUserProfileExists(firebaseUser.uid);
              if (!cancelled) setHasProfile(exists);
            } else {
              setHasProfile(null);
            }
          } else if (isDev) {
            const loggedOut =
              typeof window !== 'undefined' &&
              sessionStorage.getItem('vitalia_dev_logged_out') === 'true';
            const nextUser = loggedOut ? null : DEV_USER;
            setUser(nextUser);
            setEmailVerified(isUserEmailVerified(nextUser));
            setHasProfile(nextUser ? true : null);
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
    if (isDev && typeof window !== 'undefined') {
      sessionStorage.setItem('vitalia_dev_logged_out', 'true');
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

  const loginAsDev = useCallback(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('vitalia_dev_logged_out');
    }
    setUser(DEV_USER);
    setEmailVerified(true);
    setHasProfile(true);
    setAuthRevision((rev) => rev + 1);
  }, []);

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
        const exists = await checkUserProfileExists(currentUser.uid);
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

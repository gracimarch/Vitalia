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

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  loginAsDev: () => void;
  isDev: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  logout: async () => {},
  loginAsDev: () => {},
  isDev: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const isDev = isLocalDev();
  const [user, setUser] = useState<User | null>(isDev ? DEV_USER : null);
  const [loading, setLoading] = useState(!isDev);

  useEffect(() => {
    if (isDev && typeof window !== 'undefined') {
      if (sessionStorage.getItem('vitalia_dev_logged_out') === 'true') {
        setUser(null);
      }
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    Promise.all([import('firebase/auth'), import('@/lib/firebase-auth')])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            setUser(firebaseUser);
          } else if (isDev) {
            const loggedOut =
              typeof window !== 'undefined' &&
              sessionStorage.getItem('vitalia_dev_logged_out') === 'true';
            setUser(loggedOut ? null : DEV_USER);
          } else {
            setUser(null);
          }
          setLoading(false);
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
  }, []);

  const value = useMemo(
    () => ({ user, loading, logout, loginAsDev, isDev }),
    [user, loading, logout, loginAsDev, isDev]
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

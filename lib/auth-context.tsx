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

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  loginAsDev: (profile?: UserProfile) => void;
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
  const [loading, setLoading] = useState(!isDev);

  useEffect(() => {
    // Local dev bypass is completely isolated from Firebase Authentication:
    // no listener, no sign-in/sign-out calls, no real user data.
    if (isDev) return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    Promise.all([import('firebase/auth'), import('@/lib/firebase-auth')])
      .then(([{ onAuthStateChanged }, { auth }]) => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            setUser(firebaseUser);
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
    if (isDev) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('vitalia_dev_logged_out', 'true');
      }
      setUser(null);
      return;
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

  const loginAsDev = useCallback((profile?: UserProfile) => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('vitalia_dev_logged_out');
    }
    if (profile) {
      saveDevProfile(profile);
    } else {
      ensureDevProfile();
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

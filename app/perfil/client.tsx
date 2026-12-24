'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  GoogleAuthProvider,
  deleteUser,
  linkWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { useIconHover } from '@animateicons/react';
import { CircleAlertIcon } from '@animateicons/react/lucide/circle-alert-icon';
import { HeartPulseIcon } from '@animateicons/react/lucide/heart-pulse-icon';
import { RefreshCwIcon } from '@animateicons/react/lucide/refresh-cw-icon';
import { ShieldCheckIcon } from '@animateicons/react/lucide/shield-check-icon';
import { SlidersHorizontalIcon } from '@animateicons/react/lucide/sliders-horizontal-icon';
import { SparklesIcon } from '@animateicons/react/lucide/sparkles-icon';
import { UserRoundIcon } from '@animateicons/react/lucide/user-round-icon';
import { auth } from '@/lib/firebase-auth';
import { db } from '@/lib/firebase';
import { DEV_USER, isLocalDev, useAuth } from '@/lib/auth-context';
import {
  createDevProfile,
  writeDevProfile,
  readDevProfile,
} from '@/lib/local-dev';

import AuthGuard from '@/components/auth/AuthGuard';
import { ToggleSelection } from '@/components/ui/ToggleSelection';
import {
  DEFAULT_PREFERENCES,
  NO_MOBILITY_LIMIT,
  NO_RESTRICTION,
  NO_SLEEP_CHALLENGE,
  OTHER_RESTRICTION,
  diffProfile,
  draftToProfile,
  formatLongDate,
  getFullName,
  getPlanLabel,
  getProfileCompletion,
  normalizeProfile,
  profileToDraft,
  validatePersonal,
  validatePreferences,
  validateWellness,
  type ProfileDraft,
  type ProfilePreferences,
  type UserProfile,
} from '@/lib/user-profile';
import {
  saveUserProfile,
  subscribeToUserProfile,
} from '@/lib/user-profile-service';
import { generateAndPersistPlan } from '@/lib/plan-service';
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
  syncReminderSchedules,
} from '@/lib/notifications';
import { Button } from '@/components/ui/Button';
import ProfileHero from './components/ProfileHero';
import PersonalTab, { type PersonalField } from './components/PersonalTab';
import WellnessTab, {
  type WellnessArrayField,
  type WellnessField,
} from './components/WellnessTab';
import PreferencesTab from './components/PreferencesTab';
import AccountTab, { type AsyncActionState } from './components/AccountTab';
import {
  ProfileBanner,
  ProfileToast,
  SaveBar,
} from './components/controls';
import './profile.css';

const TABS = [
  {
    id: 'personal',
    label: 'Perfil',
    Icon: UserRoundIcon,
    panelIcon: <UserRoundIcon size={22} aria-hidden />,
    tone: 'purple',
    panelTitle: 'Datos personales',
    panelDescription:
      'Actualiza tu información básica y revisa los datos asociados a tu cuenta.',
  },
  {
    id: 'wellness',
    label: 'Bienestar',
    Icon: HeartPulseIcon,
    panelIcon: <HeartPulseIcon size={22} aria-hidden />,
    tone: 'teal',
    panelTitle: 'Preferencias de bienestar',
    panelDescription:
      'Cuéntanos cómo te mueves, cómo te alimentas y qué necesitas para sentirte mejor.',
  },
  {
    id: 'preferences',
    label: 'Preferencias',
    Icon: SlidersHorizontalIcon,
    panelIcon: <SlidersHorizontalIcon size={22} aria-hidden />,
    tone: 'orange',
    panelTitle: 'Recordatorios y comunicaciones',
    panelDescription:
      'Elige cómo quieres que te acompañemos y qué tipo de mensajes prefieres recibir.',
  },
  {
    id: 'account',
    label: 'Cuenta',
    Icon: ShieldCheckIcon,
    panelIcon: <ShieldCheckIcon size={22} aria-hidden />,
    tone: 'gold',
    panelTitle: 'Cuenta y seguridad',
    panelDescription:
      'Gestiona tu acceso, tu plan y la seguridad de tu cuenta Vitalia.',
  },
] as const;

type TabId = (typeof TABS)[number]['id'];
type ToastState = { type: 'success' | 'error' | 'info'; message: string };

function buildDemoProfile(user: {
  email?: string | null;
  displayName?: string | null;
}): UserProfile {
  return createDevProfile({
    email: user.email ?? 'dev@vitalia.local',
    createdAt: new Date('2024-01-01').toISOString(),
  });
}

function buildEmptyProfile(user: {
  email?: string | null;
  displayName?: string | null;
}): UserProfile {
  const nameParts = (user.displayName ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    email: user.email ?? '',
    firstName: nameParts[0] ?? '',
    lastName: nameParts.slice(1).join(' '),
    plan: 'free',
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

function ProfileSkeleton() {
  return (
    <main className="profile-page">
      <div className="profile-container" aria-busy="true" aria-live="polite">
        <span className="profile-sr-only">Cargando tu perfil…</span>
        <div className="profile-skeleton profile-skeleton--hero" />
        <div className="profile-skeleton profile-skeleton--tabs" />
        <div className="profile-skeleton-panel">
          <div className="profile-skeleton profile-skeleton--title" />
          <div className="profile-skeleton profile-skeleton--text" />
          <div className="profile-skeleton-grid">
            <div className="profile-skeleton profile-skeleton--field" />
            <div className="profile-skeleton profile-skeleton--field" />
            <div className="profile-skeleton profile-skeleton--field" />
            <div className="profile-skeleton profile-skeleton--field" />
          </div>
          <div className="profile-skeleton profile-skeleton--block" />
        </div>
      </div>
    </main>
  );
}


function ProfileContent() {
  const retryHover = useIconHover();
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const isDemoUser = Boolean(user && isLocalDev() && user.uid === DEV_USER.uid);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [baseline, setBaseline] = useState<ProfileDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isNewProfile, setIsNewProfile] = useState(false);
  const [devFallback, setDevFallback] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const [activeTab, setActiveTab] = useState<TabId>('personal');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [resetState, setResetState] = useState<AsyncActionState>('idle');
  const [verificationState, setVerificationState] =
    useState<AsyncActionState>('idle');
  const [googleLinkState, setGoogleLinkState] =
    useState<AsyncActionState>('idle');
  const [googleLinkError, setGoogleLinkError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);

  const providerIds = useMemo(
    () => (user?.providerData ?? []).map((p) => p?.providerId).filter(Boolean),
    [user?.providerData],
  );
  const hasPasswordProvider = isDemoUser || providerIds.includes('password');
  const hasGoogleProvider = providerIds.includes('google.com');

  const dirtyRef = useRef(false);

  const showToast = useCallback(
    (type: ToastState['type'], message: string) => {
      setToast({ type, message });
    },
    [],
  );

  /**
   * Commits a profile snapshot to state and re-aligns the editable draft.
   * Only replaces the draft when the user has no unsaved changes, so a
   * real-time update never discards in-progress editing.
   */
  const applyProfile = useCallback((nextProfile: UserProfile) => {
    const normalized = normalizeProfile(nextProfile);
    const nextDraft = profileToDraft(normalized);
    setProfile(normalized);
    setBaseline(nextDraft);
    if (!dirtyRef.current) {
      setDraft(nextDraft);
    }
  }, []);

  /* ── Real-time Firestore sync ─────────────────────────────── */
  useEffect(() => {
    if (!user) return;

    let active = true;
    let settled = false;

    const applyDevFallback = () => {
      const local = readDevProfile();
      applyProfile(local ?? buildDemoProfile(user));
      setIsNewProfile(false);
      setDevFallback(true);
      setLoading(false);
    };

    // The local dev user is fully isolated from Firestore: never subscribe to
    // (or write into) a potentially real `users/dev` document.
    if (isDemoUser) {
      applyDevFallback();
      return () => {
        active = false;
        settled = true;
      };
    }

    const unsubscribe = subscribeToUserProfile(
      user.uid,
      (data) => {
        if (!active) return;
        settled = true;

        if (data) {
          applyProfile(data);
          setIsNewProfile(false);
          setDevFallback(false);
        } else if (isDemoUser) {
          applyDevFallback();
        } else {
          applyProfile(buildEmptyProfile(user));
          setIsNewProfile(true);
          setDevFallback(false);
        }

        setLoading(false);
      },
      (error) => {
        if (!active) return;
        settled = true;
        console.error('[Perfil] Error loading profile:', error);
        if (isDemoUser) {
          applyDevFallback();
        } else {
          setLoadError(
            'No pudimos cargar tu perfil. Revisa tu conexión e inténtalo de nuevo.',
          );
          setLoading(false);
        }
      },
    );

    // Firestore can stay silent for a long time when the network is unavailable.
    // Give it a moment, then surface a recovery path instead of an endless skeleton.
    const timeout = window.setTimeout(() => {
      if (!active || settled) return;
      settled = true;
      if (isDemoUser) {
        applyDevFallback();
      } else {
        setLoadError(
          'Estamos tardando en cargar tu perfil. Comprueba tu conexión y vuelve a intentarlo.',
        );
        setLoading(false);
      }
    }, 6000);

    return () => {
      active = false;
      settled = true;
      window.clearTimeout(timeout);
      unsubscribe();
    };
  }, [user, isDemoUser, retryKey, applyProfile]);

  const diff = useMemo(() => {
    if (!draft || !baseline) {
      return { personal: false, wellness: false, preferences: false, any: false };
    }
    return diffProfile(draft, baseline);
  }, [draft, baseline]);

  useEffect(() => {
    dirtyRef.current = diff.any;
  }, [diff.any]);


  /* ── Sync browser reminder schedules ─────────────────────── */
  const preferences = profile?.preferences;
  useEffect(() => {
    if (!preferences) return;
    syncReminderSchedules({
      dailyReminder: Boolean(preferences.dailyReminder),
      reminderTime: preferences.reminderTime || '09:00',
      weeklySummary: Boolean(preferences.weeklySummary),
    });
  }, [preferences]);

  /* ── Toast auto-dismiss ───────────────────────────────────── */
  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(
      () => setToast(null),
      toast.type === 'error' ? 6500 : 4200,
    );
    return () => window.clearTimeout(timeout);
  }, [toast]);

  /* ── Protect unsaved work on reload/close ─────────────────── */
  useEffect(() => {
    if (!diff.any) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [diff.any]);

  const mutateDraft = useCallback(
    (updater: (current: ProfileDraft) => ProfileDraft) => {
      setDraft((current) => {
        if (!current) return current;
        dirtyRef.current = true;
        return updater(current);
      });
    },
    [],
  );

  const clearError = useCallback((key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaveError(null);
  }, []);

  const handlePersonalChange = (field: PersonalField, value: string) => {
    const nextValue =
      field === 'age' ? value.replace(/[^\d]/g, '').slice(0, 3) : value;
    mutateDraft((current) => ({ ...current, [field]: nextValue }));
    clearError(field);
  };

  const handleWellnessChange = (field: WellnessField, value: string) => {
    mutateDraft((current) => ({ ...current, [field]: value }));
    clearError(field);
  };

  const toggleArrayValue = (
    field: WellnessArrayField,
    value: string,
    maxItems?: number,
  ) => {
    mutateDraft((current) => {
      const values = current[field];
      if (values.includes(value)) {
        return {
          ...current,
          [field]: values.filter((item) => item !== value),
        };
      }
      if (maxItems && values.length >= maxItems) {
        return current;
      }
      return {
        ...current,
        [field]: [...values, value],
      };
    });
    clearError(field);
  };

  const toggleExclusiveFieldValue = (
    field: 'mobilityNeeds' | 'sleepChallenges',
    value: string,
    exclusiveValue: string,
  ) => {
    mutateDraft((current) => {
      const values = current[field];
      let next: string[];
      if (value === exclusiveValue) {
        next = values.includes(exclusiveValue) ? [] : [exclusiveValue];
      } else {
        const withoutExclusive = values.filter((item) => item !== exclusiveValue);
        next = withoutExclusive.includes(value)
          ? withoutExclusive.filter((item) => item !== value)
          : [...withoutExclusive, value];
      }
      return { ...current, [field]: next };
    });
    clearError(field);
  };

  const handleToggleRestriction = (value: string) => {
    mutateDraft((current) => {
      let dietaryRestrictions: string[];

      if (value === NO_RESTRICTION) {
        dietaryRestrictions = current.dietaryRestrictions.includes(NO_RESTRICTION)
          ? []
          : [NO_RESTRICTION];
      } else {
        const withoutNone = current.dietaryRestrictions.filter(
          (item) => item !== NO_RESTRICTION,
        );
        dietaryRestrictions = withoutNone.includes(value)
          ? withoutNone.filter((item) => item !== value)
          : [...withoutNone, value];
      }

      return {
        ...current,
        dietaryRestrictions,
        otherRestriction: dietaryRestrictions.includes(OTHER_RESTRICTION)
          ? current.otherRestriction
          : '',
      };
    });
    clearError('dietaryRestrictions');
    clearError('otherRestriction');
  };

  const handleOtherRestrictionChange = (value: string) => {
    mutateDraft((current) => ({ ...current, otherRestriction: value }));
    clearError('otherRestriction');
  };

  const handlePreferenceChange = (
    key: keyof ProfilePreferences,
    value: boolean | string,
  ) => {
    const applyChange = () => {
      mutateDraft((current) => ({
        ...current,
        preferences: {
          ...current.preferences,
          [key]: value,
        } as ProfilePreferences,
      }));
      clearError(key === 'reminderTime' ? 'reminderTime' : 'preferences');
    };

    const isReminderToggle =
      (key === 'dailyReminder' || key === 'weeklySummary') && value === true;

    if (!isReminderToggle) {
      // If the user turns a reminder off, clear its schedule once saved later;
      // we also cancel proactively when the saved profile syncs.
      if ((key === 'dailyReminder' || key === 'weeklySummary') && value === false) {
        applyChange();
        return;
      }
      applyChange();
      return;
    }

    void (async () => {
      if (!isNotificationSupported()) {
        showToast(
          'error',
          'Tu navegador no admite notificaciones en este dispositivo. Prueba con un navegador compatible o instala la app.',
        );
        return;
      }

      const permission = getNotificationPermission();
      const resolved =
        permission === 'default' ? await requestNotificationPermission() : permission;

      if (resolved === 'granted') {
        applyChange();
        if (permission === 'default') {
          showToast('success', 'Notificaciones activadas. Guarda los cambios para aplicar el recordatorio.');
        }
        return;
      }

      if (resolved === 'denied') {
        showToast(
          'error',
          'Las notificaciones están bloqueadas. Permítelas en la configuración del navegador para activar este recordatorio.',
        );
        return;
      }

      showToast(
        'error',
        'No se pudo activar las notificaciones en este navegador.',
      );
    })();
  };

  const handleReset = () => {
    if (!baseline) return;
    dirtyRef.current = false;
    setDraft(baseline);
    setErrors({});
    setSaveError(null);
    showToast('info', 'Cambios descartados. Tu perfil sigue como estaba.');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !draft || !baseline || saving) return;

    const personalErrors = diff.personal ? validatePersonal(draft) : {};
    const wellnessErrors = diff.wellness ? validateWellness(draft) : {};
    const preferenceErrors = diff.preferences ? validatePreferences(draft) : {};
    const allErrors = {
      ...personalErrors,
      ...wellnessErrors,
      ...preferenceErrors,
    };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (Object.keys(personalErrors).length > 0) setActiveTab('personal');
      else if (Object.keys(wellnessErrors).length > 0) setActiveTab('wellness');
      else setActiveTab('preferences');
      setSaveError('Revisa los campos marcados antes de guardar.');
      showToast('error', 'Hay campos que necesitan tu atención.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setErrors({});

    const nextProfile = draftToProfile(draft);
    const savedAt = new Date().toISOString();
    const savedProfile: UserProfile = {
      ...(profile ?? {}),
      ...nextProfile,
      email: profile?.email || user.email || '',
      plan: profile?.plan || 'free',
      createdAt: profile?.createdAt ?? savedAt,
      updatedAt: savedAt,
    };
    const shouldUseLocalFallback = isDemoUser && devFallback;

    try {
      if (shouldUseLocalFallback) {
        writeDevProfile(savedProfile);
      } else {
        try {
          await saveUserProfile(user.uid, nextProfile, {
            isNew: isNewProfile,
            email: user.email,
          });
        } catch (error) {
          if (isDemoUser) {
            console.warn(
              '[Perfil] Firestore no disponible, guardando en local:',
              error,
            );
            writeDevProfile(savedProfile);
            setDevFallback(true);
          } else {
            throw error;
          }
        }
      }

      const nameChanged =
        draft.firstName !== baseline.firstName ||
        draft.lastName !== baseline.lastName;

      if (nameChanged && !isDemoUser) {
        try {
          await updateProfile(user, {
            displayName: [draft.firstName.trim(), draft.lastName.trim()]
              .filter(Boolean)
              .join(' '),
          });
        } catch (error) {
          console.warn(
            '[Perfil] No se pudo actualizar el nombre en Firebase Auth:',
            error,
          );
        }
      }

      const normalizedSaved = normalizeProfile(savedProfile);
      dirtyRef.current = false;
      applyProfile(normalizedSaved);
      setIsNewProfile(false);

      let planUpdated = false;
      // Any change to wellness or preference settings automatically refreshes
      // the personalized plan, so the user never has to regenerate it by hand.
      if (diff.wellness || diff.preferences) {
        try {
          await generateAndPersistPlan({
            uid: user.uid,
            profile: normalizedSaved,
            skipFirestoreWrite: shouldUseLocalFallback || isDemoUser,
          });
          planUpdated = true;
        } catch (planErr) {
          console.warn(
            '[Perfil] No se pudo regenerar el plan tras actualizar preferencias:',
            planErr,
          );
        }
      }

      showToast(
        'success',
        shouldUseLocalFallback
          ? 'Perfil guardado localmente en este dispositivo.'
          : planUpdated
            ? 'Perfil y plan personalizado actualizados.'
            : 'Perfil actualizado y sincronizado con tu cuenta.',
      );
    } catch (error) {
      console.error('[Perfil] Error saving profile:', error);
      const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code?: unknown }).code === 'string'
          ? (error as { code: string }).code
          : '';
      const message =
        code === 'permission-denied'
          ? 'No tenemos permiso para guardar este perfil. Vuelve a iniciar sesión.'
          : 'No pudimos guardar los cambios. Revisa tu conexión e inténtalo de nuevo.';
      setSaveError(message);
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) {
      showToast('error', 'Tu cuenta no tiene un correo asociado.');
      return;
    }
    if (isDemoUser) {
      showToast('info', 'Esta acción estará disponible con una cuenta real.');
      return;
    }

    setResetState('sending');
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetState('sent');
      showToast('success', `Te enviamos un enlace seguro a ${user.email}.`);
    } catch (error) {
      console.error('[Perfil] Error sending password reset:', error);
      setResetState('error');
      showToast('error', 'No pudimos enviar el correo de restablecimiento.');
    }
  };

  const handleSendVerification = async () => {
    if (!user || isDemoUser || verificationState === 'sending') return;
    setVerificationState('sending');
    try {
      await sendEmailVerification(user);
      setVerificationState('sent');
      showToast('success', 'Te enviamos un correo para verificar tu cuenta.');
    } catch (error) {
      console.error('[Perfil] Error sending verification email:', error);
      setVerificationState('error');
      showToast('error', 'No pudimos enviar el correo de verificación.');
    }
  };

  const handleLinkGoogle = async () => {
    if (!user || isDemoUser || hasGoogleProvider || googleLinkState === 'sending') return;
    setGoogleLinkState('sending');
    setGoogleLinkError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await linkWithPopup(user, provider);
      await refreshUser();
      setGoogleLinkState('sent');
      showToast('success', 'Tu cuenta de Google quedó conectada correctamente.');
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setGoogleLinkState('idle');
        return;
      }
      console.error('[Perfil] Error linking Google account:', error);
      const messageMap: Record<string, string> = {
        'auth/credential-already-in-use':
          'Esa cuenta de Google ya está vinculada a otro usuario de Vitalia.',
        'auth/email-already-in-use':
          'Ese correo de Google ya está en uso en otra cuenta.',
        'auth/requires-recent-login':
          'Por seguridad, vuelve a iniciar sesión antes de conectar Google.',
        'auth/popup-blocked':
          'Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
        'auth/network-request-failed':
          'Sin conexión. Revisa tu conexión a internet e inténtalo de nuevo.',
      };
      const message =
        messageMap[code] ?? 'No pudimos conectar tu cuenta de Google. Inténtalo de nuevo.';
      setGoogleLinkError(message);
      setGoogleLinkState('error');
      showToast('error', message);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/iniciar-sesion');
    } catch (error) {
      console.error('[Perfil] Error signing out:', error);
      setLoggingOut(false);
      showToast('error', 'No pudimos cerrar la sesión. Inténtalo de nuevo.');
    }
  };

  const handleDeleteAccount = async () => {
    if (isDemoUser || !auth.currentUser) return;
    setDeletingAccount(true);
    setDeleteAccountError(null);

    const currentUser = auth.currentUser;
    const lastSignInMs = currentUser.metadata?.lastSignInTime
      ? Date.parse(currentUser.metadata.lastSignInTime)
      : NaN;
    const fiveMinutesMs = 5 * 60 * 1000;

    if (!Number.isNaN(lastSignInMs) && Date.now() - lastSignInMs > fiveMinutesMs) {
      const msg =
        'Por seguridad, cierra sesión y vuelve a iniciar sesión antes de borrar tu cuenta.';
      setDeleteAccountError(msg);
      setDeletingAccount(false);
      showToast('error', msg);
      return;
    }

    try {
      const uid = currentUser.uid;
      await Promise.allSettled([
        deleteDoc(doc(db, 'users', uid)),
        deleteDoc(doc(db, 'scores', uid)),
        deleteDoc(doc(db, 'userProgress', uid)),
      ]);
      await deleteUser(currentUser);
      router.replace('/');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg =
        code === 'auth/requires-recent-login'
          ? 'Por seguridad, cierra sesión y vuelve a iniciar sesión antes de borrar tu cuenta.'
          : 'No pudimos borrar tu cuenta. Inténtalo de nuevo.';
      console.error('[Perfil] Error deleting account:', error);
      setDeleteAccountError(msg);
      setDeletingAccount(false);
      showToast('error', msg);
    }
  };


  if (!user) return null;
  if (loading) return <ProfileSkeleton />;

  if (loadError) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <div className="profile-state">
            <span className="profile-state-icon profile-state-icon--error" aria-hidden>
              <CircleAlertIcon size={28} />
            </span>
            <h1>No pudimos cargar tu perfil</h1>
            <p>{loadError}</p>
            <div className="profile-state-actions">
              <Button
                type="button"
                variant="gradient"
                onClick={() => {
                  setLoadError(null);
                  setLoading(true);
                  setRetryKey((key) => key + 1);
                }}
                {...retryHover.triggerProps}
              >
                <RefreshCwIcon ref={retryHover.ref} size={15} aria-hidden />
                Volver a intentar
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!draft || !baseline) return <ProfileSkeleton />;

  const email = user.email || profile?.email || '';
  const displayName =
    getFullName(profile) ||
    user.displayName ||
    email.split('@')[0] ||
    'Usuario';
  const memberSince =
    formatLongDate(profile?.createdAt) ??
    formatLongDate(user.metadata?.creationTime) ??
    'Sin fecha';
  const planLabel = getPlanLabel(profile?.plan);
  const completion = getProfileCompletion(profile);
  const activeTabMeta = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];
  const errorCount = Object.keys(errors).length;

  return (
    <main className="profile-page">
      <div className="profile-container">
        <ProfileHero
          seed={user.uid}
          name={displayName}
          email={email}
          completion={completion}
        />

        <div className="profile-tabs-wrap">
          <ToggleSelection
            className="profile-tabs"
            role="tablist"
            ariaLabel="Configuración del perfil"
            itemClassName="profile-tab"
            activeClassName="is-active"
            items={TABS.map((tab) => {
              const Icon = tab.Icon;
              return {
                id: tab.id,
                domId: `profile-tab-${tab.id}`,
                label: tab.label,
                active: activeTab === tab.id,
                icon: (ref) => <Icon ref={ref} size={16} aria-hidden />,
                onClick: () => setActiveTab(tab.id),
              };
            })}
          />
        </div>

        <form className="profile-panel" onSubmit={handleSubmit} noValidate>
          <header className="profile-panel-head">
            <div className="profile-panel-copy">
              <h2 className="profile-panel-title">{activeTabMeta.panelTitle}</h2>
              <p className="profile-panel-desc">
                {activeTabMeta.panelDescription}
              </p>
            </div>
          </header>

          {isNewProfile ? (
            <ProfileBanner
              tone="info"
              title="Tu perfil todavía no tiene datos de bienestar"
              icon={<SparklesIcon size={18} />}
            >
              Completa tu información y preferencias. Al guardar, crearemos tu
              perfil en tu cuenta para personalizar tu experiencia.
            </ProfileBanner>
          ) : null}

          {devFallback ? (
            <ProfileBanner tone="warning" title="Guardado local activo">
              Firestore no está disponible en este entorno. Los cambios se
              guardarán en este dispositivo para que puedas seguir probando.
            </ProfileBanner>
          ) : null}

          {saveError ? (
            <ProfileBanner tone="error" title="No se pudieron guardar los cambios">
              {saveError}
            </ProfileBanner>
          ) : null}

          <div
            role="tabpanel"
            id="profile-panel-personal"
            aria-labelledby="profile-tab-personal"
            hidden={activeTab !== 'personal'}
          >
            <PersonalTab
              draft={draft}
              errors={errors}
              email={email}
              memberSince={memberSince}
              onChange={handlePersonalChange}
            />
          </div>

          <div
            role="tabpanel"
            id="profile-panel-wellness"
            aria-labelledby="profile-tab-wellness"
            hidden={activeTab !== 'wellness'}
          >
            <WellnessTab
              draft={draft}
              errors={errors}
              onChange={handleWellnessChange}
              onToggleArray={toggleArrayValue}
              onToggleMobility={(value) =>
                toggleExclusiveFieldValue(
                  'mobilityNeeds',
                  value,
                  NO_MOBILITY_LIMIT,
                )
              }
              onToggleSleepChallenge={(value) =>
                toggleExclusiveFieldValue(
                  'sleepChallenges',
                  value,
                  NO_SLEEP_CHALLENGE,
                )
              }
              onToggleRestriction={handleToggleRestriction}
              onOtherRestrictionChange={handleOtherRestrictionChange}
            />
          </div>

          <div
            role="tabpanel"
            id="profile-panel-preferences"
            aria-labelledby="profile-tab-preferences"
            hidden={activeTab !== 'preferences'}
          >
            <PreferencesTab
              draft={draft}
              errors={errors}
              onChange={handlePreferenceChange}
            />
          </div>

          <div
            role="tabpanel"
            id="profile-panel-account"
            aria-labelledby="profile-tab-account"
            hidden={activeTab !== 'account'}
          >
            <AccountTab
              email={email}
              emailVerified={Boolean(user.emailVerified)}
              hasPasswordProvider={hasPasswordProvider}
              hasGoogleProvider={hasGoogleProvider}
              planLabel={planLabel}
              memberSince={memberSince}
              isDemoUser={isDemoUser}
              resetState={resetState}
              verificationState={verificationState}
              googleLinkState={googleLinkState}
              googleLinkError={googleLinkError}
              loggingOut={loggingOut}
              deletingAccount={deletingAccount}
              deleteAccountError={deleteAccountError}
              onResetPassword={handleResetPassword}
              onSendVerification={handleSendVerification}
              onLinkGoogle={handleLinkGoogle}
              onLogout={handleLogout}
              onDeleteAccount={handleDeleteAccount}
            />
          </div>

          <SaveBar
            dirty={diff.any}
            saving={saving}
            errorCount={errorCount}
            onReset={handleReset}
          />
        </form>
      </div>

      {toast ? (
        <ProfileToast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      ) : null}
    </main>
  );
}

export default function PerfilClient() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}

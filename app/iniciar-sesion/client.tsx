"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { auth } from "@/lib/firebase-auth";
import {
  useAuth,
  isLocalDev,
  isUserEmailVerified,
  resolveUserProfileExists,
  sanitizeRedirectPath,
} from "@/lib/auth-context";
import AuthGuard from "@/components/auth/AuthGuard";
import {
  authenticateWithGoogle,
  GoogleAuthButton,
  mapGoogleAuthError,
} from "@/components/auth/GoogleAuthButton";
import { Button } from "@/components/ui/Button";
import { FieldError, TextInput } from "@/components/ui/FormControls";
import SpringCheck from "@/components/ui/SpringCheck";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import "../auth.css";

function mapFirebaseError(code: string): string {
  const map: Record<string, string> = {
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/user-not-found": "No encontramos una cuenta con este correo.",
    "auth/wrong-password": "La contraseña no es correcta.",
    "auth/invalid-credential": "El correo o la contraseña no coinciden.",
    "auth/too-many-requests":
      "Demasiados intentos seguidos. Espera unos minutos.",
    "auth/user-disabled": "Esta cuenta está deshabilitada.",
    "auth/network-request-failed":
      "Sin conexión. Revisa tu conexión a internet.",
  };
  return map[code] ?? "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

type LoginErrors = {
  email?: string;
  password?: string;
  form?: string;
};

function LoginForm() {
  const router = useRouter();
  const { loginAsDev } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [resetSent, setResetSent] = useState(false);
  const [lastResetTime, setLastResetTime] = useState<number>(0);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (Object.keys(errors).length > 0 || resetSent) {
      timeoutId = setTimeout(() => {
        setErrors({});
        setResetSent(false);
      }, 8000);
    }
    return () => clearTimeout(timeoutId);
  }, [errors, resetSent]);

  const clearError = (key: keyof LoginErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setResetSent(false);
    clearError("email");
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    clearError("password");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Local testing mode: credentials are intentionally ignored and the form
    // always authenticates as the fixed "dev" user. No Firebase Auth call.
    if (isLocalDev()) {
      setErrors({});
      setLoading(true);
      loginAsDev();
      router.push("/mi-espacio");
      setLoading(false);
      return;
    }

    const nextErrors: LoginErrors = {};
    if (!email.trim()) nextErrors.email = "Ingresa tu correo electrónico.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      nextErrors.email = "Revisa el formato de tu correo.";
    if (!password) nextErrors.password = "Ingresa tu contraseña.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const persistence = rememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;
      await setPersistence(auth, persistence);
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const redirectParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const target = sanitizeRedirectPath(redirectParam, "/mi-espacio");

      if (!isUserEmailVerified(credential.user)) {
        const verifyUrl =
          target !== "/mi-espacio"
            ? `/verificar-correo?redirect=${encodeURIComponent(target)}`
            : "/verificar-correo";
        router.replace(verifyUrl);
        return;
      }

      // Distinguish returning users from accounts that signed up but never
      // finished the questionnaire. Firestore is the source of truth, and a
      // token refresh inside the helper handles freshly-verified accounts.
      const hasProfile = await resolveUserProfileExists(credential.user);
      if (!hasProfile) {
        const query =
          target !== "/mi-espacio"
            ? `?redirect=${encodeURIComponent(target)}`
            : "";
        router.replace(`/completar-perfil${query}`);
        return;
      }

      router.replace(target);
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      const message = mapFirebaseError(code);
      if (code === "auth/invalid-email" || code === "auth/user-not-found") {
        setErrors({ email: message });
      } else if (
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
      ) {
        setErrors({ password: message });
      } else {
        setErrors({ form: message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrors({});
    setGoogleLoading(true);
    try {
      const persistence = rememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;
      await setPersistence(auth, persistence);
      const { hasProfile } = await authenticateWithGoogle();
      const redirectParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("redirect")
          : null;
      const safeRedirect = sanitizeRedirectPath(redirectParam, "");

      if (hasProfile) {
        router.replace(safeRedirect || "/mi-espacio");
      } else {
        const query = safeRedirect
          ? `?redirect=${encodeURIComponent(safeRedirect)}`
          : "";
        router.replace(`/completar-perfil${query}`);
      }
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      const message = mapGoogleAuthError(code);
      if (message) {
        setErrors({ form: message });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (isLocalDev()) {
      setErrors({
        form: "Modo local: el restablecimiento de contraseña está desactivado.",
      });
      return;
    }

    setResetSent(false);
    const target = email.trim();
    if (!target) {
      emailRef.current?.focus();
      setErrors({ email: "Ingresa tu correo electrónico primero." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setErrors({ email: "Revisa el formato de tu correo." });
      return;
    }

    const now = Date.now();
    const COOLDOWN_MS = 2 * 60 * 1000; // 2 minutos
    if (now - lastResetTime < COOLDOWN_MS) {
      const remainingSeconds = Math.ceil(
        (COOLDOWN_MS - (now - lastResetTime)) / 1000,
      );
      const mins = Math.floor(remainingSeconds / 60);
      const secs = remainingSeconds % 60;
      setErrors({
        email: `Espera ${mins > 0 ? mins + " min y " : ""}${secs} seg antes de intentarlo de nuevo.`,
      });
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, target);
      setResetSent(true);
      setLastResetTime(Date.now());
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      const message = mapFirebaseError(code);
      if (code === "auth/invalid-email" || code === "auth/user-not-found") {
        setErrors({ email: message });
      } else {
        setErrors({ form: message });
      }
    } finally {
      setLoading(false);
    }
  };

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
          aria-label="Formulario de inicio de sesión"
        >
          <form
            id="loginForm"
            onSubmit={handleLogin}
            noValidate
            className="auth-right-form"
          >
            <div className="auth-right-scroll-area">
              <div className="reg-section-header">
                <h1 className="reg-title">Te damos la bienvenida de nuevo</h1>
                <p className="reg-subtitle">
                  Inicia sesión para retomar tu plan de bienestar personalizado.
                </p>
              </div>

              <GoogleAuthButton
                label="Continuar con Google"
                loading={googleLoading}
                disabled={loading || googleLoading}
                onClick={handleGoogleLogin}
              />

              <div className="auth-divider" aria-hidden="true">
                <span>o con tu correo</span>
              </div>

              <TextInput
                id="loginEmail"
                label="Correo electrónico"
                type="email"
                placeholder="nombre@ejemplo.com"
                autoComplete="email"
                required
                inputRef={emailRef}
                value={email}
                onChange={handleEmailChange}
                error={errors.email}
                successMessage={
                  resetSent
                    ? "Revisa tu bandeja de entrada para restablecer tu contraseña."
                    : undefined
                }
              />

              <TextInput
                id="loginPassword"
                label="Contraseña"
                placeholder="••••••••"
                passwordToggle
                autoComplete="current-password"
                required
                value={password}
                onChange={handlePasswordChange}
                error={errors.password}
              />

              <div className="auth-options">
                <SpringCheck
                  label="Recuérdame"
                  checked={rememberMe}
                  onChange={setRememberMe}
                  boxSize={18}
                  boxRadius={5}
                  color="var(--text-muted)"
                  className="auth-remember-check"
                />
                <button
                  type="button"
                  className="auth-text-btn"
                  onClick={handleForgotPassword}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </div>

            <div className="auth-right-footer">
              <FieldError message={errors.form} className="auth-form-error" />
              <nav className="reg-nav" aria-label="Acciones del formulario">
                <Button
                  type="submit"
                  id="loginBtn"
                  variant="primary"
                  shape="rounded"
                  fullWidth
                  loading={loading}
                  loadingText="Iniciando..."
                  disabled={loading || googleLoading}
                >
                  Iniciar sesión
                </Button>
              </nav>

              <p className="reg-login-row">
                ¿No tienes cuenta?{" "}
                <Link href="/crear-cuenta">Crear cuenta</Link>
              </p>
            </div>
          </form>
        </section>
      </div>

      {isLocalDev() && (
        <div className="auth-dev-float" aria-label="Acceso rápido de desarrollo">
          <Button
            type="button"
            variant="primary"
            shape="rounded"
            onClick={() => {
              loginAsDev();
              router.push("/mi-espacio");
            }}
            className="auth-dev-btn auth-dev-btn--primary"
          >
            Entrar como dev
          </Button>
        </div>
      )}
    </main>
  );
}

export default function IniciarSesionClient() {
  return (
    <AuthGuard redirectIfAuthenticated>
      <LoginForm />
    </AuthGuard>
  );
}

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
import { auth } from "@/lib/firebase";
import { useAuth, isLocalDev } from "@/lib/auth-context";
import AuthGuard from "@/components/auth/AuthGuard";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import { UisFavorite, UisStar, UisCheck } from "@iconscout/react-unicons-solid";
import { UilEye, UilEyeSlash } from "@iconscout/react-unicons";
import "../auth.css";

const EyeOpen = () => <UilEye size={20} aria-hidden />;
const EyeClosed = () => <UilEyeSlash size={20} aria-hidden />;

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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="auth-field-error" role="alert">
      {message}
    </p>
  );
}

function LoginForm() {
  const router = useRouter();
  const { loginAsDev } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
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
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/mi-espacio");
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

  const handleForgotPassword = async () => {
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

              <div className="auth-field">
                <input
                  ref={emailRef}
                  id="loginEmail"
                  type="email"
                  className={`auth-input${errors.email ? " has-error" : ""}`}
                  placeholder=" "
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                />
                <label htmlFor="loginEmail">Correo electrónico</label>
                <FieldError message={errors.email} />
                {resetSent && (
                  <p className="auth-field-success" role="status">
                    Revisa tu bandeja de entrada para restablecer tu contraseña.
                  </p>
                )}
              </div>

              <div className="auth-field">
                <div className="auth-input-wrap">
                  <input
                    id="loginPassword"
                    type={showPw ? "text" : "password"}
                    className={`auth-input${errors.password ? " has-error" : ""}`}
                    placeholder=" "
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                  />
                  <label htmlFor="loginPassword">Contraseña</label>
                  <button
                    type="button"
                    className="auth-toggle-pw"
                    onClick={() => setShowPw((p) => !p)}
                    aria-label={
                      showPw ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                  >
                    {showPw ? <EyeClosed /> : <EyeOpen />}
                  </button>
                </div>
                <FieldError message={errors.password} />
              </div>

              <div className="auth-options">
                <label className="reg-terms">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Recuérdame</span>
                </label>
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
              {errors.form && (
                <p className="auth-field-error auth-form-error" role="alert">
                  {errors.form}
                </p>
              )}
              <nav className="reg-nav" aria-label="Acciones del formulario">
                <button
                  type="submit"
                  id="loginBtn"
                  className="auth-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="btn-spinner" />
                      Iniciando...
                    </>
                  ) : (
                    "Iniciar sesión"
                  )}
                </button>
              </nav>

              <p className="reg-login-row">
                ¿No tienes cuenta?{" "}
                <Link href="/crear-cuenta">Crear cuenta gratis</Link>
              </p>
            </div>
          </form>
        </section>
      </div>

      {isLocalDev() && (
        <button
          type="button"
          onClick={() => {
            loginAsDev();
            router.push("/mi-espacio");
          }}
          className="auth-btn auth-dev-btn"
        >
          ⚡ Entrar como Usuario Dev (Modo Local)
        </button>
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

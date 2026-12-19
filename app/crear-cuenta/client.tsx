"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  setPersistence,
} from "firebase/auth";
import { auth } from "@/lib/firebase-auth";
import {
  isLocalDev,
  sanitizeRedirectPath,
  useAuth,
} from "@/lib/auth-context";
import AuthGuard from "@/components/auth/AuthGuard";
import {
  authenticateWithGoogle,
  GoogleAuthButton,
  mapGoogleAuthError,
} from "@/components/auth/GoogleAuthButton";
import { Button } from "@/components/ui/Button";
import { FieldError, TextInput } from "@/components/ui/FormControls";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import { SpringCheckIndicator } from "@/components/ui/SpringCheck";
import "../auth.css";

function mapFirebaseError(code: string): string {
  const map: Record<string, string> = {
    "auth/email-already-in-use":
      "Ya existe una cuenta registrada con este correo.",
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.",
    "auth/too-many-requests":
      "Demasiados intentos seguidos. Espera unos minutos.",
    "auth/network-request-failed":
      "Sin conexión. Revisa tu conexión a internet.",
  };
  return map[code] ?? "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

type RegisterErrors = {
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
  form?: string;
};

function getSafeRedirectParam(): string {
  if (typeof window === "undefined") return "";
  const raw = new URLSearchParams(window.location.search).get("redirect");
  return sanitizeRedirectPath(raw, "");
}

function RegisterForm({
  onAuthFlowChange,
}: {
  onAuthFlowChange: (active: boolean) => void;
}) {
  const router = useRouter();
  const { loginAsDev } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const clearError = (key: keyof RegisterErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: RegisterErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Ingresa tu correo electrónico.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Revisa el formato de tu correo.";
    }
    if (password.length < 8) {
      nextErrors.password = "Usa al menos 8 caracteres.";
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Confirma tu contraseña.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Las contraseñas no coinciden.";
    }
    if (!acceptedLegal) {
      nextErrors.terms = "Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    onAuthFlowChange(true);

    try {
      await setPersistence(auth, browserLocalPersistence);
      const { user } = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password,
      );

      let verificationSent = true;
      try {
        await sendEmailVerification(user);
      } catch (verifyErr) {
        verificationSent = false;
        console.error("[CrearCuenta] Error enviando verificación:", verifyErr);
      }

      const params = new URLSearchParams();
      if (!verificationSent) params.set("sent", "0");
      const safeRedirect = getSafeRedirectParam();
      if (safeRedirect) params.set("redirect", safeRedirect);

      const query = params.toString();
      router.replace(`/verificar-correo${query ? `?${query}` : ""}`);
    } catch (err) {
      onAuthFlowChange(false);
      const code = (err as { code?: string }).code ?? "";
      const message = mapFirebaseError(code);
      if (code === "auth/email-already-in-use" || code === "auth/invalid-email") {
        setErrors({ email: message });
      } else if (code === "auth/weak-password") {
        setErrors({ password: message });
      } else {
        setErrors({ form: message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    if (!acceptedLegal) {
      setErrors({
        terms: "Debes aceptar los Términos y Condiciones y la Política de Privacidad para continuar.",
      });
      return;
    }

    setErrors({});
    setGoogleLoading(true);
    onAuthFlowChange(true);

    try {
      await setPersistence(auth, browserLocalPersistence);
      const { hasProfile } = await authenticateWithGoogle();
      const safeRedirect = getSafeRedirectParam();

      if (hasProfile) {
        router.replace(safeRedirect || "/mi-espacio");
      } else {
        const query = safeRedirect
          ? `?redirect=${encodeURIComponent(safeRedirect)}`
          : "";
        router.replace(`/completar-perfil${query}`);
      }
    } catch (err) {
      onAuthFlowChange(false);
      const code = (err as { code?: string }).code ?? "";
      const message = mapGoogleAuthError(code);
      if (message) {
        setErrors({ form: message });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const busy = loading || googleLoading;

  return (
    <main className="auth-page">
      <div className="auth-shell">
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
          <div className="auth-left-copy">
            <h2 className="auth-left-headline">
              Empieza hoy:
              <br />
              <em>Tu bienestar, a tu ritmo</em>
            </h2>
          </div>
        </aside>

        {/* Right panel */}
        <section className="auth-right" aria-label="Formulario de registro">
          <form
            id="registerForm"
            onSubmit={handleEmailSignup}
            noValidate
            className="auth-right-form"
          >
            <div className="auth-right-scroll-area">
              <div className="reg-section-header">
                <h1 className="reg-title">Crea tu cuenta</h1>
                <p className="reg-subtitle">
                  Elige cómo registrarte. Luego responderás unas preguntas breves
                  para armar tu plan personalizado.
                </p>
              </div>

              <GoogleAuthButton
                label="Continuar con Google"
                loading={googleLoading}
                disabled={busy}
                onClick={handleGoogleSignup}
              />

              <div className="auth-divider" aria-hidden="true">
                <span>o con tu correo</span>
              </div>

              <TextInput
                id="email"
                label="Correo electrónico"
                type="email"
                placeholder="nombre@ejemplo.com"
                autoComplete="email"
                required
                value={email}
                onChange={(v) => {
                  setEmail(v);
                  clearError("email");
                }}
                error={errors.email}
              />

              <div className="reg-password-row">
                <TextInput
                  id="password"
                  label="Contraseña"
                  placeholder="••••••••"
                  hint="Mínimo 8 caracteres"
                  passwordToggle
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(v) => {
                    setPassword(v);
                    clearError("password");
                    if (confirmPassword && v === confirmPassword) {
                      clearError("confirmPassword");
                    }
                  }}
                  error={errors.password}
                  className="reg-password-col"
                />
                <TextInput
                  id="confirmPassword"
                  label="Confirmar contraseña"
                  placeholder="••••••••"
                  passwordToggle
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(v) => {
                    setConfirmPassword(v);
                    clearError("confirmPassword");
                  }}
                  error={errors.confirmPassword}
                  className="reg-password-col"
                />
              </div>

              <div className="reg-legal-checks" aria-label="Aceptación legal">
                <label className="reg-terms reg-terms--check">
                  <input
                    type="checkbox"
                    checked={acceptedLegal}
                    onChange={(e) => {
                      const scrollArea = e.currentTarget.closest(
                        ".auth-right-scroll-area",
                      ) as HTMLElement | null;
                      const scrollTop = scrollArea?.scrollTop ?? null;
                      setAcceptedLegal(e.target.checked);
                      if (e.target.checked) clearError("terms");
                      if (scrollArea && scrollTop !== null) {
                        requestAnimationFrame(() => {
                          scrollArea.scrollTop = scrollTop;
                        });
                      }
                    }}
                    className="reg-choice-native-input"
                  />
                  <SpringCheckIndicator
                    checked={acceptedLegal}
                    boxSize={20}
                    boxRadius={6}
                    className="reg-choice-indicator"
                  />
                  <span className="reg-terms-text">
                    Acepto los{" "}
                    <Link href="/terminos" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                      Términos y Condiciones
                    </Link>{" "}
                    y la{" "}
                    <Link href="/privacidad" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                      Política de Privacidad
                    </Link>
                  </span>
                </label>
                <FieldError message={errors.terms} />
              </div>
            </div>

            <div className="auth-right-footer">
              <FieldError message={errors.form} className="auth-form-error" />
              <nav className="reg-nav" aria-label="Acciones de registro">
                <Button
                  type="submit"
                  variant="primary"
                  shape="rounded"
                  fullWidth
                  loading={loading}
                  loadingText="Creando cuenta..."
                  disabled={busy}
                >
                  Crear cuenta
                </Button>
              </nav>

              <p className="reg-login-row">
                ¿Ya tienes una cuenta?{" "}
                <Link href="/iniciar-sesion">Iniciar sesión</Link>
              </p>
            </div>
          </form>
        </section>
        </div>
      </div>

      {isLocalDev() && (
        <div className="auth-dev-float" aria-label="Accesos rápidos de desarrollo">
          <Button
            type="button"
            variant="ghost"
            shape="rounded"
            onClick={() => {
              onAuthFlowChange(true);
              loginAsDev(undefined, { hasProfile: false });
              router.replace("/completar-perfil");
            }}
            className="auth-dev-btn auth-dev-btn--secondary"
          >
            Saltar este paso
          </Button>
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
            Omitir registro
          </Button>
        </div>
      )}
    </main>
  );
}

export default function CrearCuentaClient() {
  const [inAuthFlow, setInAuthFlow] = useState(false);
  return (
    <AuthGuard redirectIfAuthenticated disableRedirect={inAuthFlow}>
      <RegisterForm onAuthFlowChange={setInAuthFlow} />
    </AuthGuard>
  );
}

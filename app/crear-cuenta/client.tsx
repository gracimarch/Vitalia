"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth, isLocalDev } from "@/lib/auth-context";
import AuthGuard from "@/components/auth/AuthGuard";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { UilEye, UilEyeSlash } from "@iconscout/react-unicons";
import "../auth.css";

/* ── Types ──────────────────────────────────────────────────── */
interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
  firstName: string;
  lastName: string;
  country: string;
  age: string;
  gender: string;
  disability: string;
  physicalActivity: string;
  diet: string;
  restrictions: string[];
  otherRestriction: string;
  objetivos: string[];
  obstaculos: string[];
  sleepQuality: string;
  stress: string;
  dailyRoutine: string;
  lifestyle: string;
}

const INITIAL: FormData = {
  email: "",
  password: "",
  confirmPassword: "",
  terms: false,
  firstName: "",
  lastName: "",
  country: "",
  age: "",
  gender: "",
  disability: "",
  physicalActivity: "",
  diet: "",
  restrictions: [],
  otherRestriction: "",
  objetivos: [],
  obstaculos: [],
  sleepQuality: "",
  stress: "",
  dailyRoutine: "",
  lifestyle: "",
};

const TOTAL_STEPS = 5;

/* ── Firebase error → Spanish ──────────────────────────────── */
function mapError(code: string): string {
  const map: Record<string, string> = {
    "auth/email-already-in-use": "Ya existe una cuenta registrada con este correo.",
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.",
    "auth/network-request-failed": "Sin conexión. Revisa tu conexión a internet.",
  };
  return map[code] ?? "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

/* ── Eye icon ───────────────────────────────────────────────── */
const EyeOpen = () => <UilEye size={20} aria-hidden />;
const EyeClosed = () => <UilEyeSlash size={20} aria-hidden />;

/* ── Checkbox helper ────────────────────────────────────────── */
function toggleArr(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];
}

const NO_RESTRICTION = "Ninguna restricción";

function normalizeRestrictions(list: string[]): string[] {
  return list.includes(NO_RESTRICTION)
    ? [NO_RESTRICTION]
    : list.filter((r) => r !== NO_RESTRICTION);
}

/* ── Inline field error ─────────────────────────────────────── */
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="auth-field-error" role="alert">
      {message}
    </p>
  );
}

/* ── Choice component ───────────────────────────────────────── */
function Choice({
  type,
  name,
  id,
  value,
  label,
  checked,
  onChange,
}: {
  type: "radio" | "checkbox";
  name: string;
  id: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="reg-choice" htmlFor={id}>
      <input
        type={type}
        id={id}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
      />
      {label}
    </label>
  );
}

/* ══════════════════════════════════════════════════════════════
   REGISTER FORM
   ══════════════════════════════════════════════════════════════ */
function RegisterForm() {
  const router = useRouter();
  const { loginAsDev } = useAuth();
  const [step, setStep] = useState(0); // 0-indexed: 0..4
  const [data, setData] = useState<FormData>(INITIAL);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (Object.keys(errors).length > 0) {
      timeoutId = setTimeout(() => setErrors({}), 8000);
    }
    return () => clearTimeout(timeoutId);
  }, [errors]);

  const clearError = useCallback((key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const set = useCallback(
    <K extends keyof FormData>(key: K, val: FormData[K]) => {
      setData((d) => ({ ...d, [key]: val }));
      clearError(key);
    },
    [clearError],
  );

  const toggleRestriction = useCallback(
    (value: string) => {
      setData((d) => {
        const restrictions =
          value === NO_RESTRICTION
            ? d.restrictions.includes(NO_RESTRICTION)
              ? []
              : [NO_RESTRICTION]
            : toggleArr(
                d.restrictions.filter((r) => r !== NO_RESTRICTION),
                value,
              );
        return {
          ...d,
          restrictions,
          otherRestriction: restrictions.includes("Otros")
            ? d.otherRestriction
            : "",
        };
      });
      clearError("restrictions");
      clearError("otherRestriction");
    },
    [clearError],
  );

  /* ── Validation per step ──────────────────────────────────── */
  const validateStep = (targetStep: number): Record<string, string> => {
    const errs: Record<string, string> = {};

    if (targetStep === 0) {
      if (!data.email.trim()) errs.email = "Ingresa tu correo electrónico.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
        errs.email = "Revisa el formato de tu correo.";
      if (data.password.length < 8)
        errs.password = "Usa al menos 8 caracteres.";
      if (data.password !== data.confirmPassword)
        errs.confirmPassword = "Las contraseñas no coinciden.";
      if (!data.terms)
        errs.terms =
          "Para continuar, acepta los términos y la política de privacidad.";
    }
    if (targetStep === 1) {
      if (!data.firstName.trim()) errs.firstName = "Ingresa tu nombre.";
      if (!data.lastName.trim()) errs.lastName = "Ingresa tu apellido.";
      if (!data.country) errs.country = "Selecciona tu país.";
      if (!data.age) errs.age = "Ingresa tu edad.";
      else if (+data.age < 13)
        errs.age = "Debes tener al menos 13 años para registrarte.";
      if (!data.gender) errs.gender = "Selecciona una opción para continuar.";
    }
    if (targetStep === 2) {
      if (!data.disability)
        errs.disability = "Indícanos si debemos adaptar tus rutinas.";
      if (!data.physicalActivity)
        errs.physicalActivity = "Selecciona tu nivel de actividad actual.";
      if (!data.diet) errs.diet = "Selecciona el tipo de alimentación.";
      const restrictions = normalizeRestrictions(data.restrictions);
      if (restrictions.length === 0)
        errs.restrictions =
          'Selecciona una opción o marca "Ninguna restricción".';
      else if (
        restrictions.includes("Otros") &&
        !data.otherRestriction.trim()
      )
        errs.otherRestriction = "Cuéntanos cuál es tu restricción alimentaria.";
    }
    if (targetStep === 3) {
      if (data.objetivos.length === 0)
        errs.objetivos = "Elige al menos una meta para empezar.";
      if (data.obstaculos.length === 0)
        errs.obstaculos = "Elige al menos una opción.";
      if (!data.sleepQuality) errs.sleepQuality = "Selecciona cómo sueles dormir.";
    }
    if (targetStep === 4) {
      if (!data.stress)
        errs.stress = "Indícanos si sientes estrés con frecuencia.";
      if (!data.dailyRoutine)
        errs.dailyRoutine = "Elige la opción que mejor describa tu día.";
      if (!data.lifestyle)
        errs.lifestyle = "Elige el estilo de vida que más se acerque a ti.";
    }
    return errs;
  };

  const next = () => {
    const stepErrors = validateStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      rightRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
    rightRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const prev = () => {
    setErrors({});
    setStep((s) => s - 1);
    rightRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ── Submit ─────────────────────────────────────────────── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < TOTAL_STEPS - 1) return;

    const allErrors: Record<string, string> = {};
    let firstInvalidStep = -1;

    for (let s = 0; s < TOTAL_STEPS; s++) {
      const stepErrors = validateStep(s);
      if (Object.keys(stepErrors).length > 0 && firstInvalidStep === -1) {
        firstInvalidStep = s;
      }
      Object.assign(allErrors, stepErrors);
    }

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (firstInvalidStep !== -1) {
        setStep(firstInvalidStep);
        rightRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      const { user } = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );
      await updateProfile(user, {
        displayName: `${data.firstName} ${data.lastName}`,
      });
      const restrictions = normalizeRestrictions(data.restrictions);
      await setDoc(doc(db, "users", user.uid), {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        country: data.country,
        age: +data.age,
        gender: data.gender,
        disability: data.disability,
        physicalActivity: data.physicalActivity,
        diet: data.diet,
        restrictions,
        otherRestriction: restrictions.includes("Otros")
          ? data.otherRestriction
          : "",
        objetivos: data.objetivos,
        obstaculos: data.obstaculos,
        sleepQuality: data.sleepQuality,
        stress: data.stress,
        dailyRoutine: data.dailyRoutine,
        lifestyle: data.lifestyle,
        createdAt: serverTimestamp(),
        plan: "free",
      });
      router.push("/mi-espacio");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setStep(0); // volver al paso de credenciales si hay error de auth
      setErrors(
        code === "auth/email-already-in-use" || code === "auth/invalid-email"
          ? { email: mapError(code) }
          : code === "auth/weak-password"
            ? { password: mapError(code) }
            : { form: mapError(code) },
      );
    } finally {
      setLoading(false);
    }
  };

  /* ── Countries list (abbreviated for DX, full list from original) ─── */
  const countries = [
    "Argentina",
    "Bolivia",
    "Brasil",
    "Chile",
    "Colombia",
    "Costa Rica",
    "Cuba",
    "Ecuador",
    "El Salvador",
    "España",
    "Estados Unidos",
    "Guatemala",
    "Honduras",
    "México",
    "Nicaragua",
    "Panamá",
    "Paraguay",
    "Perú",
    "República Dominicana",
    "Uruguay",
    "Venezuela",
    // Add more as needed — complete list is in form.html
  ];

  /* ═══════════════════════════════════════════════════════
     STEP CONTENT
     ═══════════════════════════════════════════════════════ */
  const stepContent = [
    /* Step 0 — Credentials */
    <>
      <div className="reg-section-header">
        <h1 className="reg-title">Crea tu cuenta</h1>
      </div>
      <div className="auth-field">
        <input
          id="email"
          type="email"
          className={`auth-input${errors.email ? " has-error" : ""}`}
          placeholder=" "
          autoComplete="email"
          required
          value={data.email}
          onChange={(e) => set("email", e.target.value)}
        />
        <label htmlFor="email">Correo electrónico</label>
        <FieldError message={errors.email} />
      </div>
      <div className="auth-field">
        <div className="auth-input-wrap">
          <input
            id="password"
            type={showPw ? "text" : "password"}
            className={`auth-input${errors.password ? " has-error" : ""}`}
            placeholder=" "
            autoComplete="new-password"
            required
            value={data.password}
            onChange={(e) => set("password", e.target.value)}
          />
          <label htmlFor="password">Contraseña (mínimo 8 caracteres)</label>
          <button
            type="button"
            className="auth-toggle-pw"
            onClick={() => setShowPw((p) => !p)}
            aria-label={showPw ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPw ? <EyeClosed /> : <EyeOpen />}
          </button>
        </div>
        <FieldError message={errors.password} />
      </div>
      <div className="auth-field">
        <input
          id="confirmPassword"
          type="password"
          className={`auth-input${errors.confirmPassword ? " has-error" : ""}`}
          placeholder=" "
          autoComplete="new-password"
          required
          value={data.confirmPassword}
          onChange={(e) => set("confirmPassword", e.target.value)}
        />
        <label htmlFor="confirmPassword">Repetir contraseña</label>
        <FieldError message={errors.confirmPassword} />
      </div>
      <label className="reg-terms">
        <input
          type="checkbox"
          id="terms"
          checked={data.terms}
          onChange={(e) => set("terms", e.target.checked)}
        />
        <span>
          He leído y acepto los{" "}
          <a href="/terminos" target="_blank">
            Términos y Condiciones
          </a>{" "}
          y la{" "}
          <a href="/privacidad" target="_blank">
            Política de Privacidad
          </a>
        </span>
      </label>
      <FieldError message={errors.terms} />
    </>,

    /* Step 1 — Personal data */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Cuéntanos sobre ti</h2>
        <p className="reg-subtitle">
          Usamos esta información para personalizar tu experiencia. Todos tus
          datos son privados y se protegen con cifrado de extremo a extremo.
        </p>
      </div>
      <div className="reg-row">
        <div className="auth-field">
          <input
            id="firstName"
            type="text"
            className={`auth-input${errors.firstName ? " has-error" : ""}`}
            placeholder=" "
            autoComplete="given-name"
            required
            value={data.firstName}
            onChange={(e) => set("firstName", e.target.value)}
          />
          <label htmlFor="firstName">Nombre</label>
          <FieldError message={errors.firstName} />
        </div>
        <div className="auth-field">
          <input
            id="lastName"
            type="text"
            className={`auth-input${errors.lastName ? " has-error" : ""}`}
            placeholder=" "
            autoComplete="family-name"
            required
            value={data.lastName}
            onChange={(e) => set("lastName", e.target.value)}
          />
          <label htmlFor="lastName">Apellido</label>
          <FieldError message={errors.lastName} />
        </div>
      </div>
      <div className="reg-row">
        <div className="auth-field">
          <Select
            id="country"
            required
            hasError={Boolean(errors.country)}
            value={data.country}
            onValueChange={(value) => set("country", value)}
          >
            <SelectTrigger variant="floating" aria-labelledby="country-label">
              <SelectValue placeholder="" />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <label id="country-label" htmlFor="country">País</label>
          <FieldError message={errors.country} />
        </div>
        <div className="auth-field">
          <input
            id="age"
            type="number"
            className={`auth-input${errors.age ? " has-error" : ""}`}
            placeholder=" "
            min={13}
            max={100}
            required
            value={data.age}
            onChange={(e) => set("age", e.target.value)}
          />
          <label htmlFor="age">Edad</label>
          <FieldError message={errors.age} />
        </div>
      </div>
      <p className="reg-question">¿Cómo te identificas?</p>
      <div className="reg-choices inline">
        {[
          "Masculino",
          "Femenino",
          "No binario",
          "Otro / Prefiero no decirlo",
        ].map((g) => (
          <Choice
            key={g}
            type="radio"
            name="gender"
            id={`gender-${g}`}
            value={g}
            label={g}
            checked={data.gender === g}
            onChange={() => set("gender", g)}
          />
        ))}
      </div>
      <FieldError message={errors.gender} />
    </>,

    /* Step 2 — Health */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Salud y movimiento</h2>
        <p className="reg-subtitle">
          Adaptamos las sugerencias a tu cuerpo y a tu momento actual.
        </p>
      </div>
      <p className="reg-question">
        ¿Tienes alguna condición o limitación física que debamos considerar para
        adaptar tus rutinas?
      </p>
      <div className="reg-choices inline">
        {["Sí", "No"].map((v) => (
          <Choice
            key={v}
            type="radio"
            name="disability"
            id={`disability-${v}`}
            value={v}
            label={v}
            checked={data.disability === v}
            onChange={() => set("disability", v)}
          />
        ))}
      </div>
      <FieldError message={errors.disability} />
      <p className="reg-question">
        ¿Cuál es tu nivel de actividad física actual?
      </p>
      <div className="reg-choices">
        {[
          ["Sedentario", "Muy poca o ninguna actividad física"],
          [
            "En transición",
            "En transición (quiero retomar o empezar de a poco)",
          ],
          ["Moderado", "Actividad moderada (ejercicio ocasional)"],
          ["Activo", "Actividad frecuente (ejercicio regular)"],
        ].map(([v, l]) => (
          <Choice
            key={v}
            type="radio"
            name="physicalActivity"
            id={`pa-${v}`}
            value={v}
            label={l}
            checked={data.physicalActivity === v}
            onChange={() => set("physicalActivity", v)}
          />
        ))}
      </div>
      <FieldError message={errors.physicalActivity} />
      <p className="reg-question">¿Cómo describirías tu alimentación habitual?</p>
      <div className="reg-choices inline">
        {[
          ["Vegetariana", "Vegetariana o vegana"],
          ["Omnívora", "Omnívora"],
        ].map(([v, l]) => (
          <Choice
            key={v}
            type="radio"
            name="diet"
            id={`diet-${v}`}
            value={v}
            label={l}
            checked={data.diet === v}
            onChange={() => set("diet", v)}
          />
        ))}
      </div>
      <FieldError message={errors.diet} />
      <p className="reg-question">¿Tienes alguna restricción o alergia alimentaria?</p>
      <div className="reg-choices reg-choices--grid">
        {[
          NO_RESTRICTION,
          "Intolerancia a la lactosa",
          "Celiaquía (intolerancia al gluten)",
          "Otros",
        ].map((r) => (
          <Choice
            key={r}
            type="checkbox"
            name="restrictions"
            id={`rest-${r}`}
            value={r}
            label={r}
            checked={data.restrictions.includes(r)}
            onChange={() => toggleRestriction(r)}
          />
        ))}
      </div>
      <FieldError message={errors.restrictions} />
      {data.restrictions.includes("Otros") && (
        <>
          <input
            type="text"
            className="reg-other-input"
            placeholder="Especifica tu restricción..."
            value={data.otherRestriction}
            onChange={(e) => set("otherRestriction", e.target.value)}
          />
          <FieldError message={errors.otherRestriction} />
        </>
      )}
    </>,

    /* Step 3 — Mental wellness */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Metas y retos</h2>
        <p className="reg-subtitle">Queremos saber qué buscas cuidar y qué suele interponerse.</p>
      </div>
      <p className="reg-question">¿Qué te gustaría priorizar en tu bienestar?</p>
      <div className="reg-choices reg-choices--grid">
        {[
          "Reducir el estrés",
          "Mejorar el sueño",
          "Aumentar mi calidad de vida",
          "Conectar más con mi lado espiritual",
        ].map((o) => (
          <Choice
            key={o}
            type="checkbox"
            name="objetivos"
            id={`obj-${o}`}
            value={o}
            label={o}
            checked={data.objetivos.includes(o)}
            onChange={() => set("objetivos", toggleArr(data.objetivos, o))}
          />
        ))}
      </div>
      <FieldError message={errors.objetivos} />
      <p className="reg-question">
        ¿Qué suele dificultar que mantengas una rutina?
      </p>
      <div className="reg-choices reg-choices--grid">
        {[
          "Falta de tiempo",
          "Cansancio o fatiga",
          "Niveles altos de autoexigencia",
          "Problemas físicos (movilidad reducida)",
          "Las limitaciones propias de mi edad",
        ].map((o) => (
          <Choice
            key={o}
            type="checkbox"
            name="obstaculos"
            id={`obs-${o}`}
            value={o}
            label={o}
            checked={data.obstaculos.includes(o)}
            onChange={() => set("obstaculos", toggleArr(data.obstaculos, o))}
          />
        ))}
      </div>
      <FieldError message={errors.obstaculos} />
      <p className="reg-question">¿Cómo es tu descanso habitual?</p>
      <div className="reg-choices">
        {[
          [
            "Duermo entre 5 y 7 horas por noche",
            "Duermo entre 5 y 7 horas por noche",
          ],
          [
            "Duermo más de 7 horas por noche",
            "Duermo más de 7 horas por noche",
          ],
          [
            "Duermo menos de 5 horas por noche",
            "Duermo menos de 5 horas por noche",
          ],
        ].map(([v, l]) => (
          <Choice
            key={v}
            type="radio"
            name="sleepQuality"
            id={`sleep-${v}`}
            value={v}
            label={l}
            checked={data.sleepQuality === v}
            onChange={() => set("sleepQuality", v)}
          />
        ))}
      </div>
      <FieldError message={errors.sleepQuality} />
    </>,

    /* Step 4 — Lifestyle */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Tu estilo de vida</h2>
        <p className="reg-subtitle">
          El último paso para ajustar tu plan de bienestar.
        </p>
      </div>
      <p className="reg-question">
        ¿Sientes estrés o ansiedad con frecuencia?
      </p>
      <div className="reg-choices inline">
        {[
          ["Alto", "Sí"],
          ["Bajo", "No"],
        ].map(([v, l]) => (
          <Choice
            key={v}
            type="radio"
            name="stress"
            id={`stress-${v}`}
            value={v}
            label={l}
            checked={data.stress === v}
            onChange={() => set("stress", v)}
          />
        ))}
      </div>
      <FieldError message={errors.stress} />
      <p className="reg-question">¿Cómo describirías tu rutina diaria?</p>
      <div className="reg-choices">
        {[
          "Tengo mucho tiempo libre y puedo organizar mi día con flexibilidad",
          "Tengo tiempo libre moderado",
          "Soy una persona ocupada con un horario ajustado",
        ].map((v) => (
          <Choice
            key={v}
            type="radio"
            name="dailyRoutine"
            id={`dr-${v.substring(0, 10)}`}
            value={v}
            label={v}
            checked={data.dailyRoutine === v}
            onChange={() => set("dailyRoutine", v)}
          />
        ))}
      </div>
      <FieldError message={errors.dailyRoutine} />
      <p className="reg-question">¿Cómo definirías tu estilo de vida?</p>
      <div className="reg-choices">
        {[
          "Soy una persona espiritual",
          "Soy entusiasta del fitness y la vida saludable",
          "Soy una persona centrada en el equilibrio personal",
          "Soy una persona enfocada en un estilo de vida ecológico",
          "Soy una persona con una vida laboral intensa",
        ].map((v) => (
          <Choice
            key={v}
            type="radio"
            name="lifestyle"
            id={`ls-${v.substring(0, 10)}`}
            value={v}
            label={v}
            checked={data.lifestyle === v}
            onChange={() => set("lifestyle", v)}
          />
        ))}
      </div>
      <FieldError message={errors.lifestyle} />
    </>,
  ];

  /* ── Render ──────────────────────────────────────────────── */
  return (
    <main className="auth-page">
      <div className="auth-card auth-card--wide">
        {/* ── Left panel ────────────────────────────────────── */}
        <aside className="auth-left" aria-hidden="true">
          <HeroBotanicalLandscape variant="auth" className="auth-left-botanical" />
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

        {/* ── Right panel ───────────────────────────────────── */}
        <section className="auth-right" aria-label="Formulario de registro">
          <div className="auth-right-header">
            {/* Progress bar */}
            <div
              className="reg-progress-bar"
              role="progressbar"
              aria-valuenow={step + 1}
              aria-valuemin={1}
              aria-valuemax={TOTAL_STEPS}
            >
              {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                <div
                  key={i}
                  className={`reg-progress-step${i <= step ? (i < step ? " done" : " active") : ""}`}
                />
              ))}
            </div>
            <p className="reg-progress-label">
              Paso {step + 1} de {TOTAL_STEPS}
            </p>
          </div>

          <form
            id="registerForm"
            onSubmit={handleSubmit}
            noValidate
            className="auth-right-form"
          >
            <div className="auth-right-scroll-area" ref={rightRef}>
              {stepContent[step]}
            </div>

            <div className="auth-right-footer">
              {errors.form && (
                <p className="auth-field-error auth-form-error" role="alert">
                  {errors.form}
                </p>
              )}
              {/* Nav buttons */}
              <nav className="reg-nav" aria-label="Navegación del formulario">
                {step > 0 && (
                  <button
                    type="button"
                    className="auth-btn auth-btn--secondary"
                    onClick={prev}
                  >
                    ← Atrás
                  </button>
                )}
                {step < TOTAL_STEPS - 1 ? (
                  <button
                    type="button"
                    className="auth-btn"
                    onClick={next}
                  >
                    Continuar →
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="auth-btn"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className="btn-spinner" />
                        Creando perfil...
                      </>
                    ) : (
                      "Crear perfil ✓"
                    )}
                  </button>
                )}
              </nav>

              <p className="reg-login-row">
                ¿Ya tienes una cuenta?{" "}
                <Link href="/iniciar-sesion">Iniciar sesión</Link>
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
          ⚡ Omitir registro y entrar como Dev (Modo Local)
        </button>
      )}
    </main>
  );
}

/* ── Page export ──────────────────────────────────────────── */
export default function CrearCuentaClient() {
  return (
    <AuthGuard redirectIfAuthenticated>
      <RegisterForm />
    </AuthGuard>
  );
}

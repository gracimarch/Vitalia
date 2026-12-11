"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  setPersistence,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth, isLocalDev } from "@/lib/auth-context";
import {
  DEV_DEFAULT_PREFERENCES,
  DEV_USER,
} from "@/lib/local-dev";
import { generateAndPersistPlan } from "@/lib/plan-service";
import {
  CONTENT_INTEREST_OPTIONS,
  COOKING_TIME_OPTIONS,
  DIETARY_RESTRICTION_OPTIONS,
  DIET_TYPE_OPTIONS,
  EMOTIONAL_NEED_OPTIONS,
  ENERGY_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  LIFESTYLE_TAG_OPTIONS,
  MEDITATION_EXPERIENCE_OPTIONS,
  MOBILITY_OPTIONS,
  NO_MOBILITY_LIMIT,
  NO_RESTRICTION,
  NO_SLEEP_CHALLENGE,
  OBSTACLE_OPTIONS,
  OTHER_RESTRICTION,
  PEAK_MOMENT_OPTIONS,
  PHYSICAL_ACTIVITY_OPTIONS,
  SESSION_DURATION_OPTIONS,
  SLEEP_CHALLENGE_OPTIONS,
  STRESS_LEVEL_OPTIONS,
  WORKOUT_ENVIRONMENT_OPTIONS,
  normalizeExclusiveSelection,
  normalizeProfile,
  normalizeRestrictionSelection,
  type UserProfile,
} from "@/lib/user-profile";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/Button";
import { FieldError, TextInput } from "@/components/ui/FormControls";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import { useIconHover } from "@animateicons/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
} from "@animateicons/react/lucide";
import "../auth.css";

/* ── Types ──────────────────────────────────────────────────── */
interface FormData {
  email: string;
  password: string;
  terms: boolean;
  firstName: string;
  age: string;
  mobilityNeeds: string[];
  physicalActivity: string;
  sessionDurationPref: string;
  workoutEnvironment: string[];
  dietType: string;
  dietaryRestrictions: string[];
  otherRestriction: string;
  objetivos: string[];
  stressLevel: string;
  /* Optional step 3 */
  energyLevel: string;
  peakMoment: string;
  sleepChallenges: string[];
  meditationExperience: string;
  emotionalNeeds: string[];
  contentInterests: string[];
  lifestyleTags: string[];
  cookingTimePref: string;
  obstaculos: string[];
}

const INITIAL: FormData = {
  email: "",
  password: "",
  terms: false,
  firstName: "",
  age: "",
  mobilityNeeds: [],
  physicalActivity: "",
  sessionDurationPref: "",
  workoutEnvironment: [],
  dietType: "",
  dietaryRestrictions: [],
  otherRestriction: "",
  objetivos: [],
  stressLevel: "",
  energyLevel: "",
  peakMoment: "",
  sleepChallenges: [],
  meditationExperience: "",
  emotionalNeeds: [],
  contentInterests: [],
  lifestyleTags: [],
  cookingTimePref: "",
  obstaculos: [],
};

const TOTAL_STEPS = 4;
const MAX_GOALS = 3;
const MAX_LIFESTYLE_TAGS = 2;

/* ── Firebase error → Spanish ──────────────────────────────── */
function mapError(code: string): string {
  const map: Record<string, string> = {
    "auth/email-already-in-use":
      "Ya existe una cuenta registrada con este correo.",
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.",
    "auth/network-request-failed":
      "Sin conexión. Revisa tu conexión a internet.",
  };
  return map[code] ?? "Ocurrió un error inesperado. Inténtalo de nuevo.";
}

/* ── Array helpers ─────────────────────────────────────────── */
function toggleArr(arr: string[], val: string, maxItems?: number): string[] {
  if (arr.includes(val)) return arr.filter((v) => v !== val);
  if (maxItems && arr.length >= maxItems) return arr;
  return [...arr, val];
}

function toggleExclusiveArr(
  arr: string[],
  val: string,
  exclusiveVal: string,
): string[] {
  if (val === exclusiveVal) {
    return arr.includes(exclusiveVal) ? [] : [exclusiveVal];
  }
  return toggleArr(
    arr.filter((item) => item !== exclusiveVal),
    val,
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
function RegisterForm({
  onOnboardingChange,
}: {
  onOnboardingChange: (active: boolean) => void;
}) {
  const backHover = useIconHover();
  const nextHover = useIconHover();
  const submitHover = useIconHover();
  const router = useRouter();
  const { loginAsDev } = useAuth();
  const [step, setStep] = useState(0); // 0..3
  const [data, setData] = useState<FormData>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [planPhase, setPlanPhase] = useState<"idle" | "creating" | "error">(
    "idle",
  );
  const [planError, setPlanError] = useState<string | null>(null);
  const [pendingAccount, setPendingAccount] = useState<{
    uid: string;
    profile: UserProfile;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const rightRef = useRef<HTMLDivElement>(null);
  const [unlockedSteps, setUnlockedSteps] = useState<Set<number>>(
    () => new Set(),
  );
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    atBottom: true,
  });

  /* ── Scroll affordance + progressive unlocking ────────────── */
  const syncScrollState = useCallback(() => {
    const el = rightRef.current;
    if (!el) return;

    const overflow = el.scrollHeight - el.clientHeight > 4;
    const atBottom =
      !overflow || el.scrollHeight - el.scrollTop - el.clientHeight <= 8;

    if (atBottom) {
      setUnlockedSteps((prev) => {
        if (prev.has(step)) return prev;
        const next = new Set(prev);
        next.add(step);
        return next;
      });
    }

    setScrollState((prev) =>
      prev.hasOverflow === overflow && prev.atBottom === atBottom
        ? prev
        : { hasOverflow: overflow, atBottom },
    );
  }, [step]);

  const scrollLocked = scrollState.hasOverflow && !unlockedSteps.has(step);
  const showScrollCue = scrollState.hasOverflow && !scrollState.atBottom;

  const scrollDown = useCallback(() => {
    const el = rightRef.current;
    if (!el) return;
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      top: Math.max(180, Math.round(el.clientHeight * 0.75)),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    const el = rightRef.current;
    if (!el) return;

    el.scrollTop = 0;
    const frame = requestAnimationFrame(syncScrollState);

    return () => cancelAnimationFrame(frame);
  }, [step, syncScrollState]);

  useEffect(() => {
    const el = rightRef.current;
    if (!el) return;

    syncScrollState();

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => syncScrollState())
        : null;
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);

    window.addEventListener("resize", syncScrollState);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncScrollState);
    };
  }, [step, syncScrollState]);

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
        const dietaryRestrictions = toggleExclusiveArr(
          d.dietaryRestrictions,
          value,
          NO_RESTRICTION,
        );
        return {
          ...d,
          dietaryRestrictions,
          otherRestriction: dietaryRestrictions.includes(OTHER_RESTRICTION)
            ? d.otherRestriction
            : "",
        };
      });
      clearError("dietaryRestrictions");
      clearError("otherRestriction");
    },
    [clearError],
  );

  /* ── Validation per step ──────────────────────────────────── */
  const validateStep = (targetStep: number): Record<string, string> => {
    const errs: Record<string, string> = {};

    if (targetStep === 0) {
      if (!isLocalDev()) {
        if (!data.email.trim()) errs.email = "Ingresa tu correo electrónico.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
          errs.email = "Revisa el formato de tu correo.";
        if (data.password.length < 8)
          errs.password = "Usa al menos 8 caracteres.";
      }
      if (!data.terms)
        errs.terms =
          "Para continuar, acepta los términos y la política de privacidad.";
    }

    if (targetStep === 1) {
      if (!data.firstName.trim()) errs.firstName = "Ingresa tu nombre.";
      if (!data.age) errs.age = "Ingresa tu edad.";
      else if (+data.age < 13 || +data.age > 120)
        errs.age = "Ingresa una edad entre 13 y 120 años.";
      const mobility = normalizeExclusiveSelection(
        data.mobilityNeeds,
        NO_MOBILITY_LIMIT,
      );
      if (mobility.length === 0)
        errs.mobilityNeeds = "Indícanos cómo adaptar tus rutinas.";
      if (!data.physicalActivity)
        errs.physicalActivity = "Selecciona tu nivel de actividad actual.";
      if (!data.sessionDurationPref)
        errs.sessionDurationPref = "Elige la duración ideal para tus sesiones.";
    }

    if (targetStep === 2) {
      if (!data.dietType) errs.dietType = "Selecciona tu tipo de alimentación.";
      const restrictions = normalizeRestrictionSelection(
        data.dietaryRestrictions,
      );
      if (restrictions.length === 0)
        errs.dietaryRestrictions =
          'Selecciona una opción o marca "Ninguna restricción".';
      else if (
        restrictions.includes(OTHER_RESTRICTION) &&
        !data.otherRestriction.trim()
      )
        errs.otherRestriction = "Cuéntanos cuál es tu restricción alimentaria.";
      if (data.objetivos.length === 0)
        errs.objetivos = "Elige al menos una meta para empezar.";
      if (!data.stressLevel)
        errs.stressLevel = "Indícanos cómo sueles sentir el estrés.";
    }

    // Step 3 is 100% optional
    return errs;
  };

  const next = () => {
    if (scrollLocked) return;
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

  const runPlanGeneration = useCallback(
    async (uid: string, profile: UserProfile, localOnly = false) => {
      setPlanPhase("creating");
      setPlanError(null);
      try {
        await generateAndPersistPlan({
          uid,
          profile,
          skipFirestoreWrite: localOnly,
        });
        router.replace("/mi-espacio");
      } catch (err) {
        console.error("[CrearCuenta] Error generando plan personalizado:", err);
        setPlanPhase("error");
        setPlanError(
          err instanceof Error && err.message
            ? err.message
            : "No pudimos generar tu plan personalizado. Revisa tu conexión e inténtalo de nuevo.",
        );
      }
    },
    [router],
  );

  /* ── Submit (supports skipping optional step 3) ───────────── */
  const submitRegistration = async (skipOptionalStep = false) => {
    const allErrors: Record<string, string> = {};
    let firstInvalidStep = -1;

    // Validate required steps 0..2
    for (let s = 0; s <= 2; s++) {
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
    onOnboardingChange(true);

    const buildProfilePayload = (): UserProfile => {
      const mobilityNeeds = normalizeExclusiveSelection(
        data.mobilityNeeds,
        NO_MOBILITY_LIMIT,
      );
      const dietaryRestrictions = normalizeRestrictionSelection(
        data.dietaryRestrictions,
      );
      const sleepChallenges = skipOptionalStep
        ? []
        : normalizeExclusiveSelection(data.sleepChallenges, NO_SLEEP_CHALLENGE);

      const legacyDisability = mobilityNeeds.includes(NO_MOBILITY_LIMIT)
        ? "No"
        : "Sí";
      const legacyDiet =
        data.dietType === "vegetarian" || data.dietType === "vegan"
          ? "Vegetariana"
          : "Omnívora";
      const legacyStress =
        data.stressLevel === "high"
          ? "Alto"
          : data.stressLevel === "low"
            ? "Bajo"
            : "Moderado";

      const rawPayload: UserProfile = {
        // In local dev mode the email is ignored: the profile always belongs
        // to the isolated "dev" user, never to the entered address.
        email: isLocalDev() ? (DEV_USER.email ?? "") : data.email.trim(),
        firstName: data.firstName.trim(),
        age: +data.age,
        mobilityNeeds,
        physicalActivity: data.physicalActivity,
        sessionDurationPref: data.sessionDurationPref,
        workoutEnvironment: data.workoutEnvironment,
        dietType: data.dietType,
        dietaryRestrictions,
        otherRestriction: dietaryRestrictions.includes(OTHER_RESTRICTION)
          ? data.otherRestriction.trim()
          : "",
        objetivos: data.objetivos,
        stressLevel: data.stressLevel,
        energyLevel: skipOptionalStep ? "" : data.energyLevel,
        peakMoment: skipOptionalStep ? "" : data.peakMoment,
        sleepChallenges,
        meditationExperience: skipOptionalStep ? "" : data.meditationExperience,
        emotionalNeeds: skipOptionalStep ? [] : data.emotionalNeeds,
        contentInterests: skipOptionalStep ? [] : data.contentInterests,
        lifestyleTags: skipOptionalStep ? [] : data.lifestyleTags,
        cookingTimePref: skipOptionalStep ? "" : data.cookingTimePref,
        obstaculos: skipOptionalStep ? [] : data.obstaculos,
        disability: legacyDisability,
        diet: legacyDiet,
        restrictions: dietaryRestrictions,
        stress: legacyStress,
        plan: "free",
        ...(isLocalDev()
          ? { preferences: { ...DEV_DEFAULT_PREFERENCES } }
          : {}),
      };

      return normalizeProfile(rawPayload);
    };

    try {
      // Local testing mode: never touch Firebase Authentication. The form
      // always signs in as the fixed "dev" user, using the selected onboarding
      // answers to build the local profile and personalized plan.
      if (isLocalDev()) {
        const profilePayload = buildProfilePayload();
        setPendingAccount({ uid: DEV_USER.uid, profile: profilePayload });
        loginAsDev(profilePayload);
        await runPlanGeneration(DEV_USER.uid, profilePayload, true);
        return;
      }

      await setPersistence(auth, browserLocalPersistence);
      const { user } = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );
      await updateProfile(user, {
        displayName: data.firstName.trim(),
      });

      const profilePayload = buildProfilePayload();

      await setDoc(doc(db, "users", user.uid), {
        ...profilePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setPendingAccount({ uid: user.uid, profile: profilePayload });
      await runPlanGeneration(user.uid, profilePayload);
    } catch (err) {
      onOnboardingChange(false);
      const code = (err as { code?: string }).code ?? "";
      setStep(0);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < TOTAL_STEPS - 1) return;
    if (scrollLocked) return;
    await submitRegistration(false);
  };

  /* ═══════════════════════════════════════════════════════
     STEP CONTENT
     ═══════════════════════════════════════════════════════ */
  const stepContent = [
    /* Step 0 — Credentials */
    <>
      <div className="reg-section-header">
        <h1 className="reg-title">Crea tu cuenta</h1>
        <p className="reg-subtitle">
          Empieza con tu correo y una contraseña. Luego te haremos unas
          preguntas breves para armar tu plan.
        </p>
      </div>
      <TextInput
        id="email"
        label="Correo electrónico"
        type="email"
        variant="floating"
        autoComplete="email"
        required
        value={data.email}
        onChange={(v) => set("email", v)}
        error={errors.email}
      />
      <TextInput
        id="password"
        label="Contraseña (mínimo 8 caracteres)"
        variant="floating"
        passwordToggle
        autoComplete="new-password"
        required
        value={data.password}
        onChange={(v) => set("password", v)}
        error={errors.password}
      />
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

    /* Step 1 — Essential: Starting point & body */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Tu punto de partida</h2>
        <p className="reg-subtitle">
          Usamos estos datos para adaptar la intensidad y seguridad de tus
          rutinas. Tu información se guarda de forma privada y segura.
        </p>
      </div>
      <div className="reg-row">
        <TextInput
          id="firstName"
          label="Nombre"
          type="text"
          variant="floating"
          autoComplete="given-name"
          required
          value={data.firstName}
          onChange={(v) => set("firstName", v)}
          error={errors.firstName}
        />
        <TextInput
          id="age"
          label="Edad"
          type="number"
          variant="floating"
          min={13}
          max={120}
          required
          value={data.age}
          onChange={(v) => set("age", v)}
          error={errors.age}
        />
      </div>

      <p className="reg-question">
        ¿Hay algo sobre tu movilidad o cuerpo que debamos considerar?
      </p>
      <div className="reg-choices reg-choices--grid">
        {MOBILITY_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="mobilityNeeds"
            id={`mob-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.mobilityNeeds.includes(opt.value)}
            onChange={() =>
              set(
                "mobilityNeeds",
                toggleExclusiveArr(
                  data.mobilityNeeds,
                  opt.value,
                  NO_MOBILITY_LIMIT,
                ),
              )
            }
          />
        ))}
      </div>
      <FieldError message={errors.mobilityNeeds} />

      <p className="reg-question">
        ¿Cuál es tu nivel de actividad física actual?
      </p>
      <div className="reg-choices">
        {PHYSICAL_ACTIVITY_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="physicalActivity"
            id={`pa-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.physicalActivity === opt.value}
            onChange={() => set("physicalActivity", opt.value)}
          />
        ))}
      </div>
      <FieldError message={errors.physicalActivity} />

      <p className="reg-question">
        ¿Cuántos minutos diarios podrías dedicarle a tu bienestar dentro de la
        app?
      </p>
      <div className="reg-choices inline">
        {SESSION_DURATION_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="sessionDurationPref"
            id={`dur-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.sessionDurationPref === opt.value}
            onChange={() => set("sessionDurationPref", opt.value)}
          />
        ))}
      </div>
      <FieldError message={errors.sessionDurationPref} />

      <p className="reg-question">
        ¿Dónde prefieres moverte?{" "}
        <span style={{ fontWeight: 400, opacity: 0.7 }}>(opcional)</span>
      </p>
      <div className="reg-choices inline">
        {WORKOUT_ENVIRONMENT_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="workoutEnvironment"
            id={`env-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.workoutEnvironment.includes(opt.value)}
            onChange={() =>
              set(
                "workoutEnvironment",
                toggleArr(data.workoutEnvironment, opt.value),
              )
            }
          />
        ))}
      </div>
    </>,

    /* Step 2 — Essential: Nutrition & core goals */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Alimentación y metas</h2>
        <p className="reg-subtitle">
          Cuidamos que tus planes de comidas y objetivos encajen con tu
          realidad.
        </p>
      </div>

      <p className="reg-question">¿Cómo es tu alimentación habitual?</p>
      <div className="reg-choices reg-choices--grid">
        {DIET_TYPE_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="dietType"
            id={`diet-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.dietType === opt.value}
            onChange={() => set("dietType", opt.value)}
          />
        ))}
      </div>
      <FieldError message={errors.dietType} />

      <p className="reg-question">
        ¿Tienes alguna restricción o alergia alimentaria?
      </p>
      <div className="reg-choices reg-choices--grid">
        {DIETARY_RESTRICTION_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="dietaryRestrictions"
            id={`rest-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.dietaryRestrictions.includes(opt.value)}
            onChange={() => toggleRestriction(opt.value)}
          />
        ))}
      </div>
      <FieldError message={errors.dietaryRestrictions} />
      {data.dietaryRestrictions.includes(OTHER_RESTRICTION) && (
        <>
          <input
            type="text"
            className="reg-other-input"
            placeholder="Especifica tu restricción o alergia..."
            value={data.otherRestriction}
            onChange={(e) => set("otherRestriction", e.target.value)}
          />
          <FieldError message={errors.otherRestriction} />
        </>
      )}

      <p className="reg-question">
        ¿Qué quieres priorizar ahora? (elige hasta {MAX_GOALS})
      </p>
      <div className="reg-choices reg-choices--grid">
        {GOAL_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="objetivos"
            id={`obj-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.objetivos.includes(opt.value)}
            onChange={() =>
              set("objetivos", toggleArr(data.objetivos, opt.value, MAX_GOALS))
            }
          />
        ))}
      </div>
      <FieldError message={errors.objetivos} />

      <p className="reg-question">
        ¿Cómo describirías tu nivel de estrés actual?
      </p>
      <div className="reg-choices inline">
        {STRESS_LEVEL_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="stressLevel"
            id={`stress-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.stressLevel === opt.value}
            onChange={() => set("stressLevel", opt.value)}
          />
        ))}
      </div>
      <FieldError message={errors.stressLevel} />
    </>,

    /* Step 3 — Optional: Fine-tune personalization */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Afina tu plan (opcional)</h2>
        <p className="reg-subtitle">
          Puedes responder solo lo que quieras u omitir este paso e ir directo a
          tu espacio. Podrás editar todo en tu perfil.
        </p>
      </div>

      <p className="reg-question">¿Cómo suele estar tu nivel de energía?</p>
      <div className="reg-choices inline">
        {ENERGY_LEVEL_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="energyLevel"
            id={`energy-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.energyLevel === opt.value}
            onChange={() => set("energyLevel", opt.value)}
          />
        ))}
      </div>

      <p className="reg-question">
        ¿En qué momento del día prefieres dedicar tiempo a tu rutina de
        bienestar en Vitalia?
      </p>
      <div className="reg-choices reg-choices--grid">
        {PEAK_MOMENT_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="peakMoment"
            id={`peak-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.peakMoment === opt.value}
            onChange={() => set("peakMoment", opt.value)}
          />
        ))}
      </div>

      <p className="reg-question">¿Cómo sientes tu descanso nocturno?</p>
      <div className="reg-choices reg-choices--grid">
        {SLEEP_CHALLENGE_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="sleepChallenges"
            id={`sleep-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.sleepChallenges.includes(opt.value)}
            onChange={() =>
              set(
                "sleepChallenges",
                toggleExclusiveArr(
                  data.sleepChallenges,
                  opt.value,
                  NO_SLEEP_CHALLENGE,
                ),
              )
            }
          />
        ))}
      </div>

      <p className="reg-question">¿Tienes experiencia con la meditación?</p>
      <div className="reg-choices inline">
        {MEDITATION_EXPERIENCE_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="meditationExperience"
            id={`med-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.meditationExperience === opt.value}
            onChange={() => set("meditationExperience", opt.value)}
          />
        ))}
      </div>

      <p className="reg-question">
        A nivel emocional, ¿qué es lo que más te ayudaría?
      </p>
      <div className="reg-choices reg-choices--grid">
        {EMOTIONAL_NEED_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="emotionalNeeds"
            id={`emo-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.emotionalNeeds.includes(opt.value)}
            onChange={() =>
              set("emotionalNeeds", toggleArr(data.emotionalNeeds, opt.value))
            }
          />
        ))}
      </div>

      <p className="reg-question">¿Sobre qué temas te interesa leer?</p>
      <div className="reg-choices reg-choices--grid">
        {CONTENT_INTEREST_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="contentInterests"
            id={`ci-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.contentInterests.includes(opt.value)}
            onChange={() =>
              set(
                "contentInterests",
                toggleArr(data.contentInterests, opt.value),
              )
            }
          />
        ))}
      </div>

      <p className="reg-question">
        ¿Qué tiempo prefieres dedicar a preparar comidas?
      </p>
      <div className="reg-choices inline">
        {COOKING_TIME_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="radio"
            name="cookingTimePref"
            id={`cook-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.cookingTimePref === opt.value}
            onChange={() => set("cookingTimePref", opt.value)}
          />
        ))}
      </div>

      <p className="reg-question">
        ¿Qué estilo de vida te representa más? (hasta {MAX_LIFESTYLE_TAGS})
      </p>
      <div className="reg-choices reg-choices--grid">
        {LIFESTYLE_TAG_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="lifestyleTags"
            id={`ls-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.lifestyleTags.includes(opt.value)}
            onChange={() =>
              set(
                "lifestyleTags",
                toggleArr(data.lifestyleTags, opt.value, MAX_LIFESTYLE_TAGS),
              )
            }
          />
        ))}
      </div>

      <p className="reg-question">
        ¿Qué suele dificultar que mantengas una rutina de autocuidado?
      </p>
      <div className="reg-choices reg-choices--grid">
        {OBSTACLE_OPTIONS.map((opt) => (
          <Choice
            key={opt.value}
            type="checkbox"
            name="obstaculos"
            id={`obs-${opt.value}`}
            value={opt.value}
            label={opt.label}
            checked={data.obstaculos.includes(opt.value)}
            onChange={() =>
              set("obstaculos", toggleArr(data.obstaculos, opt.value))
            }
          />
        ))}
      </div>
    </>,
  ];

  /* ── Render ──────────────────────────────────────────────── */
  if (planPhase !== "idle") {
    return (
      <main className="auth-page">
        <div
          className="auth-card auth-card--wide"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px 32px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              maxWidth: 440,
              display: "grid",
              gap: 16,
              justifyItems: "center",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/favicons/vitalia-favicon.svg"
              alt=""
              aria-hidden
              className={planPhase === "creating" ? "loader-logo" : undefined}
              style={{ width: 52, height: 52 }}
            />
            {planPhase === "creating" ? (
              <>
                <h1 className="reg-title" style={{ margin: 0 }}>
                  Creando tu plan personalizado…
                </h1>
                <p className="reg-subtitle" style={{ margin: 0 }}>
                  Estamos seleccionando tus 4 rutinas, 4 meditaciones, 4 planes
                  de alimentación y 4 lecturas según tus respuestas.
                </p>
              </>
            ) : (
              <>
                <h1 className="reg-title" style={{ margin: 0 }}>
                  No pudimos completar tu plan
                </h1>
                <p className="reg-subtitle" style={{ margin: 0 }}>
                  {planError ??
                    "Ocurrió un problema al generar tus recomendaciones. Tu cuenta ya está guardada; intenta nuevamente."}
                </p>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    flexWrap: "wrap",
                    justifyContent: "center",
                    marginTop: 8,
                  }}
                >
                  <Button
                    type="button"
                    variant="primary"
                    shape="rounded"
                    onClick={() => {
                      if (pendingAccount) {
                        void runPlanGeneration(
                          pendingAccount.uid,
                          pendingAccount.profile,
                        );
                      }
                    }}
                  >
                    Reintentar
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-card auth-card--wide">
        {/* ── Left panel ────────────────────────────────────── */}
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

        {/* ── Right panel ───────────────────────────────────── */}
        <section className="auth-right" aria-label="Formulario de registro">
          <div className="auth-right-header">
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
              {step === TOTAL_STEPS - 1 ? " · Opcional" : ""}
            </p>
          </div>

          <form
            id="registerForm"
            onSubmit={handleSubmit}
            noValidate
            className="auth-right-form"
          >
            <div
              className={`auth-right-scroll-wrap${showScrollCue ? " has-scroll-cue" : ""}`}
            >
              <div
                className="auth-right-scroll-area"
                ref={rightRef}
                tabIndex={0}
                role="region"
                aria-label={`Contenido del paso ${step + 1} de ${TOTAL_STEPS}`}
                aria-describedby={
                  scrollLocked ? "reg-scroll-lock-hint" : undefined
                }
                onScroll={syncScrollState}
              >
                <div className="auth-step-content">{stepContent[step]}</div>
              </div>

              <div className="auth-scroll-fade" aria-hidden="true" />
              <button
                type="button"
                className="auth-scroll-cue"
                onClick={scrollDown}
                tabIndex={showScrollCue ? 0 : -1}
                aria-hidden={!showScrollCue}
                aria-label="Desplazarse hacia abajo para ver más contenido"
              >
                <ChevronDownIcon size={16} aria-hidden />
              </button>
            </div>

            <div className="auth-right-footer">
              <FieldError message={errors.form} className="auth-form-error" />
              <div
                id="reg-scroll-lock-hint"
                className={`reg-scroll-lock${scrollLocked ? " is-visible" : ""}`}
                aria-hidden={!scrollLocked}
              >
                <ChevronDownIcon size={14} aria-hidden />
                Desplázate hasta el final para continuar
              </div>
              <span className="auth-sr-only" role="status" aria-live="polite">
                {scrollLocked
                  ? "Desplázate hasta el final del contenido para continuar."
                  : scrollState.hasOverflow
                    ? "Ya puedes continuar."
                    : ""}
              </span>
              <nav
                className={`reg-nav${step === TOTAL_STEPS - 1 ? " reg-nav--triple" : ""}`}
                aria-label="Navegación del formulario"
              >
                {step > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    shape="rounded"
                    onClick={prev}
                    disabled={loading}
                    {...backHover.triggerProps}
                  >
                    <ArrowLeftIcon ref={backHover.ref} size={16} aria-hidden />{" "}
                    Atrás
                  </Button>
                )}
                {step < TOTAL_STEPS - 1 ? (
                  <Button
                    type="button"
                    variant="primary"
                    shape="rounded"
                    onClick={next}
                    disabled={scrollLocked}
                    title={
                      scrollLocked
                        ? "Desplázate hasta el final para continuar"
                        : undefined
                    }
                    {...nextHover.triggerProps}
                  >
                    Continuar{" "}
                    <ArrowRightIcon ref={nextHover.ref} size={16} aria-hidden />
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      shape="rounded"
                      disabled={loading}
                      onClick={() => void submitRegistration(true)}
                    >
                      Omitir y crear plan
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      shape="rounded"
                      loading={loading}
                      loadingText="Creando perfil..."
                      disabled={scrollLocked}
                      title={
                        scrollLocked
                          ? "Desplázate hasta el final para continuar"
                          : undefined
                      }
                      {...submitHover.triggerProps}
                    >
                      <CheckIcon ref={submitHover.ref} size={16} aria-hidden />{" "}
                      Crear perfil
                    </Button>
                  </>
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
        <Button
          type="button"
          variant="primary"
          shape="rounded"
          onClick={() => {
            loginAsDev();
            router.push("/mi-espacio");
          }}
          className="auth-dev-btn"
        >
          ⚡ Omitir registro y entrar como Dev (Modo Local)
        </Button>
      )}
    </main>
  );
}

/* ── Page export ──────────────────────────────────────────── */
export default function CrearCuentaClient() {
  const [isOnboarding, setIsOnboarding] = useState(false);
  return (
    <AuthGuard redirectIfAuthenticated disableRedirect={isOnboarding}>
      <RegisterForm onOnboardingChange={setIsOnboarding} />
    </AuthGuard>
  );
}

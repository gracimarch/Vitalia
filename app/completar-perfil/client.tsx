"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sanitizeRedirectPath, useAuth } from "@/lib/auth-context";
import { generateAndPersistPlan } from "@/lib/plan-service";
import {
  CONTENT_INTEREST_OPTIONS,
  COOKING_TIME_OPTIONS,
  DIETARY_RESTRICTION_OPTIONS,
  DIET_TYPE_OPTIONS,
  EMOTIONAL_NEED_OPTIONS,
  ENERGY_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  LEGAL_PRIVACY_VERSION,
  LEGAL_TERMS_VERSION,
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
import { Button } from "@/components/ui/Button";
import { FieldError, TextInput } from "@/components/ui/FormControls";
import { SpringCheckIndicator, SpringRadioIndicator } from "@/components/ui/SpringCheck";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import { useIconHover } from "@animateicons/react";
import { ArrowLeftIcon } from "@animateicons/react/lucide/arrow-left-icon";
import { ArrowRightIcon } from "@animateicons/react/lucide/arrow-right-icon";
import { CheckIcon } from "@animateicons/react/lucide/check-icon";
import { ChevronDownIcon } from "@animateicons/react/lucide/chevron-down-icon";
import "../auth.css";

interface FormData {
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

const TOTAL_STEPS = 3;
const MAX_GOALS = 3;
const MAX_LIFESTYLE_TAGS = 2;

function toggleArr(arr: string[], val: string, maxItems?: number): string[] {
  if (arr.includes(val)) return arr.filter((v) => v !== val);
  if (maxItems && arr.length >= maxItems) return arr;
  return [...arr, val];
}

function toggleExclusiveArr(
  arr: string[],
  val: string,
  exclusiveValue: string,
): string[] {
  if (val === exclusiveValue) {
    return arr.includes(exclusiveValue) ? [] : [exclusiveValue];
  }
  const withoutExclusive = arr.filter((v) => v !== exclusiveValue);
  return withoutExclusive.includes(val)
    ? withoutExclusive.filter((v) => v !== val)
    : [...withoutExclusive, val];
}

function getSafeRedirectTarget(): string {
  if (typeof window === "undefined") return "/mi-espacio";
  const raw = new URLSearchParams(window.location.search).get("redirect");
  return sanitizeRedirectPath(raw, "/mi-espacio");
}

function Choice({
  type,
  name,
  id,
  value,
  label,
  description,
  checked,
  onChange,
}: {
  type: "radio" | "checkbox";
  name: string;
  id: string;
  value: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: () => void;
}) {
  const isCheckbox = type === "checkbox";
  return (
    <label className={`reg-choice${isCheckbox ? " reg-choice--checkbox" : " reg-choice--radio"}`} htmlFor={id}>
      <input
        type={type}
        id={id}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="reg-choice-native-input"
      />
      {isCheckbox ? (
        <SpringCheckIndicator
          checked={checked}
          boxSize={18}
          boxRadius={5}
          className="reg-choice-indicator"
        />
      ) : (
        <SpringRadioIndicator
          checked={checked}
          boxSize={18}
          className="reg-choice-indicator"
        />
      )}
      <span className="reg-choice-body">
        <span className={description ? "reg-choice-label" : undefined}>
          {label}
        </span>
        {description ? (
          <span className="reg-choice-desc">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

export default function CompletarPerfilClient() {
  const router = useRouter();
  const { user, emailVerified, hasProfile, loading: authLoading, logout, markProfileCompleted } =
    useAuth();

  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [planPhase, setPlanPhase] = useState<"idle" | "creating" | "error">("idle");
  const [planError, setPlanError] = useState<string | null>(null);
  const [pendingAccount, setPendingAccount] = useState<{
    uid: string;
    profile: UserProfile;
  } | null>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const prefilledNameRef = useRef(false);
  const [unlockedSteps, setUnlockedSteps] = useState<Set<number>>(
    () => new Set(),
  );
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    atBottom: true,
  });

  const backHover = useIconHover();
  const nextHover = useIconHover();
  const submitHover = useIconHover();

  // Route protection for onboarding
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/iniciar-sesion");
      return;
    }
    if (!emailVerified) {
      router.replace("/verificar-correo");
      return;
    }
    if (hasProfile === true && planPhase === "idle" && !loading) {
      router.replace(getSafeRedirectTarget());
    }
  }, [authLoading, user, emailVerified, hasProfile, planPhase, loading, router]);

  // Pre-fill firstName from Google / Firebase displayName once
  useEffect(() => {
    if (prefilledNameRef.current || !user?.displayName) return;
    const first = user.displayName.trim().split(/\s+/)[0] ?? "";
    if (first) {
      prefilledNameRef.current = true;
      queueMicrotask(() => {
        setData((prev) => (prev.firstName ? prev : { ...prev, firstName: first }));
      });
    }
  }, [user?.displayName]);

  /* ── Scroll affordance + progressive unlocking ────────────── */
  // Restores the scroll cue/fade/lock that onboarding had before it was split
  // out of the registration form. Each step must be read to the end before it
  // can be submitted, and the fade + chevron signal that more content follows.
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

  const validateStep = (targetStep: number): Record<string, string> => {
    const errs: Record<string, string> = {};

    if (targetStep === 0) {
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
        errs.sessionDurationPref =
          "Elige la duración ideal para tus sesiones.";
    }

    if (targetStep === 1) {
      if (!data.dietType)
        errs.dietType = "Selecciona tu tipo de alimentación.";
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
    async (uid: string, profile: UserProfile) => {
      setPlanPhase("creating");
      setPlanError(null);
      try {
        await generateAndPersistPlan({ uid, profile });
        markProfileCompleted();
        router.replace(getSafeRedirectTarget());
      } catch (err) {
        console.error("[CompletarPerfil] Error generando plan personalizado:", err);
        setPlanPhase("error");
        setPlanError(
          err instanceof Error && err.message
            ? err.message
            : "No pudimos generar tu plan personalizado. Revisa tu conexión e inténtalo de nuevo.",
        );
      }
    },
    [markProfileCompleted, router],
  );

  const submitProfile = async (skipOptionalStep = false) => {
    if (!user) return;
    const allErrors: Record<string, string> = {};
    let firstInvalidStep = -1;

    for (let s = 0; s <= 1; s++) {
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
      if (data.firstName.trim() && user.displayName !== data.firstName.trim()) {
        await updateProfile(user, {
          displayName: data.firstName.trim(),
        });
      }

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
        email: (user.email ?? "").trim(),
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
        termsAccepted: true,
        termsVersion: LEGAL_TERMS_VERSION,
        privacyVersion: LEGAL_PRIVACY_VERSION,
        authProvider: user.providerData?.[0]?.providerId ?? "password",
      };

      const profilePayload = normalizeProfile(rawPayload);
      const isNewProfile = hasProfile !== true;

      // Merge so returning users never lose fields owned by other features
      // (plan, legal metadata) if they ever re-submit the questionnaire.
      await setDoc(
        doc(db, "users", user.uid),
        {
          ...profilePayload,
          termsAccepted: true,
          termsAcceptedAt: serverTimestamp(),
          termsVersion: LEGAL_TERMS_VERSION,
          privacyVersion: LEGAL_PRIVACY_VERSION,
          authProvider: user.providerData?.[0]?.providerId ?? "password",
          ...(isNewProfile ? { createdAt: serverTimestamp() } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      setPendingAccount({ uid: user.uid, profile: profilePayload });
      await runPlanGeneration(user.uid, profilePayload);
    } catch (err) {
      console.error("[CompletarPerfil] Error guardando perfil:", err);
      setErrors({
        form: "No pudimos guardar tu perfil en este momento. Revisa tu conexión e inténtalo de nuevo.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < TOTAL_STEPS - 1) return;
    if (scrollLocked) return;
    await submitProfile(false);
  };

  if (authLoading || !user || !emailVerified || hasProfile === null || (hasProfile === true && planPhase === "idle" && !loading)) {
    return (
      <div className="loader-container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/favicons/vitalia-favicon.svg"
          alt=""
          aria-hidden
          className="loader-logo"
        />
      </div>
    );
  }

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
          <div style={{ maxWidth: 440, display: "grid", gap: 16, justifyItems: "center" }}>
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
                  Estamos seleccionando tus 4 rutinas, 4 meditaciones, 4 planes de
                  alimentación y 4 lecturas según tus respuestas.
                </p>
              </>
            ) : (
              <>
                <h1 className="reg-title" style={{ margin: 0 }}>
                  No pudimos completar tu plan
                </h1>
                <p className="reg-subtitle" style={{ margin: 0 }}>
                  {planError ??
                    "Ocurrió un problema al generar tus recomendaciones. Tu perfil ya está guardado; intenta nuevamente."}
                </p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 8 }}>
                  <Button
                    type="button"
                    variant="primary"
                    shape="rounded"
                    onClick={() => {
                      if (pendingAccount) {
                        void runPlanGeneration(pendingAccount.uid, pendingAccount.profile);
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

  const stepContent = [
    /* Step 0 — Essential: Personal & Movement */
    <>
      <div className="reg-section-header">
        <h1 className="reg-title">Tu punto de partida</h1>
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
        ¿Cuánto tiempo realista tienes por sesión?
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

    /* Step 1 — Essential: Nutrition & core goals */
    <>
      <div className="reg-section-header">
        <h2 className="reg-title">Alimentación y metas</h2>
        <p className="reg-subtitle">
          Cuidamos que tus planes de comidas y objetivos encajen con tu realidad.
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

      <p className="reg-question">¿Cómo describirías tu nivel de estrés actual?</p>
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

    /* Step 2 — Optional: Fine-tune personalization */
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

      <p className="reg-question">¿En qué momento del día prefieres cuidarte?</p>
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

      <p className="reg-question">¿Qué te ayudaría más en lo emocional?</p>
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
            description={opt.description}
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
        ¿Qué suele dificultar que mantengas una rutina?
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

  return (
    <main className="auth-page">
      <div className="auth-card auth-card--wide">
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
              Último paso:
              <br />
              <em>Tu plan, a tu ritmo</em>
            </h2>
          </div>
        </aside>

        <section className="auth-right" aria-label="Cuestionario de perfil">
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
            id="onboardingForm"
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
                aria-label="Navegación del cuestionario"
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
                    <ArrowLeftIcon ref={backHover.ref} size={16} aria-hidden /> Atrás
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
                    Continuar <ArrowRightIcon ref={nextHover.ref} size={16} aria-hidden />
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      shape="rounded"
                      disabled={loading}
                      onClick={() => void submitProfile(true)}
                    >
                      Omitir y crear plan
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      shape="rounded"
                      loading={loading}
                      loadingText="Creando plan..."
                      disabled={scrollLocked}
                      title={
                        scrollLocked
                          ? "Desplázate hasta el final para continuar"
                          : undefined
                      }
                      {...submitHover.triggerProps}
                    >
                      <CheckIcon ref={submitHover.ref} size={16} aria-hidden /> Crear plan
                    </Button>
                  </>
                )}
              </nav>

              <p className="reg-login-row">
                Conectado como <strong>{user.email}</strong> ·{" "}
                <button
                  type="button"
                  className="auth-text-btn"
                  onClick={() => void logout().then(() => router.replace("/iniciar-sesion"))}
                >
                  Cambiar cuenta
                </button>
              </p>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

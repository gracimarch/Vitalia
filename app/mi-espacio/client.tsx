"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useIconHover } from "@animateicons/react";
import { doc, getDoc } from "firebase/firestore";
import { BookOpenIcon } from "@animateicons/react/lucide/book-open-icon";
import { ChartColumnIcon } from "@animateicons/react/lucide/chart-column-icon";
import { ChevronRightIcon } from "@animateicons/react/lucide/chevron-right-icon";
import { CompassIcon } from "@animateicons/react/lucide/compass-icon";
import { DumbbellIcon } from "@animateicons/react/lucide/dumbbell-icon";
import { LayoutGridIcon } from "@animateicons/react/lucide/layout-grid-icon";
import { SparklesIcon } from "@animateicons/react/lucide/sparkles-icon";
import { StarIcon } from "@animateicons/react/lucide/star-icon";
import { UtensilsIcon } from "@animateicons/react/lucide/utensils-icon";
import "@/components/ui/FilterPills.css";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ToggleSelection } from "@/components/ui/ToggleSelection";
import { LayoutHighlight, PANEL_MOTION, PANEL_TRANSITION } from "@/components/ui/motion-primitives";

import { db } from "@/lib/firebase";
import { DEV_USER, isLocalDev, useAuth } from "@/lib/auth-context";
import {
  createDevProfile,
  readDevProfile,
} from "@/lib/local-dev";
import {
  generateAndPersistPlan,
  shouldRegeneratePlan,
} from "@/lib/plan-service";
import {
  getLocalEngagementSnapshot,
  recordMoodInFirestore,
  syncUserEngagement,
} from "@/lib/progress-service";
import {
  checkAndRecordVisit,
  getLocalDateKey,
  getProgress,
  markActiveDay,
} from "@/lib/progress";
import AuthGuard from "@/components/auth/AuthGuard";
import MoodCheckIn from "@/components/mi-espacio/MoodCheckIn";
import TodayBento from "@/components/mi-espacio/TodayBento";
import ResourceCard from "@/components/mi-espacio/ResourceCard";
import InlineAudioPlayer from "@/components/mi-espacio/InlineAudioPlayer";
import ProgressView from "@/components/mi-espacio/ProgressView";
import { formatRoutineLevel } from "@/lib/content-helpers";
import {
  buildPersonalizedChecklist,
  getDailyPick,
  getMinutesFromDuration,
  getTimeGreeting,
} from "@/components/mi-espacio/helpers";
import {
  clearMiEspacioReturn,
  readMiEspacioReturn,
  writeMiEspacioReturn,
} from "@/lib/mi-espacio-return";
import type {
  ChecklistItem,
  DietaItem,
  EspacioTab,
  LecturaItem,
  MeditacionItem,
  MoodValue,
  PlanFilter,
  RutinaItem,
  ScoreData,
  ScoreState,
  UserProfileData,
} from "@/components/mi-espacio/types";
import "./espacio.css";

interface GlobalRecipe {
  id: string;
  name?: string;
  title?: string;
  time?: string;
}

interface DashboardProps {
  rutinas: RutinaItem[];
  dietas: DietaItem[];
  meditaciones: MeditacionItem[];
  lecturas: LecturaItem[];
  recetas: GlobalRecipe[];
}

const PLAN_FILTERS: {
  id: PlanFilter;
  label: string;
  icon?: typeof DumbbellIcon;
  gradient: string;
  accentColor: string;
  rgb: string;
  shadowColor: string;
  glowColor: string;
  glowHover: string;
}[] = [
  {
    id: "todo",
    label: "Todo",
    gradient: "linear-gradient(135deg, #B571DE 0%, #80CACD 100%)",
    accentColor: "#B571DE",
    rgb: "181, 113, 222",
    shadowColor: "rgba(181, 113, 222, 0.35)",
    glowColor: "rgba(181, 113, 222, 0.18)",
    glowHover: "rgba(181, 113, 222, 0.35)",
  },
  {
    id: "rutinas",
    label: "Rutinas",
    icon: DumbbellIcon,
    gradient: "linear-gradient(135deg, #c79ef0 0%, #8b50c7 100%)",
    accentColor: "#6d38aa",
    rgb: "123, 70, 184",
    shadowColor: "rgba(123, 70, 184, 0.28)",
    glowColor: "rgba(123, 70, 184, 0.16)",
    glowHover: "rgba(123, 70, 184, 0.3)",
  },
  {
    id: "meditacion",
    label: "Meditaciones",
    icon: SparklesIcon,
    gradient: "linear-gradient(135deg, #74c7ca 0%, #3ca6ac 55%, #27858c 100%)",
    accentColor: "#27858c",
    rgb: "43, 158, 167",
    shadowColor: "rgba(43, 158, 167, 0.28)",
    glowColor: "rgba(43, 158, 167, 0.16)",
    glowHover: "rgba(43, 158, 167, 0.3)",
  },
  {
    id: "dietas",
    label: "Alimentación",
    icon: UtensilsIcon,
    gradient: "linear-gradient(135deg, #f6b17a 0%, #e07255 100%)",
    accentColor: "#b84c32",
    rgb: "218, 123, 100",
    shadowColor: "rgba(218, 123, 100, 0.28)",
    glowColor: "rgba(218, 123, 100, 0.16)",
    glowHover: "rgba(218, 123, 100, 0.3)",
  },
  {
    id: "lecturas",
    label: "Lecturas",
    icon: BookOpenIcon,
    gradient: "var(--indigo-gradient)",
    accentColor: "var(--indigo)",
    rgb: "var(--indigo-rgb)",
    shadowColor: "var(--indigo-shadow)",
    glowColor: "var(--indigo-glow)",
    glowHover: "var(--indigo-glow-hover)",
  },
];

function PlanFilterPill({
  filter,
  isActive,
  onSelect,
}: {
  filter: (typeof PLAN_FILTERS)[number];
  isActive: boolean;
  onSelect: () => void;
}) {
  const Icon = filter.icon;
  const pillHover = useIconHover();

  return (
    <button
      type="button"
      aria-pressed={isActive}
      className={`category-pill ${!Icon ? "all-pill" : ""} ${isActive ? "active" : ""}`.trim()}
      onClick={onSelect}
      style={
        {
          "--pill-gradient": filter.gradient,
          "--pill-accent": filter.accentColor,
          "--pill-rgb": filter.rgb,
          "--pill-shadow": filter.shadowColor,
          "--pill-glow": filter.glowColor,
          "--pill-glow-hover": filter.glowHover,
        } as React.CSSProperties
      }
      {...(Icon ? pillHover.triggerProps : {})}
    >
      <AnimatePresence initial={false}>
        {isActive ? (
          <LayoutHighlight layoutId="plan-filter-active" className="category-pill-active" />
        ) : null}
      </AnimatePresence>
      {Icon && (
        <div className="pill-icon" aria-hidden="true">
          <Icon ref={pillHover.ref} size={15} />
        </div>
      )}
      <span className="pill-text">{filter.label}</span>
    </button>
  );
}

function resolveTabFromParam(t: string | null): {
  tab: EspacioTab;
  filter: PlanFilter;
} {
  if (t === "progreso") return { tab: "progreso", filter: "todo" };
  if (t === "rutinas" || t === "ejercicios")
    return { tab: "plan", filter: "rutinas" };
  if (t === "meditacion" || t === "meditaciones")
    return { tab: "plan", filter: "meditacion" };
  if (t === "dietas" || t === "alimentaciones")
    return { tab: "plan", filter: "dietas" };
  if (t === "lecturas") return { tab: "plan", filter: "lecturas" };
  if (t === "plan") return { tab: "plan", filter: "todo" };
  return { tab: "hoy", filter: "todo" };
}

function Dashboard({
  rutinas,
  dietas,
  meditaciones,
  lecturas,
  recetas,
}: DashboardProps) {
  const { user } = useAuth();
  const reduce = useReducedMotion() ?? false;
  const rutinasLinkHover = useIconHover();
  const meditacionesLinkHover = useIconHover();
  const dietasLinkHover = useIconHover();
  const blogLinkHover = useIconHover();
  const searchParams = useSearchParams();

  const initialNav = resolveTabFromParam(searchParams.get("tab"));
  const [activeTab, setActiveTab] = useState<EspacioTab>(initialNav.tab);
  const [planFilter, setPlanFilter] = useState<PlanFilter>(initialNav.filter);

  // ── Return-to-Mi-Espacio context ──────────────────────────────────────
  // Keep the current view in a ref so link clicks and unmounts can snapshot
  // exactly what the user was looking at before opening a resource.
  const returnStateRef = useRef({ tab: activeTab, filter: planFilter });
  const pendingScrollRestore = useRef<number | null>(null);
  const [restoreNonce, forceRestore] = useState(0);

  useEffect(() => {
    returnStateRef.current = { tab: activeTab, filter: planFilter };
  }, [activeTab, planFilter]);

  const persistReturnState = useCallback(() => {
    writeMiEspacioReturn({
      ...returnStateRef.current,
      scrollY: window.scrollY,
    });
  }, []);

  // Capture any in-app navigation out of Mi Espacio (resource cards, hero
  // actions, header/footer links) before the route changes.
  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        if (url.pathname === "/mi-espacio") return;

        persistReturnState();
      } catch {
        /* ignore malformed URLs */
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, [persistReturnState]);

  // Safety net for programmatic navigation or history navigation.
  useEffect(() => {
    return () => persistReturnState();
  }, [persistReturnState]);

  // Restore tab, filter and scroll when returning from another screen.
  useEffect(() => {
    let cancelled = false;

    // Defer so the initial client render matches the server markup, then
    // hydrate the return snapshot without a synchronous setState-in-effect.
    queueMicrotask(() => {
      if (cancelled) return;

      const saved = readMiEspacioReturn();
      if (!saved) return;

      pendingScrollRestore.current = saved.scrollY;
      setActiveTab(saved.tab);
      setPlanFilter(saved.filter);
      // Ensure the scroll effect runs even when tab/filter are unchanged.
      forceRestore((value) => value + 1);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void restoreNonce;
    const target = pendingScrollRestore.current;
    if (target == null) return;

    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const applyScroll = () => {
      if (cancelled) return;

      window.scrollTo(0, target);
      attempts += 1;

      const reachedTarget = Math.abs(window.scrollY - target) <= 2;
      if (!reachedTarget && attempts < 16) {
        timer = setTimeout(applyScroll, 60);
        return;
      }

      root.style.scrollBehavior = previousScrollBehavior;
      pendingScrollRestore.current = null;
      clearMiEspacioReturn();
    };

    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(applyScroll),
    );

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (timer) clearTimeout(timer);
      root.style.scrollBehavior = previousScrollBehavior;
    };
  }, [activeTab, planFilter, restoreNonce]);

  // Keep the URL in sync (without a navigation/reload) so the browser history
  // entry also remembers the exact tab and filter.
  useEffect(() => {
    const tabParam =
      activeTab === "plan"
        ? planFilter === "todo"
          ? "plan"
          : planFilter
        : activeTab;

    const url = new URL(window.location.href);
    if (tabParam === "hoy") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", tabParam);
    }

    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [activeTab, planFilter]);

  // Personalization & scores
  const [scoreState, setScoreState] = useState<ScoreState>("loading");
  const [generating, setGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [scoreMeta, setScoreMeta] = useState<ScoreData | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [recLecturas, setRecLecturas] = useState<LecturaItem[]>([]);
  const [recRutinas, setRecRutinas] = useState<RutinaItem[]>([]);
  const [recMeditaciones, setRecMeditaciones] = useState<MeditacionItem[]>([]);
  const [recDietas, setRecDietas] = useState<DietaItem[]>([]);

  // Daily local storage keys (using local date)
  const localDayKey = getLocalDateKey();
  const checklistKey = `vitalia-checklist-v2-${localDayKey}`;
  const moodKey = `vitalia-mood-${localDayKey}`;
  const gratitudeKey = `vitalia-grat-${localDayKey}`;

  // Daily interactive state. Always start with server-safe defaults so the
  // initial client render matches the SSR output, then hydrate from
  // localStorage in an effect. Reading localStorage during the initial render
  // produces different markup on the server and the client (hydration error).
  const [mood, setMood] = useState<MoodValue | null>(null);
  const [gratitude, setGratitude] = useState("");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [isReturningAfterPause, setIsReturningAfterPause] = useState(false);

  useEffect(() => {
    // Defer to a microtask so we never write state during the hydration render.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      try {
        const savedMood = localStorage.getItem(moodKey) as MoodValue | null;
        setMood(savedMood);

        const savedGratitude = localStorage.getItem(gratitudeKey);
        setGratitude(savedGratitude ?? "");

        const savedChecklist = localStorage.getItem(checklistKey);
        const parsedChecklist = savedChecklist
          ? JSON.parse(savedChecklist)
          : [];
        setCheckedIds(Array.isArray(parsedChecklist) ? parsedChecklist : []);
      } catch {
        /* ignore unavailable storage */
      }

      setIsReturningAfterPause(checkAndRecordVisit().isReturningAfterPause);
    });

    return () => {
      cancelled = true;
    };
  }, [moodKey, gratitudeKey, checklistKey]);

  // Real progress state
  const [progress, setProgress] = useState({
    diasActivosList: [] as string[],
    sesionesTotales: 0,
    minutosTotales: 0,
  });

  const checklist: ChecklistItem[] = useMemo(() => {
    const base = buildPersonalizedChecklist(profile);
    return base.map((item) => ({
      ...item,
      checked: checkedIds.includes(item.id),
    }));
  }, [profile, checkedIds]);

  const handleToggleChecklist = (id: string) => {
    setCheckedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      if (!exists) markActiveDay();
      try {
        localStorage.setItem(checklistKey, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const handleMoodSelect = (value: MoodValue) => {
    setMood(value);
    try {
      localStorage.setItem(moodKey, value);
    } catch {
      /* ignore */
    }
    if (user) {
      void recordMoodInFirestore(user.uid, value);
    }
  };

  const handleGratitudeChange = (value: string) => {
    setGratitude(value);
    try {
      localStorage.setItem(gratitudeKey, value);
    } catch {
      /* ignore */
    }
  };

  const applyScoreToState = useCallback(
    (data: ScoreData) => {
      const mappedRutinas = (data.rutinas ?? [])
        .map((slug) => rutinas.find((r) => r.slug === slug))
        .filter((item): item is RutinaItem => Boolean(item))
        .slice(0, 4);

      const mappedMeditaciones = (data.meditaciones ?? [])
        .map((id) => meditaciones.find((m) => m.id === id))
        .filter((item): item is MeditacionItem => Boolean(item))
        .slice(0, 4);

      const mappedDietas = (data.planes_alimenticios ?? [])
        .map((slug) => dietas.find((d) => d.slug === slug))
        .filter((item): item is DietaItem => Boolean(item))
        .slice(0, 4);

      const mappedLecturas = (data.articulos ?? [])
        .map((slug) => lecturas.find((l) => l.slug === slug))
        .filter((item): item is LecturaItem => Boolean(item))
        .slice(0, 4);

      setRecRutinas(mappedRutinas);
      setRecMeditaciones(mappedMeditaciones);
      setRecDietas(mappedDietas);
      setRecLecturas(mappedLecturas);
      setScoreMeta(data);
      setPlanError(null);
      setScoreState("loaded");
    },
    [lecturas, rutinas, meditaciones, dietas],
  );

  // Load Firestore scores, user profile, and engagement; auto-generate if missing or stale
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const isDemoUser = isLocalDev() && user.uid === DEV_USER.uid;

    (async () => {
      setScoreState("loading");
      setPlanError(null);

      try {
        if (isDemoUser) {
          // Local dev mode is fully isolated: no Firestore reads/writes.
          // The dev profile comes from the local dev profile (seeded with the
          // fixed defaults), and the plan is generated without persistence.
          const resolvedProfile = readDevProfile() ?? createDevProfile();
          setProfile(resolvedProfile);
          setGenerating(true);
          const generated = await generateAndPersistPlan({
            uid: user.uid,
            profile: resolvedProfile,
            engagement: getLocalEngagementSnapshot(),
            rotationStep: 0,
            skipFirestoreWrite: true,
          });
          if (!cancelled) {
            applyScoreToState(generated);
          }
          return;
        }

        const [scoreSnap, userSnap, engagement] = await Promise.all([
          getDoc(doc(db, "scores", user.uid)),
          getDoc(doc(db, "users", user.uid)),
          syncUserEngagement(user.uid),
        ]);

        if (cancelled) return;

        let resolvedProfile: UserProfileData | null = null;
        if (userSnap.exists()) {
          resolvedProfile = userSnap.data() as UserProfileData;
          setProfile(resolvedProfile);
        }

        const existingScore = scoreSnap.exists()
          ? (scoreSnap.data() as ScoreData)
          : null;

        if (!shouldRegeneratePlan(existingScore, resolvedProfile)) {
          applyScoreToState(existingScore!);
          return;
        }

        setGenerating(true);
        const generated = await generateAndPersistPlan({
          uid: user.uid,
          profile: resolvedProfile,
          engagement,
          rotationStep: existingScore?.rotationStep ?? 0,
          skipFirestoreWrite: isDemoUser && !userSnap.exists(),
        });

        if (!cancelled) {
          applyScoreToState(generated);
        }
      } catch (err) {
        console.error("[Mi Espacio] Error loading/generating personalized plan:", err);
        if (!cancelled) {
          setPlanError(
            err instanceof Error && err.message
              ? err.message
              : "No pudimos cargar tu plan personalizado. Revisa tu conexión e inténtalo de nuevo.",
          );
          setScoreState("error");
        }
      } finally {
        if (!cancelled) {
          setGenerating(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, applyScoreToState]);

  // Load & sync progress from localStorage
  useEffect(() => {
    const syncProgress = () => {
      const p = getProgress();
      setProgress({
        diasActivosList: p.diasActivos,
        sesionesTotales: p.sesionesTotales,
        minutosTotales: p.minutosTotales,
      });
    };

    syncProgress();
    window.addEventListener("vitalia-progress-updated", syncProgress);
    return () =>
      window.removeEventListener("vitalia-progress-updated", syncProgress);
  }, []);

  // Generate or rotate recommendations via backend API & persist to Firestore
  const handleGenerateRecs = async () => {
    if (!user || generating) return;
    const isDemoUser = isLocalDev() && user.uid === DEV_USER.uid;
    setGenerating(true);
    setPlanError(null);
    if (scoreState === "error" || scoreState === "empty") {
      setScoreState("loading");
    }

    try {
      const nextStep = scoreState === "loaded" ? (scoreMeta?.rotationStep ?? 0) + 1 : 0;
      const generated = await generateAndPersistPlan({
        uid: user.uid,
        profile,
        rotationStep: nextStep,
        skipFirestoreWrite: isDemoUser && !profile,
      });
      applyScoreToState(generated);
    } catch (err) {
      console.error("[Mi Espacio] Error generating recs:", err);
      setPlanError(
        err instanceof Error && err.message
          ? err.message
          : "No pudimos generar tu plan personalizado. Inténtalo de nuevo.",
      );
      setScoreState("error");
    } finally {
      setGenerating(false);
    }
  };

  const firstName =
    profile?.firstName ||
    user?.displayName?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "";

  const greetingText = firstName
    ? getTimeGreeting(firstName)
    : "Tu espacio personal";

  const dailyRutina = getDailyPick(recRutinas);
  const dailyLectura = getDailyPick(recLecturas);

  const goToPlan = (filter: PlanFilter = "todo") => {
    setPlanFilter(filter);
    setActiveTab("plan");
  };

  const showSection = (section: Exclude<PlanFilter, "todo">) =>
    planFilter === "todo" || planFilter === section;

  return (
    <div className="me-page">
      <div className="me-container">
        {/* ── Contextual Header + Segmented Navigation ── */}
        <header className="me-header">
          <div className="me-header-copy">
            <h1 className="me-greeting">{greetingText}</h1>
            <p className="me-subtitle">
              Tu plan personalizado de bienestar, adaptado a tu ritmo de hoy.
            </p>
          </div>

          <ToggleSelection
            className="me-tabs"
            role="tablist"
            ariaLabel="Secciones de Mi espacio"
            itemClassName="me-tab"
            activeClassName="is-active"
            items={[
              {
                id: "hoy",
                domId: "tab-btn-hoy",
                label: "Hoy",
                active: activeTab === "hoy",
                onClick: () => setActiveTab("hoy"),
                icon: (ref) => <LayoutGridIcon ref={ref} size={16} aria-hidden />,
              },
              {
                id: "plan",
                domId: "tab-btn-plan",
                label: "Mi plan",
                active: activeTab === "plan",
                onClick: () => setActiveTab("plan"),
                icon: (ref) => <CompassIcon ref={ref} size={16} aria-hidden />,
              },
              {
                id: "progreso",
                domId: "tab-btn-progreso",
                label: "Progreso",
                active: activeTab === "progreso",
                onClick: () => setActiveTab("progreso"),
                icon: (ref) => <ChartColumnIcon ref={ref} size={16} aria-hidden />,
              },
            ]}
          />
        </header>

        <AnimatePresence mode="wait" initial={false}>
        {/* ── TAB: HOY ── */}
        {activeTab === "hoy" && (
          <motion.div
            key="hoy"
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-hoy"
            initial={reduce ? { opacity: 0 } : PANEL_MOTION.initial}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : PANEL_MOTION.exit}
            transition={reduce ? { duration: 0 } : PANEL_TRANSITION}
          >
            <MoodCheckIn mood={mood} onSelect={handleMoodSelect} />
            <TodayBento
              scoreState={scoreState}
              generating={generating}
              onGenerateRecs={handleGenerateRecs}
              mood={mood}
              isReturningAfterPause={isReturningAfterPause}
              checklist={checklist}
              onToggleChecklist={handleToggleChecklist}
              gratitude={gratitude}
              onGratitudeChange={handleGratitudeChange}
              recRutinas={recRutinas}
              recDietas={recDietas}
              recetas={recetas}
              recLecturas={recLecturas}
              meditaciones={recMeditaciones.length > 0 ? recMeditaciones : meditaciones}
              dailyRutina={dailyRutina}
              dailyLectura={dailyLectura}
              planError={planError}
              onGoToPlan={(filter) => goToPlan(filter ?? "todo")}
            />
          </motion.div>
        )}

        {/* ── TAB: MI PLAN ── */}
        {activeTab === "plan" && (
          <motion.div
            key="plan"
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-plan"
            initial={reduce ? { opacity: 0 } : PANEL_MOTION.initial}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : PANEL_MOTION.exit}
            transition={reduce ? { duration: 0 } : PANEL_TRANSITION}
          >
            <div className="me-plan-toolbar">
              <div
                className="categories-pill-row"
                role="group"
                aria-label="Filtrar recursos del plan"
              >
                {PLAN_FILTERS.map((f) => (
                  <PlanFilterPill
                    key={f.id}
                    filter={f}
                    isActive={planFilter === f.id}
                    onSelect={() => setPlanFilter(f.id)}
                  />
                ))}
              </div>
            </div>

            {(scoreState === "empty" || scoreState === "error") && (
              <div className="me-empty-plan-banner" role={scoreState === "error" ? "alert" : undefined}>
                <div className="me-empty-plan-icon" aria-hidden>
                  <StarIcon size={22} />
                </div>
                <div className="me-empty-plan-text">
                  <h3>
                    {scoreState === "error"
                      ? "No pudimos cargar tu plan personalizado"
                      : "Aún no tienes recomendaciones personalizadas"}
                  </h3>
                  <p>
                    {scoreState === "error"
                      ? planError ?? "Ocurrió un error al preparar tus recomendaciones. Inténtalo de nuevo."
                      : "Genera tu plan inicial para ver rutinas, meditaciones, planes de alimentación y lecturas adaptadas a ti."}
                  </p>
                </div>
                <button
                  type="button"
                  className="me-primary-btn"
                  onClick={handleGenerateRecs}
                  disabled={generating}
                >
                  {generating
                    ? "Generando tu plan…"
                    : scoreState === "error"
                      ? "Reintentar"
                      : "Generar mis recomendaciones"}
                </button>
              </div>
            )}

            <AnimatePresence initial={false} mode="popLayout">
            {/* Rutinas */}
            {showSection("rutinas") && (
              <motion.section
                key="rutinas"
                layout
                transition={reduce ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985, filter: 'blur(6px)' }}
                className="me-plan-section"
                aria-label="Rutinas recomendadas"
              >
                <div className="me-plan-section-head">
                  <h2 className="me-plan-section-title">
                    Rutinas de ejercicio
                  </h2>
                  <Link href="/rutinas" className="me-slot-link" {...rutinasLinkHover.triggerProps}>
                    Ver catálogo completo
                    <ChevronRightIcon ref={rutinasLinkHover.ref} size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid me-resource-grid--routine">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recRutinas.length > 0 ? (
                  <div className="me-resource-grid me-resource-grid--routine">
                    {recRutinas.slice(0, 4).map((r, i) => (
                      <ResourceCard
                        key={r.slug}
                        kind="routine"
                        title={r.title}
                        badge={formatRoutineLevel(r.level) || "Rutina"}
                        meta={`${getMinutesFromDuration(r.duration)} min`}
                        href={`/rutinas/${r.slug}`}
                        ctaLabel="Empezar"
                        index={i}
                        animate={false}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay rutinas asignadas a tu selección actual.
                  </p>
                )}
              </motion.section>
            )}

            {/* Meditaciones (inline audio players!) */}
            {showSection("meditacion") && (
              <motion.section
                key="meditacion"
                layout
                transition={reduce ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985, filter: 'blur(6px)' }}
                className="me-plan-section"
                aria-label="Meditaciones guiadas"
              >
                <div className="me-plan-section-head">
                  <h2 className="me-plan-section-title">Meditación y calma</h2>
                  <Link href="/meditaciones" className="me-slot-link" {...meditacionesLinkHover.triggerProps}>
                    Ver catálogo completo
                    <ChevronRightIcon ref={meditacionesLinkHover.ref} size={15} aria-hidden />
                  </Link>
                </div>
                {scoreState === "loading" ? (
                  <div className="me-audio-grid me-audio-grid--plan">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recMeditaciones.length > 0 ? (
                  <div className="me-audio-grid me-audio-grid--plan">
                    {recMeditaciones.slice(0, 4).map((m, i) => (
                      <InlineAudioPlayer
                        key={m.id}
                        meditation={m}
                        index={i}
                        hideEyebrow
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay meditaciones asignadas a tu selección actual.
                  </p>
                )}
              </motion.section>
            )}

            {/* Planes alimenticios */}
            {showSection("dietas") && (
              <motion.section
                key="dietas"
                layout
                transition={reduce ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985, filter: 'blur(6px)' }}
                className="me-plan-section"
                aria-label="Planes de alimentación"
              >
                <div className="me-plan-section-head">
                  <h2 className="me-plan-section-title">
                    Alimentación y recetas
                  </h2>
                  <Link href="/dietas" className="me-slot-link" {...dietasLinkHover.triggerProps}>
                    Ver catálogo completo
                    <ChevronRightIcon ref={dietasLinkHover.ref} size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid me-resource-grid--duo">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recDietas.length > 0 ? (
                  <div className="me-resource-grid me-resource-grid--duo">
                    {recDietas.slice(0, 4).map((d, i) => (
                      <ResourceCard
                        key={d.slug}
                        kind="diet"
                        title={d.title}
                        badge={
                          d.type?.replace("Tipo de Alimentación: ", "") ||
                          "Alimentación"
                        }
                        meta={d.duration ?? "Plan equilibrado"}
                        href={`/dietas/${d.slug}`}
                        ctaLabel="Ver plan"
                        index={i}
                        animate={false}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay planes alimenticios asignados a tu selección
                    actual.
                  </p>
                )}
              </motion.section>
            )}

            {/* Lecturas */}
            {showSection("lecturas") && (
              <motion.section
                key="lecturas"
                layout
                transition={reduce ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985, filter: 'blur(6px)' }}
                className="me-plan-section"
                aria-label="Lecturas recomendadas"
              >
                <div className="me-plan-section-head">
                  <h2 className="me-plan-section-title">
                    Lecturas para comprender y cuidarte
                  </h2>
                  <Link href="/blog" className="me-slot-link" {...blogLinkHover.triggerProps}>
                    Explorar el blog
                    <ChevronRightIcon ref={blogLinkHover.ref} size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid me-resource-grid--duo">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recLecturas.length > 0 ? (
                  <div className="me-resource-grid me-resource-grid--duo">
                    {recLecturas.slice(0, 4).map((l, i) => {
                      const shaderIndex = i === 1 ? 2 : i === 2 ? 1 : i;
                      return (
                        <ResourceCard
                          key={l.slug}
                          kind="reading"
                          title={l.title}
                          badge={l.category ?? "Lectura"}
                          meta={l.readingTime ?? "Lectura breve"}
                          href={`/blog/${l.slug}`}
                          ctaLabel="Leer"
                          index={shaderIndex}
                          animate={false}
                          invert
                        />
                      );
                    })}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay lecturas asignadas a tu selección actual.
                  </p>
                )}
              </motion.section>
            )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ── TAB: PROGRESO ── */}
        {activeTab === "progreso" && (
          <motion.div
            key="progreso"
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-progreso"
            initial={reduce ? { opacity: 0 } : PANEL_MOTION.initial}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : PANEL_MOTION.exit}
            transition={reduce ? { duration: 0 } : PANEL_TRANSITION}
          >
            <ProgressView
              diasActivosList={progress.diasActivosList}
              sesionesTotales={progress.sesionesTotales}
              minutosTotales={progress.minutosTotales}
              profile={profile}
              onStartRoutine={() => goToPlan("todo")}
            />
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function MiEspacioClient(props: DashboardProps) {
  return (
    <AuthGuard>
      <Dashboard {...props} />
    </AuthGuard>
  );
}

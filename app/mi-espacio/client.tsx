"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useIconHover } from "@animateicons/react";
import { doc, getDoc } from "firebase/firestore";
import {
  BookOpenIcon,
  ChartColumnIcon,
  ChevronRightIcon,
  CompassIcon,
  DumbbellIcon,
  LayoutGridIcon,
  SparklesIcon,
  StarIcon,
  UtensilsIcon,
} from "@animateicons/react/lucide";
import "@/components/ui/FilterPills.css";
import { db } from "@/lib/firebase";
import { isLocalDev, useAuth } from "@/lib/auth-context";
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

interface DashboardProps {
  rutinas: RutinaItem[];
  dietas: DietaItem[];
  meditaciones: MeditacionItem[];
  lecturas: LecturaItem[];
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
}: DashboardProps) {
  const { user } = useAuth();
  const hoyTabHover = useIconHover();
  const planTabHover = useIconHover();
  const progresoTabHover = useIconHover();
  const rutinasLinkHover = useIconHover();
  const meditacionesLinkHover = useIconHover();
  const dietasLinkHover = useIconHover();
  const blogLinkHover = useIconHover();
  const searchParams = useSearchParams();

  const initialNav = resolveTabFromParam(searchParams.get("tab"));
  const [activeTab, setActiveTab] = useState<EspacioTab>(initialNav.tab);
  const [planFilter, setPlanFilter] = useState<PlanFilter>(initialNav.filter);

  // Personalization & scores
  const [scoreState, setScoreState] = useState<ScoreState>("loading");
  const [generating, setGenerating] = useState(false);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [recLecturas, setRecLecturas] = useState<LecturaItem[]>([]);
  const [recRutinas, setRecRutinas] = useState<RutinaItem[]>([]);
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
  };

  const handleGratitudeChange = (value: string) => {
    setGratitude(value);
    try {
      localStorage.setItem(gratitudeKey, value);
    } catch {
      /* ignore */
    }
  };

  const applyFallbackRecommendations = useCallback(() => {
    setRecLecturas((lecturas ?? []).slice(0, 6));
    setRecRutinas((rutinas ?? []).slice(0, 6));
    setRecDietas((dietas ?? []).slice(0, 6));
    setScoreState("loaded");
  }, [lecturas, rutinas, dietas]);

  // Load Firestore scores and user profile
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      try {
        const [scoreSnap, userSnap] = await Promise.all([
          getDoc(doc(db, "scores", user.uid)),
          getDoc(doc(db, "users", user.uid)),
        ]);

        if (cancelled) return;

        if (userSnap.exists()) {
          setProfile(userSnap.data() as UserProfileData);
        } else if (isLocalDev()) {
          setProfile({
            firstName: "Dev",
            objetivos: [
              "Reducir estrés",
              "Movimiento diario",
              "Descanso reparador",
            ],
          });
        }

        if (!scoreSnap.exists() || !scoreSnap.data()) {
          if (isLocalDev()) {
            applyFallbackRecommendations();
            return;
          }
          setScoreState("empty");
          return;
        }

        const data = scoreSnap.data() as ScoreData;
        const hasSomeData =
          (data.articulos?.length ?? 0) > 0 ||
          (data.rutinas?.length ?? 0) > 0 ||
          (data.planes_alimenticios?.length ?? 0) > 0;

        if (!hasSomeData) {
          if (isLocalDev()) {
            applyFallbackRecommendations();
            return;
          }
          setScoreState("empty");
          return;
        }

        const filteredLecturas = (data.articulos ?? [])
          .slice(0, 6)
          .map((slug) => lecturas.find((l) => l.slug === slug))
          .filter(Boolean) as LecturaItem[];

        const filteredRutinas = (data.rutinas ?? [])
          .slice(0, 6)
          .map((slug) => rutinas.find((r) => r.slug === slug))
          .filter(Boolean) as RutinaItem[];

        const filteredDietas = (data.planes_alimenticios ?? [])
          .slice(0, 6)
          .map((slug) => dietas.find((d) => d.slug === slug))
          .filter(Boolean) as DietaItem[];

        setRecLecturas(filteredLecturas);
        setRecRutinas(filteredRutinas);
        setRecDietas(filteredDietas);
        setScoreState("loaded");
      } catch (err) {
        console.error("[Mi Espacio] Error loading scores/profile:", err);
        if (!cancelled) {
          if (isLocalDev()) {
            applyFallbackRecommendations();
          } else {
            setScoreState("empty");
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, lecturas, rutinas, dietas, applyFallbackRecommendations]);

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

  // Generate recommendations via backend API
  const handleGenerateRecs = async () => {
    if (!user) return;
    setGenerating(true);

    if (isLocalDev()) {
      setTimeout(() => {
        applyFallbackRecommendations();
        setGenerating(false);
      }, 450);
      return;
    }

    try {
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/scores/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: user.uid }),
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);

      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const snap = await getDoc(doc(db, "scores", user.uid));
          if (snap.exists() || attempts >= 10) {
            clearInterval(poll);
            window.location.reload();
          }
        } catch {
          clearInterval(poll);
          window.location.reload();
        }
      }, 4000);
    } catch (err) {
      console.error("[Mi Espacio] Error generating recs:", err);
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

          <nav
            className="me-tabs"
            role="tablist"
            aria-label="Secciones de Mi espacio"
          >
            <button
              type="button"
              role="tab"
              id="tab-btn-hoy"
              aria-selected={activeTab === "hoy"}
              className={`me-tab ${activeTab === "hoy" ? "is-active" : ""}`}
              onClick={() => setActiveTab("hoy")}
              {...hoyTabHover.triggerProps}
            >
              <LayoutGridIcon ref={hoyTabHover.ref} size={16} aria-hidden />
              Hoy
            </button>
            <button
              type="button"
              role="tab"
              id="tab-btn-plan"
              aria-selected={activeTab === "plan"}
              className={`me-tab ${activeTab === "plan" ? "is-active" : ""}`}
              onClick={() => setActiveTab("plan")}
              {...planTabHover.triggerProps}
            >
              <CompassIcon ref={planTabHover.ref} size={16} aria-hidden />
              Mi plan
            </button>
            <button
              type="button"
              role="tab"
              id="tab-btn-progreso"
              aria-selected={activeTab === "progreso"}
              className={`me-tab ${activeTab === "progreso" ? "is-active" : ""}`}
              onClick={() => setActiveTab("progreso")}
              {...progresoTabHover.triggerProps}
            >
              <ChartColumnIcon ref={progresoTabHover.ref} size={16} aria-hidden />
              Progreso
            </button>
          </nav>
        </header>

        {/* ── TAB: HOY ── */}
        {activeTab === "hoy" && (
          <div
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-hoy"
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
              recLecturas={recLecturas}
              meditaciones={meditaciones}
              dailyRutina={dailyRutina}
              dailyLectura={dailyLectura}
              onGoToPlan={(filter) => goToPlan(filter ?? "todo")}
            />
          </div>
        )}

        {/* ── TAB: MI PLAN ── */}
        {activeTab === "plan" && (
          <div
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-plan"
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

            {scoreState === "empty" && (
              <div className="me-empty-plan-banner">
                <div className="me-empty-plan-icon" aria-hidden>
                  <StarIcon size={22} />
                </div>
                <div className="me-empty-plan-text">
                  <h3>Aún no tienes recomendaciones personalizadas</h3>
                  <p>
                    Genera tu plan inicial para ver rutinas, planes de
                    alimentación y lecturas adaptadas a ti.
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
                    : "Generar mis recomendaciones"}
                </button>
              </div>
            )}

            {/* Rutinas */}
            {showSection("rutinas") && (
              <section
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
                        excerpt={r.introduction}
                        badge={formatRoutineLevel(r.level) || "Rutina"}
                        meta={`${getMinutesFromDuration(r.duration)} min`}
                        href={`/rutinas/${r.slug}`}
                        ctaLabel="Empezar"
                        index={i}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay rutinas asignadas a tu selección actual.
                  </p>
                )}
              </section>
            )}

            {/* Meditaciones (inline audio players!) */}
            {showSection("meditacion") && (
              <section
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
                <div className="me-audio-grid me-audio-grid--plan">
                  {meditaciones.slice(0, 4).map((m, i) => (
                    <InlineAudioPlayer
                      key={m.id}
                      meditation={m}
                      index={i}
                      hideEyebrow
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Planes alimenticios */}
            {showSection("dietas") && (
              <section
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
                        excerpt={d.introduction}
                        badge={
                          d.type?.replace("Tipo de Alimentación: ", "") ||
                          "Alimentación"
                        }
                        meta={d.duration ?? "Plan equilibrado"}
                        href={`/dietas/${d.slug}`}
                        ctaLabel="Ver plan"
                        index={i}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay planes alimenticios asignados a tu selección
                    actual.
                  </p>
                )}
              </section>
            )}

            {/* Lecturas */}
            {showSection("lecturas") && (
              <section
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
                    {recLecturas.slice(0, 4).map((l, i) => (
                      <ResourceCard
                        key={l.slug}
                        kind="reading"
                        title={l.title}
                        excerpt={l.introduction || l.description || l.excerpt}
                        badge={l.category ?? "Lectura"}
                        meta={l.readingTime ?? "Lectura breve"}
                        href={`/blog/${l.slug}`}
                        ctaLabel="Leer"
                        index={i}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="me-plan-empty-note">
                    Aún no hay lecturas asignadas a tu selección actual.
                  </p>
                )}
              </section>
            )}
          </div>
        )}

        {/* ── TAB: PROGRESO ── */}
        {activeTab === "progreso" && (
          <div
            className="me-panel"
            role="tabpanel"
            aria-labelledby="tab-btn-progreso"
          >
            <ProgressView
              diasActivosList={progress.diasActivosList}
              sesionesTotales={progress.sesionesTotales}
              minutosTotales={progress.minutosTotales}
              profile={profile}
              onStartRoutine={() => goToPlan("todo")}
            />
          </div>
        )}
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

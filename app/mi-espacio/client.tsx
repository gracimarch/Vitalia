"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import {
  ChevronRightIcon,
  LayoutGridIcon,
  ChartColumnIcon,
  StarIcon,
  CompassIcon,
} from '@animateicons/react/lucide';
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

const PLAN_FILTERS: { id: PlanFilter; label: string }[] = [
  { id: "todo", label: "Todo" },
  { id: "rutinas", label: "Rutinas" },
  { id: "meditacion", label: "Meditaciones" },
  { id: "dietas", label: "Alimentación" },
  { id: "lecturas", label: "Lecturas" },
];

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
        const parsedChecklist = savedChecklist ? JSON.parse(savedChecklist) : [];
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
            >
              <LayoutGridIcon size={16} aria-hidden />
              Hoy
            </button>
            <button
              type="button"
              role="tab"
              id="tab-btn-plan"
              aria-selected={activeTab === "plan"}
              className={`me-tab ${activeTab === "plan" ? "is-active" : ""}`}
              onClick={() => setActiveTab("plan")}
            >
              <CompassIcon size={16} aria-hidden />
              Mi plan
            </button>
            <button
              type="button"
              role="tab"
              id="tab-btn-progreso"
              aria-selected={activeTab === "progreso"}
              className={`me-tab ${activeTab === "progreso" ? "is-active" : ""}`}
              onClick={() => setActiveTab("progreso")}
            >
              <ChartColumnIcon size={16} aria-hidden />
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
                className="me-filter-pills"
                role="group"
                aria-label="Filtrar recursos del plan"
              >
                {PLAN_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={planFilter === f.id}
                    className={`me-filter-pill ${planFilter === f.id ? "is-active" : ""}`}
                    onClick={() => setPlanFilter(f.id)}
                  >
                    {f.label}
                  </button>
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
                  <Link href="/rutinas" className="me-slot-link">
                    Ver catálogo completo
                    <ChevronRightIcon size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recRutinas.length > 0 ? (
                  <div className="me-resource-grid">
                    {recRutinas.map((r, i) => (
                      <ResourceCard
                        key={r.slug}
                        kind="routine"
                        title={r.title}
                        excerpt={r.introduction}
                        badge={r.level ?? "Rutina"}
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
                  <Link href="/meditaciones" className="me-slot-link">
                    Abrir vista dedicada
                    <ChevronRightIcon size={15} aria-hidden />
                  </Link>
                </div>
                <div className="me-audio-grid">
                  {meditaciones.map((m, i) => (
                    <InlineAudioPlayer key={m.id} meditation={m} index={i} />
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
                  <Link href="/dietas" className="me-slot-link">
                    Ver todos los planes
                    <ChevronRightIcon size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recDietas.length > 0 ? (
                  <div className="me-resource-grid">
                    {recDietas.map((d, i) => (
                      <ResourceCard
                        key={d.slug}
                        kind="diet"
                        title={d.title}
                        excerpt={d.introduction}
                        badge={d.duration ?? "Plan"}
                        meta={
                          d.type?.replace("Tipo de Alimentación: ", "") ||
                          "Plan equilibrado"
                        }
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
                  <Link href="/blog" className="me-slot-link">
                    Explorar el blog
                    <ChevronRightIcon size={15} aria-hidden />
                  </Link>
                </div>

                {scoreState === "loading" ? (
                  <div className="me-resource-grid">
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                    <div className="me-skeleton-card" aria-hidden />
                  </div>
                ) : recLecturas.length > 0 ? (
                  <div className="me-resource-grid">
                    {recLecturas.map((l, i) => (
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

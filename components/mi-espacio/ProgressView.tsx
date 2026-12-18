'use client';

import { useState } from 'react';
import { useIconHover } from '@animateicons/react';
import { ChevronLeftIcon } from '@animateicons/react/lucide/chevron-left-icon';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { CalendarIcon } from '@animateicons/react/lucide/calendar-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { SignalIcon } from '@animateicons/react/lucide/signal-icon';
import { getLocalDateKey } from '@/lib/progress';
import { GOAL_OPTIONS } from '@/lib/user-profile';
import type { UserProfileData } from './types';

const GOAL_LABELS = new Map(GOAL_OPTIONS.map((option) => [option.value, option.label]));

function formatGoalLabel(goal: string): string {
  const known = GOAL_LABELS.get(goal);
  if (known) return known;
  const spaced = goal.replace(/[_-]+/g, ' ').trim();
  if (!spaced) return goal;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

interface ProgressViewProps {
  diasActivosList: string[];
  sesionesTotales: number;
  minutosTotales: number;
  profile: UserProfileData | null;
  onStartRoutine: () => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DAY_SHORT = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

export default function ProgressView({
  diasActivosList,
  sesionesTotales,
  minutosTotales,
  profile,
  onStartRoutine,
}: ProgressViewProps) {
  const exploreHover = useIconHover();
  const prevHover = useIconHover();
  const nextHover = useIconHover();
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());

  const activeSet = new Set(diasActivosList);
  const today = new Date();
  const todayKey = getLocalDateKey(today);

  // Build last 7 days strip (local dates)
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - idx));
    const key = getLocalDateKey(d);
    const weekday = d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
    return {
      key,
      label: weekday.charAt(0).toUpperCase() + weekday.slice(1, 3),
      dayNum: d.getDate(),
      isToday: key === todayKey,
      isActive: activeSet.has(key),
    };
  });

  // Build current month grid based on real activeSet
  const firstDayRaw = new Date(calYear, calMonth, 1).getDay();
  const adjustedFirst = firstDayRaw === 0 ? 6 : firstDayRaw - 1;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const cells: { day: number; key: string; isToday: boolean; isActive: boolean }[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(calYear, calMonth, d);
    const key = getLocalDateKey(dateObj);
    cells.push({
      day: d,
      key,
      isToday: key === todayKey,
      isActive: activeSet.has(key),
    });
  }

  const handlePrev = () => {
    if (calMonth === 0) {
      setCalYear((y) => y - 1);
      setCalMonth(11);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (calMonth === 11) {
      setCalYear((y) => y + 1);
      setCalMonth(0);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const hasAnyProgress = diasActivosList.length > 0 || sesionesTotales > 0;
  const objetivos = profile?.objetivos ?? [];

  return (
    <div className="me-progress">
      {/* Gentle welcome if brand new */}
      {!hasAnyProgress && (
        <div className="me-progress-empty">
          <span className="me-progress-empty-icon" aria-hidden>
            <HeartIcon size={32} />
          </span>
          <h3>Tu espacio crece a tu ritmo</h3>
          <p>
            Cada vez que completes una rutina, escuches una meditación o marques una pequeña acción, verás tu constancia reflejada aquí sin presiones.
          </p>
          <button type="button" className="me-primary-btn" onClick={onStartRoutine} {...exploreHover.triggerProps}>
            Explorar mi plan
            <ChevronRightIcon ref={exploreHover.ref} size={16} aria-hidden />
          </button>
        </div>
      )}

      {/* 3 Honest Metrics */}
      <div className="me-stats-grid">
        <div className="me-stat-card">
          <span className="me-stat-icon me-stat-icon--orange" aria-hidden>
            <CalendarIcon size={18} />
          </span>
          <div className="me-stat-copy">
            <span className="me-stat-value">{diasActivosList.length}</span>
            <span className="me-stat-label">Días activos</span>
          </div>
        </div>

        <div className="me-stat-card">
          <span className="me-stat-icon me-stat-icon--purple" aria-hidden>
            <SignalIcon size={18} />
          </span>
          <div className="me-stat-copy">
            <span className="me-stat-value">{sesionesTotales}</span>
            <span className="me-stat-label">Sesiones</span>
          </div>
        </div>

        <div className="me-stat-card">
          <span className="me-stat-icon me-stat-icon--teal" aria-hidden>
            <ClockIcon size={18} />
          </span>
          <div className="me-stat-copy">
            <span className="me-stat-value">{minutosTotales}</span>
            <span className="me-stat-label">Minutos</span>
          </div>
        </div>
      </div>

      {/* Last 7 Days Strip + Monthly Real Activity */}
      <div className="me-progress-panels">
        <section className="me-week-card" aria-label="Últimos 7 días">
          <div className="me-card-head">
            <div>
              <span className="me-card-eyebrow">Constancia reciente</span>
              <h3 className="me-card-title">Últimos 7 días</h3>
            </div>
          </div>

          <div className="me-week-strip">
            {last7Days.map((d) => (
              <div
                key={d.key}
                className={`me-week-day ${d.isActive ? 'is-active' : ''} ${d.isToday ? 'is-today' : ''}`}
                aria-label={`${d.label} ${d.dayNum}: ${d.isActive ? 'con actividad' : 'sin actividad registrada'}`}
              >
                <span className="me-week-name">{d.label}</span>
                <span className="me-week-dot">{d.dayNum}</span>
              </div>
            ))}
          </div>

          {objetivos.length > 0 && (
            <div className="me-goals-block">
              <span className="me-card-eyebrow">Tus objetivos actuales</span>
              <div className="me-goals-list">
                {objetivos.slice(0, 5).map((goal, idx) => (
                  <span key={`${goal}-${idx}`} className="me-goal-pill">
                    {formatGoalLabel(goal)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="me-cal-card" aria-label="Registro mensual">
          <div className="me-cal-top">
            <div>
              <span className="me-card-eyebrow">Historial real</span>
              <h3 className="me-card-title">
                {MONTH_NAMES[calMonth]} {calYear}
              </h3>
            </div>
            <div className="me-cal-nav">
              <button
                type="button"
                className="me-cal-btn"
                onClick={handlePrev}
                aria-label="Mes anterior"
                {...prevHover.triggerProps}
              >
                <ChevronLeftIcon ref={prevHover.ref} size={18} aria-hidden />
              </button>
              <button
                type="button"
                className="me-cal-btn"
                onClick={handleNext}
                aria-label="Mes siguiente"
                {...nextHover.triggerProps}
              >
                <ChevronRightIcon ref={nextHover.ref} size={18} aria-hidden />
              </button>
            </div>
          </div>

          <div className="me-cal-grid">
            {DAY_SHORT.map((name) => (
              <div key={name} className="me-cal-weekday">
                {name}
              </div>
            ))}
            {Array.from({ length: adjustedFirst }).map((_, i) => (
              <div key={`pad-${i}`} className="me-cal-pad" aria-hidden />
            ))}
            {cells.map((cell) => (
              <div
                key={cell.key}
                className={`me-cal-day ${cell.isActive ? 'is-active' : ''} ${cell.isToday ? 'is-today' : ''}`}
                title={cell.isActive ? `${cell.key} · Día activo` : cell.key}
              >
                <span>{cell.day}</span>
              </div>
            ))}
          </div>

          <div className="me-cal-legend">
            <span className="me-cal-legend-item">
              <span className="me-legend-swatch is-active" aria-hidden />
              Día con actividad
            </span>
            <span className="me-cal-legend-item">
              <span className="me-legend-swatch is-today" aria-hidden />
              Hoy
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

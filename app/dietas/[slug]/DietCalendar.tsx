'use client';

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useIconHover } from '@animateicons/react';
import { CalendarIcon } from '@animateicons/react/lucide/calendar-icon';
import { ChevronLeftIcon } from '@animateicons/react/lucide/chevron-left-icon';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { CircleCheckIcon } from '@animateicons/react/lucide/circle-check-icon';

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DAY_NAMES_ES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const SHORT_DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;


export interface SavedSchedule {
  slug: string;
  type: 'single' | 'week';
  date?: string;
  startDate?: string;
}

interface DietCalendarProps {
  slug: string;
  mode: 'single' | 'week';
  onScheduleChange?: (schedule: SavedSchedule | null) => void;
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDateLabel(isoDate: string, mode: 'single' | 'week'): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (mode === 'week') {
    const end = new Date(d);
    end.setDate(end.getDate() + 4);
    return `${SHORT_DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTH_NAMES_ES[d.getMonth()]} → ${SHORT_DAY_NAMES[end.getDay()]} ${end.getDate()} ${MONTH_NAMES_ES[end.getMonth()]}`;
  }
  return `${SHORT_DAY_NAMES[d.getDay()]} ${d.getDate()} de ${MONTH_NAMES_ES[d.getMonth()]} ${d.getFullYear()}`;
}

export default function DietCalendar({ slug, mode, onScheduleChange }: DietCalendarProps) {
  const prevMonthHover = useIconHover();
  const nextMonthHover = useIconHover();
  // The page is statically generated, so a date computed during render would be
  // baked into the HTML at build time and differ from the user's current date.
  // Only trust the clock after hydration; the first client render (and the SSR
  // snapshot) stay date-free so both trees match.
  const isClient = useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot,
  );

  const today = useMemo(() => {
    if (!isClient) return null;
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, [isClient]);

  const [viewOverride, setViewOverride] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const viewYear = viewOverride?.year ?? today?.getFullYear() ?? null;
  const viewMonth = viewOverride?.month ?? today?.getMonth() ?? null;
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(`vitalia_plan_schedule_${slug}`);
        if (raw) {
          const parsed: SavedSchedule = JSON.parse(raw);
          const dateVal = parsed.date || parsed.startDate || null;
          setSelectedDate(dateVal);
          onScheduleChange?.(parsed);
        }
      } catch {
        /* ignore corrupted storage */
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const cells = useMemo(() => {
    if (viewYear === null || viewMonth === null) return [];

    const firstDay = new Date(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0);

    let startPad = firstDay.getDay() - 1;
    if (startPad < 0) startPad = 6;

    const list: { date: Date; otherMonth: boolean }[] = [];

    for (let i = startPad; i > 0; i--) {
      const d = new Date(firstDay);
      d.setDate(d.getDate() - i);
      list.push({ date: d, otherMonth: true });
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      list.push({ date: new Date(viewYear, viewMonth, d), otherMonth: false });
    }
    const remainder = list.length % 7;
    if (remainder > 0) {
      for (let i = 1; i <= 7 - remainder; i++) {
        const d = new Date(lastDay);
        d.setDate(d.getDate() + i);
        list.push({ date: d, otherMonth: true });
      }
    }
    return list;
  }, [viewYear, viewMonth]);

  const getWeekClsFor = (date: Date, selIso: string | null): string | null => {
    if (!selIso) return null;
    const weekStart = new Date(`${selIso}T00:00:00`);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 4);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    if (d < weekStart || d > weekEnd) return null;
    if (isSameDay(d, weekStart)) return 'week-start';
    if (isSameDay(d, weekEnd)) return 'week-end';
    return 'week-mid';
  };

  const handleSelectDay = (iso: string, isOther: boolean, isPast: boolean) => {
    if (isOther || isPast) return;

    const data: SavedSchedule =
      mode === 'single'
        ? { slug, type: 'single', date: iso }
        : { slug, type: 'week', startDate: iso };

    setSelectedDate(iso);
    try {
      localStorage.setItem(`vitalia_plan_schedule_${slug}`, JSON.stringify(data));
      document.dispatchEvent(new CustomEvent('diet-schedule-saved', { detail: data }));
    } catch {
      /* ignore storage errors */
    }
    onScheduleChange?.(data);
  };

  const handleClear = () => {
    setSelectedDate(null);
    try {
      localStorage.removeItem(`vitalia_plan_schedule_${slug}`);
      document.dispatchEvent(new CustomEvent('diet-schedule-saved', { detail: null }));
    } catch {
      /* ignore storage errors */
    }
    onScheduleChange?.(null);
  };

  const handlePrevMonth = () => {
    if (viewYear === null || viewMonth === null) return;
    if (viewMonth === 0) {
      setViewOverride({ year: viewYear - 1, month: 11 });
    } else {
      setViewOverride({ year: viewYear, month: viewMonth - 1 });
    }
  };

  const handleNextMonth = () => {
    if (viewYear === null || viewMonth === null) return;
    if (viewMonth === 11) {
      setViewOverride({ year: viewYear + 1, month: 0 });
    } else {
      setViewOverride({ year: viewYear, month: viewMonth + 1 });
    }
  };

  return (
    <div className="diet-cal">
      <div className="diet-cal__top">
        <div className="diet-cal__label">
          <CalendarIcon size={15} aria-hidden />
          <span>{mode === 'week' ? 'Programar semana' : 'Programar día'}</span>
        </div>
        <div className="diet-cal__month-nav">
          <button
            type="button"
            className="diet-cal__nav-btn"
            onClick={handlePrevMonth}
            aria-label="Mes anterior"
            {...prevMonthHover.triggerProps}
          >
            <ChevronLeftIcon ref={prevMonthHover.ref} size={16} aria-hidden />
          </button>
          <span className="diet-cal__month-name">
            {viewMonth === null || viewYear === null
              ? '—'
              : `${MONTH_NAMES_ES[viewMonth]} ${viewYear}`}
          </span>
          <button
            type="button"
            className="diet-cal__nav-btn"
            onClick={handleNextMonth}
            aria-label="Mes siguiente"
            {...nextMonthHover.triggerProps}
          >
            <ChevronRightIcon ref={nextMonthHover.ref} size={16} aria-hidden />
          </button>
        </div>
      </div>

      <div className="diet-cal__weekdays">
        {DAY_NAMES_ES.map((d, idx) => (
          <div key={idx} className="diet-cal__wd">
            {d}
          </div>
        ))}
      </div>

      <div className="diet-cal__grid">
        {cells.map((cell) => {
          const isOther = cell.otherMonth;
          const isToday = today !== null && isSameDay(cell.date, today);
          const isPast =
            today !== null && cell.date < today && !isSameDay(cell.date, today);
          const isoStr = toISODate(cell.date);

          let cls = 'diet-cal__day';
          if (isOther) {
            cls += ' diet-cal__day--other-month';
          } else if (isPast) {
            cls += ' diet-cal__day--past';
          } else if (mode === 'single') {
            if (selectedDate && isoStr === selectedDate) {
              cls += ' diet-cal__day--selected';
            } else if (isToday) {
              cls += ' diet-cal__day--today';
            }
          } else {
            const weekCls = getWeekClsFor(cell.date, selectedDate);
            if (weekCls) {
              cls += ` diet-cal__day--${weekCls}`;
            } else if (isToday) {
              cls += ' diet-cal__day--today';
            }
          }

          return (
            <button
              key={isoStr}
              type="button"
              className={cls}
              disabled={isOther || isPast}
              onClick={() => handleSelectDay(isoStr, isOther, isPast)}
              aria-label={isoStr}
            >
              {cell.date.getDate()}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div className="diet-cal__confirmed">
          <CircleCheckIcon size={16} aria-hidden />
          <span>Programado: {formatDateLabel(selectedDate, mode)}</span>
          <button
            type="button"
            className="diet-cal__confirmed-clear"
            onClick={handleClear}
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}

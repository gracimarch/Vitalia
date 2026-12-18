'use client';

import { useSyncExternalStore } from 'react';
import { MonitorIcon } from '@animateicons/react/lucide/monitor-icon';
import { MoonIcon } from '@animateicons/react/lucide/moon-icon';
import { SunIcon } from '@animateicons/react/lucide/sun-icon';
import {
  getThemePreference,
  getThemeServerSnapshot,
  resolveTheme,
  setThemePreferenceWithTransition,
  subscribeThemePreference,
  type ThemePreference,
} from '@/lib/theme';

interface ThemeToggleProps {
  variant?: 'icon' | 'segmented';
  className?: string;
}

const SEGMENT_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: 'system', label: 'Sistema' },
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Oscuro' },
];

function getOrigin(
  event: React.MouseEvent<HTMLElement>,
): { x: number; y: number } | undefined {
  // Keyboard activation reports (0,0) in some browsers.
  if (event.clientX === 0 && event.clientY === 0) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: event.clientX, y: event.clientY };
}

export default function ThemeToggle({
  variant = 'icon',
  className = '',
}: ThemeToggleProps) {
  const preference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemeServerSnapshot,
  );
  const resolved = resolveTheme(preference);

  if (variant === 'segmented') {
    return (
      <div
        className={`theme-segmented${className ? ` ${className}` : ''}`}
        role="group"
        aria-label="Tema de apariencia"
      >
        {SEGMENT_OPTIONS.map((opt) => {
          const active = preference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={`theme-segmented-btn${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={(e) => setThemePreferenceWithTransition(opt.id, getOrigin(e))}
            >
              {opt.id === 'system' ? <MonitorIcon size={14} aria-hidden /> : null}
              {opt.id === 'light' ? <SunIcon size={14} aria-hidden /> : null}
              {opt.id === 'dark' ? <MoonIcon size={14} aria-hidden /> : null}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const nextTheme: ThemePreference = resolved === 'dark' ? 'light' : 'dark';
  const isDark = resolved === 'dark';
  const label = isDark ? 'Activar modo claro' : 'Activar modo oscuro';

  return (
    <button
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      data-theme-state={resolved}
      onClick={(e) => setThemePreferenceWithTransition(nextTheme, getOrigin(e))}
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <span className="theme-toggle-stars" aria-hidden="true">
          <span className="theme-toggle-star" />
          <span className="theme-toggle-star" />
          <span className="theme-toggle-star" />
        </span>
        <span className="theme-toggle-clouds" aria-hidden="true">
          <span className="theme-toggle-cloud" />
        </span>
        <span className="theme-toggle-thumb">
          <span className={`theme-toggle-icon theme-toggle-icon--sun${!isDark ? ' is-active' : ''}`}>
            <SunIcon size={14} aria-hidden />
          </span>
          <span className={`theme-toggle-icon theme-toggle-icon--moon${isDark ? ' is-active' : ''}`}>
            <MoonIcon size={14} aria-hidden />
          </span>
        </span>
      </span>
    </button>
  );
}

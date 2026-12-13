'use client';

import { useSyncExternalStore } from 'react';
import { MonitorIcon, MoonIcon, SunIcon } from '@animateicons/react/lucide';
import {
  getThemePreference,
  getThemeServerSnapshot,
  resolveTheme,
  setThemePreference,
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
              onClick={() => setThemePreference(opt.id)}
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
  const label =
    resolved === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <button
      type="button"
      className={`theme-toggle-btn${className ? ` ${className}` : ''}`}
      aria-label={label}
      title={label}
      onClick={() => setThemePreference(nextTheme)}
    >
      {resolved === 'dark' ? (
        <SunIcon size={18} aria-hidden />
      ) : (
        <MoonIcon size={18} aria-hidden />
      )}
    </button>
  );
}

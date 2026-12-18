'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import { ChevronRightIcon } from '@animateicons/react/lucide/chevron-right-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { BookOpenIcon } from '@animateicons/react/lucide/book-open-icon';
import { DumbbellIcon } from '@animateicons/react/lucide/dumbbell-icon';
import { UtensilsIcon } from '@animateicons/react/lucide/utensils-icon';
import { VitaliaShader } from '@/components/ui/VitaliaShader';
import type { VitaliaShaderPaletteId, VitaliaShaderVariant } from '@/components/ui/VitaliaShader';

export type ResourceKind = 'routine' | 'diet' | 'reading';

interface ResourceCardProps {
  kind: ResourceKind;
  title: string;
  badge?: string;
  meta: string;
  href: string;
  ctaLabel?: string;
  index?: number;
  animate?: boolean;
  invert?: boolean;
}

const KIND_LABELS: Record<ResourceKind, string> = {
  routine: 'Rutina',
  diet: 'Alimentación',
  reading: 'Lectura',
};

type ShaderConfig = {
  variant: VitaliaShaderVariant;
  palette: VitaliaShaderPaletteId;
  speed: number;
  intensity: number;
  zoom: number;
  colorShift: number;
  shape: number;
  spread: number;
  waveAmp: number;
};

const KIND_SHADER_VARIANTS: Record<ResourceKind, ShaderConfig[]> = {
  routine: [
    { variant: 'flowing-folds', palette: 'monochrome-violet', speed: 0.25, intensity: 1.25, zoom: 0.85, colorShift: -0.35, shape: 0.15, spread: 0.5,  waveAmp: 0.25 },
    { variant: 'flowing-folds', palette: 'monochrome-violet', speed: 0.75, intensity: 0.75, zoom: 1.35, colorShift: 0.32,  shape: 0.85, spread: 0.5,  waveAmp: 0.8  },
    { variant: 'flowing-folds', palette: 'monochrome-violet', speed: 0.45, intensity: 1.45, zoom: 0.65, colorShift: 0.08,  shape: 0.45, spread: 0.5,  waveAmp: 0.45 },
    { variant: 'flowing-folds', palette: 'monochrome-violet', speed: 0.95, intensity: 0.6,  zoom: 1.55, colorShift: -0.55, shape: 0.95, spread: 0.5,  waveAmp: 0.95 },
  ],
  diet: [
    { variant: 'organic-bloom', palette: 'warm-cool-duo', speed: 0.2,  intensity: 1.15, zoom: 0.8,  colorShift: 0.35,  shape: 0.15, spread: 0.5, waveAmp: 0.5 },
    { variant: 'organic-bloom', palette: 'warm-cool-duo', speed: 0.7,  intensity: 0.7,  zoom: 1.45, colorShift: -0.4,  shape: 0.9,  spread: 0.5, waveAmp: 0.5 },
    { variant: 'organic-bloom', palette: 'warm-cool-duo', speed: 0.38, intensity: 1.4,  zoom: 0.6,  colorShift: 0.6,   shape: 0.35, spread: 0.5, waveAmp: 0.5 },
    { variant: 'organic-bloom', palette: 'warm-cool-duo', speed: 0.9,  intensity: 0.85, zoom: 1.25, colorShift: -0.15, shape: 0.7,  spread: 0.5, waveAmp: 0.5 },
  ],
  reading: [
    { variant: 'liquid-ribbons', palette: 'intense-blue', speed: 0.25, intensity: 1.7,  zoom: 0.8,  colorShift: -0.35, shape: 0.2,  spread: 0.2,  waveAmp: 0.2  },
    { variant: 'liquid-ribbons', palette: 'intense-blue', speed: 0.8,  intensity: 1.15, zoom: 1.45, colorShift: 0.3,   shape: 0.85, spread: 0.85, waveAmp: 0.85 },
    { variant: 'liquid-ribbons', palette: 'intense-blue', speed: 0.4,  intensity: 1.6,  zoom: 0.65, colorShift: -0.55, shape: 0.45, spread: 0.45, waveAmp: 0.55 },
    { variant: 'liquid-ribbons', palette: 'intense-blue', speed: 1.0,  intensity: 1.05, zoom: 1.3,  colorShift: 0.15,  shape: 0.7,  spread: 0.7,  waveAmp: 0.35 },
  ],
};

function getShaderConfig(kind: ResourceKind, index: number): ShaderConfig {
  const variants = KIND_SHADER_VARIANTS[kind];
  return variants[((index % variants.length) + variants.length) % variants.length];
}

function KindIcon({ kind, size = 18 }: { kind: ResourceKind; size?: number }) {
  if (kind === 'routine') return <DumbbellIcon size={size} aria-hidden />;
  if (kind === 'diet') return <UtensilsIcon size={size} aria-hidden />;
  return <BookOpenIcon size={size} aria-hidden />;
}

export default function ResourceCard({
  kind,
  title,
  badge,
  meta,
  href,
  ctaLabel = 'Abrir',
  index = 0,
  animate = true,
  invert = false,
}: ResourceCardProps) {
  const cardHover = useIconHover();
  const variant = ((index % 3) + 3) % 3;
  const shader = getShaderConfig(kind, index);

  return (
    <Link
      href={href}
      className={`me-resource-card me-resource-card--${kind} me-gradient-v${variant}`}
      {...cardHover.triggerProps}
    >
      <VitaliaShader
        className="me-resource-card__shader"
        variant={shader.variant}
        palette={shader.palette}
        speed={animate ? shader.speed : 0}
        intensity={shader.intensity}
        zoom={shader.zoom}
        colorShift={shader.colorShift}
        shape={shader.shape}
        spread={shader.spread}
        waveAmp={shader.waveAmp}
        priority="ambient"
        budgetGroup="resource-cards"
        style={invert ? { filter: 'invert(1) hue-rotate(180deg)' } : undefined}
      />
      <div className="me-resource-top">
        <span className="me-resource-badge">
          <KindIcon kind={kind} size={13} />
          {badge ?? KIND_LABELS[kind]}
        </span>
      </div>

      <div className="me-resource-body">
        <h3 className="me-resource-title">{title}</h3>
        <div className="me-resource-footer">
          <span className="me-resource-meta">
            <ClockIcon size={13} aria-hidden />
            {meta}
          </span>
          <span className="me-resource-cta">
            {ctaLabel}
            <ChevronRightIcon ref={cardHover.ref} size={15} aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

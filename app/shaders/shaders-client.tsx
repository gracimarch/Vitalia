'use client';

import { useState } from 'react';
import {
  VitaliaShader,
  type VitaliaShaderPaletteId,
  type VitaliaShaderVariant,
} from '@/components/ui/VitaliaShader';
import {
  VITALIA_SHADER_PALETTE_IDS,
  VITALIA_SHADER_PALETTES,
  VITALIA_SHADER_PRESETS,
  VITALIA_SHADER_VARIANTS,
} from '@/components/ui/vitalia-shaders';
import './shaders.css';

export default function ShadersClient() {
  const [variant, setVariant] = useState<VitaliaShaderVariant>('organic-bloom');
  const [palette, setPalette] = useState<VitaliaShaderPaletteId>('warm-cool-duo');
  const [speed, setSpeed] = useState(1);
  const [intensity, setIntensity] = useState(1);
  const [zoom, setZoom] = useState(1);

  const preset = VITALIA_SHADER_PRESETS[variant];

  return (
    <main className="shaders-page">
      <div className="shaders-page__inner">
        <header className="shaders-page__header">
          <p className="shaders-page__eyebrow">Vitalia</p>
          <h1 className="shaders-page__title">Shaders</h1>
          <p className="shaders-page__subtitle">
            Presets orgánicos del sistema visual de Vitalia. Elige una variante y una paleta para previsualizarla.
          </p>
        </header>

        <div className="shaders-page__layout">
          <section className="shaders-page__preview" aria-label="Vista previa del shader">
            <div className="shaders-page__preview-frame">
              <VitaliaShader
                className="shaders-page__shader"
                variant={variant}
                palette={palette}
                speed={speed}
                intensity={intensity}
                zoom={zoom}
              />
              <div className="shaders-page__preview-meta">
                <span className="shaders-page__preview-name">{preset.name}</span>
                <span className="shaders-page__preview-desc">{preset.subtitle}</span>
              </div>
            </div>
          </section>

          <section className="shaders-page__controls" aria-label="Controles del shader">
            <div className="shaders-page__control-group">
              <h2 className="shaders-page__control-label">Variante</h2>
              <div className="shaders-page__options">
                {VITALIA_SHADER_VARIANTS.map((id) => {
                  const item = VITALIA_SHADER_PRESETS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`shaders-page__option${variant === id ? ' is-active' : ''}`}
                      onClick={() => setVariant(id)}
                      aria-pressed={variant === id}
                    >
                      <span className="shaders-page__option-name">{item.name}</span>
                      <span className="shaders-page__option-hint">{item.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="shaders-page__control-group">
              <h2 className="shaders-page__control-label">Paleta</h2>
              <div className="shaders-page__swatches">
                {VITALIA_SHADER_PALETTE_IDS.map((id) => {
                  const p = VITALIA_SHADER_PALETTES[id];
                  const gradient = `linear-gradient(135deg, rgb(${p.colors[0].join(',')}), rgb(${p.colors[1].join(',')}), rgb(${p.colors[2].join(',')}), rgb(${p.colors[3].join(',')}))`;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`shaders-page__swatch${palette === id ? ' is-active' : ''}`}
                      onClick={() => setPalette(id)}
                      aria-pressed={palette === id}
                      aria-label={p.name}
                      title={p.name}
                    >
                      <span className="shaders-page__swatch-color" style={{ background: gradient }} />
                      <span className="shaders-page__swatch-name">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="shaders-page__control-group">
              <h2 className="shaders-page__control-label">Ajustes</h2>
              <label className="shaders-page__slider">
                <span className="shaders-page__slider-row">
                  <span>Velocidad</span>
                  <span className="shaders-page__slider-value">{speed.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                />
              </label>
              <label className="shaders-page__slider">
                <span className="shaders-page__slider-row">
                  <span>Intensidad</span>
                  <span className="shaders-page__slider-value">{intensity.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={1.8}
                  step={0.05}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                />
              </label>
              <label className="shaders-page__slider">
                <span className="shaders-page__slider-row">
                  <span>Zoom</span>
                  <span className="shaders-page__slider-value">{zoom.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

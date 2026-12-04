'use client';

import React, { useRef, useState } from 'react';
import { VitaliaAvatar } from '@/components/ui/VitaliaAvatar';
import './avatares.css';

const INITIAL_EXAMPLES = [
  'sofia.martinez@vitalia.app',
  'mateo.silva',
  'valentina.paz@gmail.com',
  'lucas.fernandez',
  'camila.rojas@vitalia.app',
  'santiago.mora',
  'elena.vargas@outlook.com',
  'nicolas.castro',
  'isabella.gomez',
  'diego.navarro@vitalia.app',
  'lucia.herrera',
  'alejandro.ruiz',
];

function generateRandomSeed(): string {
  const adjectives = ['sereno', 'calma', 'brisa', 'luz', 'aurora', 'flor', 'nube', 'sol', 'rio', 'paz'];
  const nouns = ['loto', 'bosque', 'alba', 'rocio', 'cielo', 'estrella', 'ola', 'sendero', 'jardin', 'aire'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 999);
  return `${adj}.${noun}${num}@vitalia.app`;
}

export default function AvataresPlaygroundPage() {
  const [seed, setSeed] = useState('sofia.martinez@vitalia.app');
  const [examples, setExamples] = useState<string[]>(INITIAL_EXAMPLES);
  const svgContainerRef = useRef<HTMLDivElement>(null);

  const handleDownloadSvg = () => {
    const svgEl = svgContainerRef.current?.querySelector('svg');
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `vitalia-avatar-${(seed.trim() || 'vitalia').replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const svgEl = svgContainerRef.current?.querySelector('svg');
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const exportSize = 512;
      const canvas = document.createElement('canvas');
      canvas.width = exportSize;
      canvas.height = exportSize;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, exportSize, exportSize);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `vitalia-avatar-${(seed.trim() || 'vitalia').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(pngUrl);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleRegenerateExamples = () => {
    setExamples(Array.from({ length: 12 }, () => generateRandomSeed()));
  };

  return (
    <main className="avatares-page">
      <div className="avatares-container">
        <header className="avatares-header">
          <span className="avatares-badge">Vitalia Design System</span>
          <h1 className="avatares-title">Vitalia Avatar Playground</h1>
          <p className="avatares-subtitle">
            Generador determinista de avatares SVG con mesh gradients curados,
            textura aterciopelada y silueta orgánica de la mascota de Vitalia.
          </p>
        </header>

        <section className="avatares-studio-card">
          <div className="avatares-preview-col">
            <div ref={svgContainerRef} className="avatares-main-frame">
              <VitaliaAvatar seed={seed} size={200} />
            </div>

            <div className="avatares-sizes-row">
              <div className="avatares-size-item">
                <div className="avatares-size-box md">
                  <VitaliaAvatar seed={seed} size={64} />
                </div>
                <span className="avatares-size-label">64px</span>
              </div>
              <div className="avatares-size-item">
                <div className="avatares-size-box sm">
                  <VitaliaAvatar seed={seed} size={48} />
                </div>
                <span className="avatares-size-label">48px (nítido)</span>
              </div>
              <div className="avatares-size-item">
                <div className="avatares-size-box sm">
                  <VitaliaAvatar seed={seed} size={32} />
                </div>
                <span className="avatares-size-label">32px</span>
              </div>
            </div>
          </div>

          <div className="avatares-controls-col">
            <div className="avatares-field">
              <label htmlFor="seed-input" className="avatares-label">
                Nombre de usuario o correo electrónico (seed)
              </label>
              <input
                id="seed-input"
                type="text"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
                placeholder="Ej. maria.lopez@vitalia.app"
                className="avatares-input"
              />
            </div>

            <div className="avatares-actions">
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="avatares-btn-primary"
              >
                Descargar SVG
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="avatares-btn-secondary"
              >
                Descargar PNG (512px)
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="avatares-gallery-header">
            <div>
              <h2 className="avatares-gallery-title">Variedad de ejemplos (12)</h2>
              <p className="avatares-gallery-subtitle">
                Haz clic en cualquier tarjeta para previsualizarla y exportarla.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRegenerateExamples}
              className="avatares-btn-secondary"
            >
              Regenerar ejemplos
            </button>
          </div>

          <div className="avatares-grid">
            {examples.map((exampleSeed) => (
              <button
                key={exampleSeed}
                type="button"
                onClick={() => setSeed(exampleSeed)}
                className="avatares-card"
              >
                <div className="avatares-card-thumb">
                  <VitaliaAvatar seed={exampleSeed} size={120} />
                </div>
                <span className="avatares-card-seed">{exampleSeed}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

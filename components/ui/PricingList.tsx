'use client';

import React, { useCallback } from 'react';
import { CheckIcon } from '@animateicons/react/lucide';
import { Button } from './Button';
import { ParticleCard } from './MagicBento';

const pricingData = [
  {
    title: 'Esencial',
    price: 'Gratis',
    description: 'Ideal para empezar a explorar tu bienestar.',
    features: [
      'Acceso a la comunidad',
      'Rutinas esenciales de bienestar',
      '1 sesión introductoria',
      'Blog educativo',
    ],
    buttonText: 'Comenzar gratis',
    highlight: false,
  },
  {
    title: 'Transformación',
    price: '$19',
    period: '/mes',
    description: 'Para quienes buscan un acompañamiento más cercano.',
    features: [
      'Acompañamiento personalizado (5 sesiones)',
      'Recursos exclusivos ilimitados',
      'Seguimiento de progreso semanal',
      'Talleres de bienestar y crecimiento',
    ],
    buttonText: 'Elegir plan',
    highlight: true,
  },
  {
    title: 'Corporativo',
    price: '$29',
    period: '/mes',
    description: 'Bienestar integral para tu equipo de trabajo.',
    features: [
      'Todo lo incluido en Transformación',
      'Gestión de equipos y reportes',
      'Soporte prioritario 24/7',
      'Consultoría de bienestar',
    ],
    buttonText: 'Contactar',
    highlight: false,
  },
];

const PricingCard = ({ plan }: { plan: typeof pricingData[0] }) => {
  const colorMap: Record<string, string> = {
    Esencial: '128, 202, 205',
    Transformación: '157, 96, 207',
    Corporativo: '225, 148, 127',
  };
  const glowColor = colorMap[plan.title] || '157, 96, 207';

  const handleMouseMove = useCallback((e: MouseEvent, rect?: DOMRect, targetEl?: HTMLElement) => {
    const target = targetEl ?? (e.currentTarget as HTMLElement | null);
    if (!target) return;
    const r = rect ?? target.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    target.style.setProperty('--glow-x', `${x}%`);
    target.style.setProperty('--glow-y', `${y}%`);
    target.style.setProperty('--glow-intensity', '1');
  }, []);

  const handleMouseLeave = useCallback((e: MouseEvent, targetEl?: HTMLElement) => {
    (targetEl ?? (e.currentTarget as HTMLElement | null))?.style.setProperty('--glow-intensity', '0');
  }, []);

  return (
    <ParticleCard
      enableStars={true}
      enableSpotlight={false}
      enableBorderGlow={true}
      particleCount={10}
      glowColor={glowColor}
      clickEffect={true}
      className="magic-bento-card magic-bento-card--border-glow"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      tiltMaxAngle={3}
      tiltDuration={0.4}
      style={{
        aspectRatio: 'unset',
        minHeight: '340px',
        height: '100%',
        backgroundColor: '#FFFFFF',
        color: '#000',
        overflow: 'hidden',
        padding: '1.5rem',
        border: '1px solid rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        '--glow-x': '50%',
        '--glow-y': '50%',
        '--glow-intensity': '0',
        '--glow-radius': '300px',
      }}
    >
      <div>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem', color: '#666' }}>
          {plan.title}
        </h3>
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: '1rem' }}>
          <span style={{ fontSize: '2rem', fontWeight: 700, color: '#000' }}>{plan.price}</span>
          {plan.period && (
            <span style={{ fontSize: '0.9rem', color: '#666', marginLeft: '5px' }}>{plan.period}</span>
          )}
        </div>
        <p style={{ fontSize: '0.85rem', color: '#444', marginBottom: '1rem', lineHeight: 1.4 }}>
          {plan.description}
        </p>

        <ul style={{ listStyle: 'none', padding: 0, margin: 0, textAlign: 'left' }}>
          {plan.features.map((feature, i) => (
            <li
              key={i}
              style={{
                marginBottom: '0.6rem',
                display: 'flex',
                alignItems: 'center',
                color: '#333',
                fontSize: '0.85rem',
              }}
            >
              <span style={{ color: `rgba(${glowColor}, 1)`, marginRight: '8px', display: 'inline-flex' }}>
                <CheckIcon size={16} aria-hidden />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <Button
        variant="primary"
        shape="pill"
        fullWidth
        style={{
          marginTop: '1.5rem',
          fontSize: '0.9rem',
          padding: '10px 16px',
        }}
      >
        {plan.buttonText}
      </Button>
    </ParticleCard>
  );
};

export default function PricingList() {
  return (
    <div className="container">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          paddingBottom: '3rem',
        }}
      >
        {pricingData.map((plan, index) => (
          <PricingCard key={index} plan={plan} />
        ))}
      </div>
    </div>
  );
}

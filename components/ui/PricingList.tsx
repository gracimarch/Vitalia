'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { CheckIcon } from '@animateicons/react/lucide';
import { ParticleCard } from './MagicBento';

const pricingData = [
  {
    title: 'Esencial',
    price: 'Gratis',
    period: '',
    description: 'Ideal para empezar a explorar tu bienestar.',
    features: [
      'Acceso a la comunidad',
      'Rutinas esenciales de bienestar',
      '1 sesión introductoria',
      'Blog educativo',
    ],
    buttonText: 'Comenzar gratis',
    href: '/crear-cuenta',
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
    href: '/crear-cuenta',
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
    href: 'mailto:vitalia.selfcare@gmail.com?subject=Consulta%20plan%20corporativo%20-%20Vitalia',
    highlight: false,
  },
];

const PricingCard = ({ plan }: { plan: (typeof pricingData)[0] }) => {
  const colorMap: Record<string, string> = {
    Esencial: '128, 202, 205',
    Transformación: '157, 96, 207',
    Corporativo: '225, 148, 127',
  };
  const glowColor = colorMap[plan.title] || '157, 96, 207';

  const handleMouseMove = useCallback(
    (e: MouseEvent, rect?: DOMRect, targetEl?: HTMLElement) => {
      const target = targetEl ?? (e.currentTarget as HTMLElement | null);
      if (!target) return;
      const r = rect ?? target.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      target.style.setProperty('--glow-x', `${x}%`);
      target.style.setProperty('--glow-y', `${y}%`);
      target.style.setProperty('--glow-intensity', '1');
    },
    [],
  );

  const handleMouseLeave = useCallback(
    (e: MouseEvent, targetEl?: HTMLElement) => {
      (targetEl ?? (e.currentTarget as HTMLElement | null))?.style.setProperty(
        '--glow-intensity',
        '0',
      );
    },
    [],
  );

  return (
    <ParticleCard
      enableStars={false}
      enableSpotlight={false}
      enableBorderGlow={true}
      particleCount={0}
      glowColor={glowColor}
      clickEffect={false}
      className={`magic-bento-card magic-bento-card--border-glow pricing-card${plan.highlight ? ' pricing-card--featured' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      enableTilt={false}
      enableMagnetism={false}
      style={{
        aspectRatio: 'unset',
        minHeight: '100%',
        height: '100%',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        padding: '0',
        border: plan.highlight
          ? '1px solid rgba(123, 70, 184, 0.28)'
          : '1px solid rgba(58, 38, 84, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        '--glow-x': '50%',
        '--glow-y': '50%',
        '--glow-intensity': '0',
        '--glow-radius': '260px',
      }}
    >
      <div className="pricing-card-inner">
        <div className="pricing-card-top">
          <div className="pricing-card-head">
            <p className="pricing-card-plan">{plan.title}</p>
            {plan.highlight ? (
              <span className="pricing-card-badge">Recomendado</span>
            ) : null}
          </div>
          <div className="pricing-card-price">
            <span className="pricing-card-amount">{plan.price}</span>
            {plan.period ? (
              <span className="pricing-card-period">{plan.period}</span>
            ) : null}
          </div>
          <p className="pricing-card-desc">{plan.description}</p>
        </div>

        <ul className="pricing-card-features">
          {plan.features.map((feature) => (
            <li key={feature} className="pricing-card-feature">
              <span
                className="pricing-card-check"
                style={{ color: `rgba(${glowColor}, 1)` }}
                aria-hidden="true"
              >
                <CheckIcon size={16} aria-hidden />
              </span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <Link
          href={plan.href}
          className={`pricing-card-cta${plan.highlight ? ' pricing-card-cta--primary' : ''}`}
        >
          {plan.buttonText}
        </Link>
      </div>
    </ParticleCard>
  );
};

export default function PricingList() {
  return (
    <div className="container">
      <div className="pricing-grid">
        {pricingData.map((plan) => (
          <PricingCard key={plan.title} plan={plan} />
        ))}
      </div>
    </div>
  );
}

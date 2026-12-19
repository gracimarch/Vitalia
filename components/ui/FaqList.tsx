'use client';

import React, { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { SPRING_LAYOUT } from '@/lib/ease';
import { Collapse } from './motion-primitives';
import { ParticleCard } from './MagicBento';
import { useReducedVisualEffects } from '@/lib/visual-effects';

const faqData = [
  {
    question: "¿Cómo funciona la personalización en Vitalia?",
    answer: "Al crear tu cuenta, respondes unas preguntas breves sobre tus objetivos, hábitos y preferencias. Con eso armamos un plan de bienestar pensado para ti, con sugerencias de alimentación, movimiento y meditación que se ajustan a tu día a día y evolucionan contigo."
  },
  {
    question: "¿Vitalia se adapta a cualquier persona?",
    answer: "Sí. Vitalia está pensada para adaptarse a distintas realidades, ritmos y necesidades. Ya sea que busques empezar de a poco, tengas restricciones alimentarias o movilidad reducida, o quieras cuidar tu salud mental, encontrarás recomendaciones ajustadas a tu situación."
  },
  {
    question: "¿Puedo usar Vitalia gratis o necesito una suscripción?",
    answer: "Puedes empezar gratis. El plan Esencial te da acceso a rutinas de ejercicio, meditaciones, planes de nutrición y artículos del blog. Si en algún momento quieres un acompañamiento más profundo, puedes explorar nuestros planes de suscripción."
  },
  {
    question: "¿Puedo acceder desde cualquier dispositivo?",
    answer: "Sí. Puedes usar Vitalia desde tu computadora, teléfono o tableta, en el momento que te resulte más cómodo, con solo tener conexión a internet."
  }
];

const GLOW_COLORS = ['128, 202, 205', '157, 96, 207', '225, 148, 127'];

const FAQItem = React.memo(function FAQItem({
  index,
  item,
  isOpen,
  onToggle,
}: {
  index: number;
  item: typeof faqData[0];
  isOpen: boolean;
  onToggle: (idx: number) => void;
}) {
  const glowColor = GLOW_COLORS[Math.abs(item.question.length) % 3];
  const reducedEffects = useReducedVisualEffects();

  const handleMouseMove = useCallback((e: MouseEvent, rect?: DOMRect, targetEl?: HTMLElement) => {
    if (reducedEffects) return;
    const target = targetEl ?? (e.currentTarget as HTMLElement | null);
    if (!target) return;
    const r = rect ?? target.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    target.style.setProperty('--glow-x', `${x}%`);
    target.style.setProperty('--glow-y', `${y}%`);
    target.style.setProperty('--glow-intensity', '1');
  }, [reducedEffects]);

  const handleMouseLeave = useCallback((e: MouseEvent, targetEl?: HTMLElement) => {
    (targetEl ?? (e.currentTarget as HTMLElement | null))?.style.setProperty('--glow-intensity', '0');
  }, []);

  return (
    <motion.div
      layout={!reducedEffects}
      transition={reducedEffects ? undefined : SPRING_LAYOUT}
      style={{ marginBottom: '15px' }}
    >
      <ParticleCard
        enableStars={!reducedEffects}
        enableSpotlight={false}
        enableBorderGlow={!reducedEffects}
        disableAnimations={reducedEffects}
        particleCount={8}
        glowColor={glowColor}
        clickEffect={!reducedEffects}
        className={`magic-bento-card${reducedEffects ? '' : ' magic-bento-card--border-glow'}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        tiltMaxAngle={3}
        tiltDuration={0.4}
        style={{
          aspectRatio: 'unset',
          minHeight: 'unset',
          height: 'auto',
          backgroundColor: 'var(--surface)',
          color: 'var(--text-primary)',
          overflow: 'hidden',
          padding: 0,
          border: '1px solid var(--border-default)',
          '--glow-x': '50%',
          '--glow-y': '50%',
          '--glow-intensity': '0',
          '--glow-radius': '300px'
        }}
      >
        <button
          className={`question ${isOpen ? 'active' : ''}`}
          onClick={() => onToggle(index)}
          style={{
            margin: 0,
            backgroundColor: 'transparent',
            border: 'none',
            zIndex: 2,
            position: 'relative',
            color: 'var(--text-primary)',
            fontWeight: 600,
            width: '100%',
            textAlign: 'left',
            cursor: 'pointer'
          }}
          aria-expanded={isOpen}
          aria-controls={`faq-answer-${index}`}
        >
          {item.question}
        </button>

        <Collapse
          open={isOpen}
          id={`faq-answer-${index}`}
          className="answercont"
        >
          <div
            className="answer"
            style={{
              color: 'var(--text-secondary)',
              padding: '0 1.5rem 1.35rem 1.5rem',
              lineHeight: '1.6',
              fontSize: '1.05rem',
              fontFamily: 'var(--font-secondary)',
            }}
          >
            {item.answer}
          </div>
        </Collapse>
      </ParticleCard>
    </motion.div>
  );
});

export default function FaqList() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = useCallback((index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  }, []);

  return (
    <div className="faq-list">
      {faqData.map((item, index) => (
        <FAQItem
          key={index}
          index={index}
          item={item}
          isOpen={openIndex === index}
          onToggle={toggleFAQ}
        />
      ))}
    </div>
  );
}

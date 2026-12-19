'use client';

import React, { useRef, useEffect, useCallback, useState, ReactNode } from 'react';
import { useReducedVisualEffects } from '@/lib/visual-effects';
import './MagicBento.css';

const DEFAULT_PARTICLE_COUNT = 12;
const DEFAULT_SPOTLIGHT_RADIUS = 300;
const DEFAULT_GLOW_COLOR = '132, 0, 255';
const MOBILE_BREAKPOINT = 768;

type GsapInstance = typeof import('gsap').default;

let gsapPromise: Promise<GsapInstance> | null = null;
function loadGsap(): Promise<GsapInstance> {
  if (!gsapPromise) {
    gsapPromise = import('gsap').then((m) => m.default);
  }
  return gsapPromise;
}

export interface CardData {
  color?: string;
  title?: string;
  description?: string;
  label?: string;
  glowColor?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  className?: string;
  customRender?: () => ReactNode;
  clickEffect?: boolean;
}

const defaultCardData: CardData[] = [
  {
    title: 'Planes personalizados',
    description: 'Recomendaciones adaptadas a tu estilo de vida, preferencias y objetivos',
    label: 'Bienestar a tu medida',
    glowColor: '128, 202, 205',
  },
  {
    title: 'Cuerpo y mente',
    description: 'Meditaciones guiadas y rutinas de movimiento adaptadas a tu ritmo',
    label: 'Equilibrio',
    glowColor: '157, 96, 207',
  },
  {
    title: 'Viti, tu guía virtual',
    description: 'Orientación cercana y general sobre bienestar, disponible cuando la necesites.',
    label: 'Acompañamiento',
    glowColor: '225, 148, 127',
  },
  {
    title: '+100 recursos',
    description: 'Rutinas, artículos, meditaciones y planes de alimentación para explorar sin presiones',
    label: 'Biblioteca',
    glowColor: '225, 148, 127',
  },
  {
    title: 'Contenido confiable',
    description: 'Material elaborado y revisado por especialistas en salud y bienestar',
    label: 'Información verificada',
    glowColor: '174, 125, 215',
  },
  {
    title: 'Blog educativo',
    description: 'Artículos y guías prácticas sobre distintos aspectos del autocuidado',
    label: 'Lecturas',
    glowColor: '128, 202, 205',
  },
];

const createParticleElement = (x: number, y: number, color = DEFAULT_GLOW_COLOR) => {
  const el = document.createElement('div');
  el.className = 'particle';
  el.style.cssText = `
    position: absolute;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: rgba(${color}, 1);
    box-shadow: 0 0 6px rgba(${color}, 0.6);
    pointer-events: none;
    z-index: 100;
    left: ${x}px;
    top: ${y}px;
  `;
  return el;
};

const calculateSpotlightValues = (radius: number) => ({
  proximity: radius * 0.5,
  fadeDistance: radius * 0.75,
});

const updateCardGlowProperties = (
  card: HTMLElement,
  rect: DOMRect,
  mouseX: number,
  mouseY: number,
  glow: number,
  radius: number
) => {
  const relativeX = ((mouseX - rect.left) / rect.width) * 100;
  const relativeY = ((mouseY - rect.top) / rect.height) * 100;

  card.style.setProperty('--glow-x', `${relativeX}%`);
  card.style.setProperty('--glow-y', `${relativeY}%`);
  card.style.setProperty('--glow-intensity', glow.toString());
  card.style.setProperty('--glow-radius', `${radius}px`);
};

export interface ParticleCardProps {
  children?: ReactNode;
  className?: string;
  disableAnimations?: boolean;
  style?:
    | React.CSSProperties
    | (React.CSSProperties & Record<`--${string}`, string | number | undefined>);
  particleCount?: number;
  glowColor?: string;
  enableTilt?: boolean;
  clickEffect?: boolean;
  enableMagnetism?: boolean;
  tiltMaxAngle?: number;
  tiltDuration?: number;
  onMouseMove?: (e: MouseEvent, rect?: DOMRect, targetEl?: HTMLElement) => void;
  onMouseLeave?: (e: MouseEvent, targetEl?: HTMLElement) => void;
  enableSpotlight?: boolean;
  enableBorderGlow?: boolean;
  enableStars?: boolean;
  onClick?: () => void;
}

export const ParticleCard = ({
  children,
  className = '',
  disableAnimations = false,
  style,
  particleCount = DEFAULT_PARTICLE_COUNT,
  glowColor = DEFAULT_GLOW_COLOR,
  enableTilt = true,
  clickEffect = false,
  enableMagnetism = false,
  tiltMaxAngle = 10,
  tiltDuration = 0.1,
  onMouseMove,
  onMouseLeave,
  enableSpotlight: _enableSpotlight,
  enableBorderGlow: _enableBorderGlow,
  enableStars: _enableStars,
  onClick,
}: ParticleCardProps) => {
  void _enableSpotlight;
  void _enableBorderGlow;
  void _enableStars;
  const cardRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLElement[]>([]);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const isHoveredRef = useRef(false);
  const memoizedParticles = useRef<HTMLElement[]>([]);
  const particlesInitialized = useRef(false);
  const magnetismAnimationRef = useRef<ReturnType<GsapInstance['to']> | null>(null);
  const gsapRef = useRef<GsapInstance | null>(null);
  const onMouseMoveRef = useRef(onMouseMove);
  const onMouseLeaveRef = useRef(onMouseLeave);
  const reducedEffects = useReducedVisualEffects();
  const effectiveDisableAnimations = disableAnimations || reducedEffects;

  useEffect(() => {
    onMouseMoveRef.current = onMouseMove;
    onMouseLeaveRef.current = onMouseLeave;
  });

  const initializeParticles = useCallback(() => {
    if (particlesInitialized.current || !cardRef.current) return;
    const { width, height } = cardRef.current.getBoundingClientRect();
    memoizedParticles.current = Array.from({ length: particleCount }, () =>
      createParticleElement(Math.random() * width, Math.random() * height, glowColor)
    );
    particlesInitialized.current = true;
  }, [particleCount, glowColor]);

  const clearAllParticles = useCallback(() => {
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
    magnetismAnimationRef.current?.kill();

    const gsap = gsapRef.current;
    particlesRef.current.forEach((particle) => {
      if (gsap) {
        gsap.to(particle, {
          scale: 0,
          opacity: 0,
          duration: 0.3,
          ease: 'back.in(1.7)',
          onComplete: () => {
            particle.parentNode?.removeChild(particle);
          },
        });
      } else {
        particle.parentNode?.removeChild(particle);
      }
    });
    particlesRef.current = [];
  }, []);

  const animateParticles = useCallback(async () => {
    if (!cardRef.current || !isHoveredRef.current) return;
    if (!particlesInitialized.current) initializeParticles();
    const gsap = gsapRef.current ?? (await loadGsap());
    gsapRef.current = gsap;
    if (!cardRef.current || !isHoveredRef.current) return;

    memoizedParticles.current.forEach((particle, index) => {
      const timeoutId = setTimeout(() => {
        if (!isHoveredRef.current || !cardRef.current) return;

        const clone = particle.cloneNode(true) as HTMLElement;
        cardRef.current.appendChild(clone);
        particlesRef.current.push(clone);

        gsap.fromTo(clone, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.7)' });

        gsap.to(clone, {
          x: (Math.random() - 0.5) * 100,
          y: (Math.random() - 0.5) * 100,
          rotation: Math.random() * 360,
          duration: 2 + Math.random() * 2,
          ease: 'none',
          repeat: -1,
          yoyo: true,
        });

        gsap.to(clone, {
          opacity: 0.3,
          duration: 1.5,
          ease: 'power2.inOut',
          repeat: -1,
          yoyo: true,
        });
      }, index * 100);

      timeoutsRef.current.push(timeoutId);
    });
  }, [initializeParticles]);

  useEffect(() => {
    if (effectiveDisableAnimations || !cardRef.current) return;
    const element = cardRef.current;
    let cancelled = false;
    let cachedRect: DOMRect | null = null;
    let moveRaf = 0;
    let lastEvent: MouseEvent | null = null;

    const invalidateRect = () => {
      cachedRect = null;
    };

    const handleMouseEnter = () => {
      isHoveredRef.current = true;
      cachedRect = element.getBoundingClientRect();
      animateParticles();
      const applyTilt = (gsap: GsapInstance) => {
        if (cancelled || !isHoveredRef.current || !enableTilt) return;
        gsap.to(element, {
          rotateX: tiltMaxAngle / 2,
          rotateY: tiltMaxAngle / 2,
          duration: 0.3,
          ease: 'power2.out',
          transformPerspective: 1000,
        });
      };
      if (gsapRef.current) {
        applyTilt(gsapRef.current);
      } else {
        loadGsap().then((g) => {
          if (cancelled) return;
          gsapRef.current = g;
          applyTilt(g);
        });
      }
    };

    const handleMouseLeaveInner = (e: MouseEvent) => {
      isHoveredRef.current = false;
      cachedRect = null;
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
      }
      clearAllParticles();
      const gsap = gsapRef.current;
      if (gsap) {
        if (enableTilt) {
          gsap.to(element, {
            rotateX: 0,
            rotateY: 0,
            duration: tiltDuration,
            ease: 'power2.out',
            onComplete: () => {
              gsap.set(element, { clearProps: 'rotateX,rotateY,transformPerspective,transform' });
            },
          });
        }
        if (enableMagnetism) {
          gsap.to(element, { x: 0, y: 0, duration: 0.3, ease: 'power2.out' });
        }
      }
      if (onMouseLeaveRef.current) onMouseLeaveRef.current(e, element);
    };

    const processMouseMove = () => {
      moveRaf = 0;
      const e = lastEvent;
      if (!e || !isHoveredRef.current) return;
      if (!cachedRect) cachedRect = element.getBoundingClientRect();
      const rect = cachedRect;

      if (onMouseMoveRef.current) onMouseMoveRef.current(e, rect, element);
      const gsap = gsapRef.current;
      if (!gsap || (!enableTilt && !enableMagnetism)) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      if (enableTilt) {
        const rotateX = ((y - centerY) / centerY) * -tiltMaxAngle;
        const rotateY = ((x - centerX) / centerX) * tiltMaxAngle;
        gsap.to(element, {
          rotateX,
          rotateY,
          duration: tiltDuration,
          ease: 'power2.out',
          transformPerspective: 1000,
        });
      }

      if (enableMagnetism) {
        const magnetX = (x - centerX) * 0.05;
        const magnetY = (y - centerY) * 0.05;
        magnetismAnimationRef.current = gsap.to(element, {
          x: magnetX,
          y: magnetY,
          duration: 0.3,
          ease: 'power2.out',
        });
      }
    };

    const handleMouseMoveInner = (e: MouseEvent) => {
      lastEvent = e;
      if (!moveRaf) {
        moveRaf = requestAnimationFrame(processMouseMove);
      }
    };

    const handleClick = async (e: MouseEvent) => {
      if (!clickEffect) return;
      const gsap = gsapRef.current ?? (await loadGsap());
      gsapRef.current = gsap;
      const rect = cachedRect ?? element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const maxDistance = Math.max(
        Math.hypot(x, y),
        Math.hypot(x - rect.width, y),
        Math.hypot(x, y - rect.height),
        Math.hypot(x - rect.width, y - rect.height)
      );

      const ripple = document.createElement('div');
      ripple.style.cssText = `
        position: absolute;
        width: ${maxDistance * 2}px;
        height: ${maxDistance * 2}px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(${glowColor}, 0.4) 0%, rgba(${glowColor}, 0.2) 30%, transparent 70%);
        left: ${x - maxDistance}px;
        top: ${y - maxDistance}px;
        pointer-events: none;
        z-index: 1000;
      `;
      element.appendChild(ripple);

      gsap.fromTo(
        ripple,
        { scale: 0, opacity: 1 },
        { scale: 1, opacity: 0, duration: 0.8, ease: 'power2.out', onComplete: () => ripple.remove() }
      );
    };

    element.addEventListener('mouseenter', handleMouseEnter);
    element.addEventListener('mouseleave', handleMouseLeaveInner);
    element.addEventListener('mousemove', handleMouseMoveInner, { passive: true });
    element.addEventListener('click', handleClick);
    window.addEventListener('scroll', invalidateRect, { passive: true });
    window.addEventListener('resize', invalidateRect, { passive: true });

    return () => {
      cancelled = true;
      isHoveredRef.current = false;
      if (moveRaf) cancelAnimationFrame(moveRaf);
      element.removeEventListener('mouseenter', handleMouseEnter);
      element.removeEventListener('mouseleave', handleMouseLeaveInner);
      element.removeEventListener('mousemove', handleMouseMoveInner);
      element.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', invalidateRect);
      window.removeEventListener('resize', invalidateRect);
      clearAllParticles();
    };
  }, [
    animateParticles,
    clearAllParticles,
    effectiveDisableAnimations,
    enableTilt,
    enableMagnetism,
    clickEffect,
    glowColor,
    tiltMaxAngle,
    tiltDuration,
  ]);

  return (
    <div
      ref={cardRef}
      className={`${className} particle-container`}
      style={{ ...style, position: 'relative', overflow: 'hidden' }}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

interface GlobalSpotlightProps {
  gridRef: React.RefObject<HTMLDivElement | null>;
  disableAnimations?: boolean;
  enabled?: boolean;
  spotlightRadius?: number;
  glowColor?: string;
}

const GlobalSpotlight = ({
  gridRef,
  disableAnimations = false,
  enabled = true,
  spotlightRadius = DEFAULT_SPOTLIGHT_RADIUS,
  glowColor = DEFAULT_GLOW_COLOR,
}: GlobalSpotlightProps) => {
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (disableAnimations || !gridRef?.current || !enabled) return;
    const section = gridRef.current.closest('.bento-section') as HTMLElement | null;
    if (!section) return;

    let cancelled = false;
    let gsapInst: GsapInstance | null = null;
    loadGsap().then((g) => {
      if (!cancelled) {
        gsapInst = g;
        g.set(spotlight, { xPercent: -50, yPercent: -50 });
      }
    });

    const spotlight = document.createElement('div');
    spotlight.className = 'global-spotlight';
    spotlight.style.cssText = `
      position: fixed;
      left: 0;
      top: 0;
      width: 800px;
      height: 800px;
      border-radius: 50%;
      pointer-events: none;
      background: radial-gradient(circle,
        rgba(${glowColor}, 0.15) 0%,
        rgba(${glowColor}, 0.08) 15%,
        rgba(${glowColor}, 0.04) 25%,
        rgba(${glowColor}, 0.02) 40%,
        rgba(${glowColor}, 0.01) 65%,
        transparent 70%
      );
      z-index: 200;
      opacity: 0;
      transform: translate(-50%, -50%);
      mix-blend-mode: screen;
    `;
    document.body.appendChild(spotlight);
    spotlightRef.current = spotlight;

    let cards: HTMLElement[] = [];
    let cardRects: DOMRect[] = [];
    let moveRaf = 0;
    let pendingClientX = 0;
    let pendingClientY = 0;
    let isInside = false;

    const refreshRects = () => {
      cards = Array.from(gridRef.current?.querySelectorAll('.magic-bento-card') ?? []);
      cardRects = cards.map((c) => c.getBoundingClientRect());
    };

    const invalidateRects = () => {
      cardRects = [];
    };

    const flushMove = () => {
      moveRaf = 0;
      if (!isInside || !spotlightRef.current) return;
      if (cardRects.length !== cards.length || cardRects.length === 0) {
        refreshRects();
      }

      const { proximity, fadeDistance } = calculateSpotlightValues(spotlightRadius);
      let minDistance = Infinity;

      for (let i = 0; i < cards.length; i++) {
        const cardElement = cards[i];
        const cardRect = cardRects[i];
        const centerX = cardRect.left + cardRect.width / 2;
        const centerY = cardRect.top + cardRect.height / 2;
        const distance =
          Math.hypot(pendingClientX - centerX, pendingClientY - centerY) -
          Math.max(cardRect.width, cardRect.height) / 2;
        const effectiveDistance = Math.max(0, distance);

        minDistance = Math.min(minDistance, effectiveDistance);

        let glowIntensity = 0;
        if (effectiveDistance <= proximity) {
          glowIntensity = 1;
        } else if (effectiveDistance <= fadeDistance) {
          glowIntensity = (fadeDistance - effectiveDistance) / (fadeDistance - proximity);
        }

        updateCardGlowProperties(
          cardElement,
          cardRect,
          pendingClientX,
          pendingClientY,
          glowIntensity,
          spotlightRadius
        );
      }

      const targetOpacity =
        minDistance <= proximity
          ? 0.8
          : minDistance <= fadeDistance
          ? ((fadeDistance - minDistance) / (fadeDistance - proximity)) * 0.8
          : 0;

      if (gsapInst) {
        gsapInst.to(spotlightRef.current, {
          x: pendingClientX,
          y: pendingClientY,
          xPercent: -50,
          yPercent: -50,
          duration: 0.1,
          ease: 'power2.out',
        });
        gsapInst.to(spotlightRef.current, {
          opacity: targetOpacity,
          duration: targetOpacity > 0 ? 0.2 : 0.5,
          ease: 'power2.out',
        });
      }
    };

    const handleMouseEnter = () => {
      isInside = true;
      refreshRects();
    };

    const handleMouseMove = (e: MouseEvent) => {
      isInside = true;
      pendingClientX = e.clientX;
      pendingClientY = e.clientY;
      if (!moveRaf) {
        moveRaf = requestAnimationFrame(flushMove);
      }
    };

    const handleMouseLeave = () => {
      isInside = false;
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
      }
      for (let i = 0; i < cards.length; i++) {
        cards[i].style.setProperty('--glow-intensity', '0');
      }
      if (spotlightRef.current && gsapInst) {
        gsapInst.to(spotlightRef.current, { opacity: 0, duration: 0.3, ease: 'power2.out' });
      }
    };

    section.addEventListener('mouseenter', handleMouseEnter);
    section.addEventListener('mousemove', handleMouseMove, { passive: true });
    section.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('scroll', invalidateRects, { passive: true });
    window.addEventListener('resize', invalidateRects, { passive: true });

    return () => {
      cancelled = true;
      if (moveRaf) cancelAnimationFrame(moveRaf);
      section.removeEventListener('mouseenter', handleMouseEnter);
      section.removeEventListener('mousemove', handleMouseMove);
      section.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('scroll', invalidateRects);
      window.removeEventListener('resize', invalidateRects);
      spotlightRef.current?.parentNode?.removeChild(spotlightRef.current);
    };
  }, [gridRef, disableAnimations, enabled, spotlightRadius, glowColor]);

  return null;
};

const BentoCardGrid = ({ children, gridRef }: { children: ReactNode; gridRef: React.RefObject<HTMLDivElement | null> }) => (
  <div className="card-grid bento-section" ref={gridRef}>
    {children}
  </div>
);

const useMobileDetection = () => {
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
};

interface MagicBentoProps {
  cards?: CardData[];
  textAutoHide?: boolean;
  enableStars?: boolean;
  enableSpotlight?: boolean;
  enableBorderGlow?: boolean;
  disableAnimations?: boolean;
  spotlightRadius?: number;
  particleCount?: number;
  enableTilt?: boolean;
  glowColor?: string;
  clickEffect?: boolean;
  enableMagnetism?: boolean;
}

export default function MagicBento({
  cards = defaultCardData,
  textAutoHide = true,
  enableStars = true,
  enableSpotlight = true,
  enableBorderGlow = true,
  disableAnimations = false,
  spotlightRadius = DEFAULT_SPOTLIGHT_RADIUS,
  particleCount = DEFAULT_PARTICLE_COUNT,
  enableTilt = false,
  glowColor = DEFAULT_GLOW_COLOR,
  clickEffect = true,
  enableMagnetism = true,
}: MagicBentoProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const isMobile = useMobileDetection();
  const reducedEffects = useReducedVisualEffects();
  const shouldDisableAnimations = disableAnimations || isMobile || reducedEffects;

  return (
    <React.Fragment>
      {enableSpotlight && (
        <GlobalSpotlight
          gridRef={gridRef}
          disableAnimations={shouldDisableAnimations}
          enabled={enableSpotlight}
          spotlightRadius={spotlightRadius}
          glowColor={glowColor}
        />
      )}

      <BentoCardGrid gridRef={gridRef}>
        {cards.map((card, index) => {
          const effectiveGlowColor = card.glowColor || glowColor;
          const baseClassName = `magic-bento-card ${textAutoHide ? 'magic-bento-card--text-autohide' : ''} ${enableBorderGlow ? 'magic-bento-card--border-glow' : ''}`;
          const cardProps = {
            className: baseClassName,
            style: {
              ...(card.color ? { backgroundColor: card.color } : {}),
              '--glow-color': effectiveGlowColor,
              cursor: card.onClick ? 'pointer' : 'default',
              ...card.style,
            } as React.CSSProperties,
            onClick: card.onClick,
          };

          if (card.customRender) {
            if (enableStars) {
              return (
                <ParticleCard
                  key={index}
                  {...cardProps}
                  disableAnimations={shouldDisableAnimations}
                  particleCount={particleCount}
                  glowColor={effectiveGlowColor}
                  enableTilt={enableTilt}
                  clickEffect={card.clickEffect !== undefined ? card.clickEffect : clickEffect}
                  enableMagnetism={enableMagnetism}
                  className={`${baseClassName} ${card.className || ''}`}
                >
                  {card.customRender()}
                </ParticleCard>
              );
            }
            return (
              <div key={index} {...cardProps} className={`${baseClassName} ${card.className || ''}`}>
                {card.customRender()}
              </div>
            );
          }

          if (enableStars) {
            return (
              <ParticleCard
                key={index}
                {...cardProps}
                disableAnimations={shouldDisableAnimations}
                particleCount={particleCount}
                glowColor={effectiveGlowColor}
                enableTilt={enableTilt}
                clickEffect={clickEffect}
                enableMagnetism={enableMagnetism}
              >
                <div className="magic-bento-card__header">
                  <div className="magic-bento-card__label">{card.label}</div>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: `rgb(${effectiveGlowColor})` }}></div>
                </div>
                <div className="magic-bento-card__content">
                <h3 className="magic-bento-card__title" style={{ fontWeight: 'bold' }}>{card.title}</h3>
                  <p className="magic-bento-card__description">{card.description}</p>
                </div>
              </ParticleCard>
            );
          }

          return (
            <div key={index} {...cardProps}>
              <div className="magic-bento-card__header">
                <div className="magic-bento-card__label">{card.label}</div>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: `rgb(${effectiveGlowColor})` }}></div>
              </div>
              <div className="magic-bento-card__content">
                <h2 className="magic-bento-card__title" style={{ fontWeight: 'bold' }}>{card.title}</h2>
                <p className="magic-bento-card__description">{card.description}</p>
              </div>
            </div>
          );
        })}
      </BentoCardGrid>
    </React.Fragment>
  );
}

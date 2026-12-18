'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useIconHover } from '@animateicons/react';
import { ArrowLeftIcon } from '@animateicons/react/lucide/arrow-left-icon';
import { DumbbellIcon } from '@animateicons/react/lucide/dumbbell-icon';
import { HeartIcon } from '@animateicons/react/lucide/heart-icon';
import { LeafIcon } from '@animateicons/react/lucide/leaf-icon';
import { LightbulbIcon } from '@animateicons/react/lucide/lightbulb-icon';
import { UtensilsIcon } from '@animateicons/react/lucide/utensils-icon';

const FLOATING_ICONS = [
  { position: 1, Icon: HeartIcon },
  { position: 2, Icon: DumbbellIcon },
  { position: 3, Icon: UtensilsIcon },
  { position: 4, Icon: LeafIcon },
  { position: 5, Icon: LightbulbIcon },
] as const;

export default function NotFoundContent() {
  const router = useRouter();
  const pageRef = useRef<HTMLDivElement>(null);
  const backIconHover = useIconHover();

  // The original 404 was a standalone page with no scrolling.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Magnetic effect for the floating icons (the original "feel").
  useEffect(() => {
    const page = pageRef.current;
    if (!page || !window.matchMedia('(pointer: fine)').matches) return;

    const icons = Array.from(
      page.querySelectorAll<HTMLElement>('.nf404-float-icon')
    );
    const STRENGTH = 0.45;
    const RADIUS = 120;

    const handleMouseMove = (event: MouseEvent) => {
      icons.forEach((icon) => {
        const wrapper = icon.parentElement;
        if (!wrapper) return;

        const rect = wrapper.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dx = event.clientX - centerX;
        const dy = event.clientY - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < RADIUS) {
          const pull =
            Math.pow((RADIUS - distance) / RADIUS, 1.5) * STRENGTH;
          icon.style.transform = `translate(${dx * pull}px, ${dy * pull}px)`;
        } else {
          icon.style.transform = '';
        }
      });
    };

    const handleMouseLeave = () => {
      icons.forEach((icon) => {
        icon.style.transform = '';
      });
    };

    page.addEventListener('mousemove', handleMouseMove);
    page.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      page.removeEventListener('mousemove', handleMouseMove);
      page.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="nf404" ref={pageRef}>
      {/* Floating circles (Gracias style) */}
      {FLOATING_ICONS.map(({ position, Icon }) => (
        <div
          key={position}
          className={`nf404-float nf404-float--${position}`}
          aria-hidden="true"
        >
          <div className={`nf404-float-icon nf404-icon--${position}`}>
            <Icon size={18} />
          </div>
        </div>
      ))}

      {/* Main content */}
      <div className="nf404-container">
        <Link href="/" className="nf404-logo-link" aria-label="Vitalia — Inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/ui/vitalia-logo.svg"
            alt="Vitalia Logo"
            width={121}
            height={28}
          />
        </Link>

        <div className="nf404-code" aria-hidden="true">
          404
        </div>

        <h1 className="nf404-title">
          ¡Oops, <span className="nf404-highlight">página no encontrada!</span>
        </h1>

        <p className="nf404-message">
          La página que buscas fue movida, eliminada o quizás nunca existió. No
          te preocupes, te llevamos de vuelta.
        </p>

        <button type="button" onClick={handleBack} className="nf404-btn-home" {...backIconHover.triggerProps}>
          <ArrowLeftIcon ref={backIconHover.ref} size={17} aria-hidden="true" />
          Volver atrás
        </button>
      </div>

      <style>{`
        .nf404 {
          position: fixed;
          inset: 0;
          z-index: 1100;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: var(--bg-main);
          color: var(--text-color);
          font-family: var(--font-primary);
        }

        .nf404 *,
        .nf404 *::before,
        .nf404 *::after {
          box-sizing: border-box;
        }

        /* ── Main content ── */
        .nf404-container {
          position: relative;
          z-index: 2;
          max-width: 520px;
          padding: 1.5rem;
          text-align: center;
        }

        .nf404-logo-link {
          display: inline-block;
          margin-bottom: 1.75rem;
        }

        .nf404-logo-link img {
          height: 28px;
          width: auto;
          opacity: 0.8;
          filter: brightness(0);
          transition: opacity 0.3s ease;
        }

        .nf404-logo-link:hover img {
          opacity: 1;
        }

        /* ── 404 number ── */
        .nf404-code {
          margin-bottom: 1.25rem;
          font-size: clamp(4.5rem, 16vw, 7.5rem);
          font-weight: 700;
          line-height: 1;
          letter-spacing: -0.03em;
          background: linear-gradient(
            135deg,
            var(--orange-soft) 0%,
            var(--soft-orange) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          user-select: none;
        }

        /* ── Heading ── */
        .nf404-title {
          margin-bottom: 1.25rem;
          font-family: var(--font-secondary);
          font-size: clamp(1.65rem, 4vw, 2.2rem);
          font-weight: 700;
          line-height: 1.2;
          color: var(--text-color);
        }

        .nf404-highlight {
          display: inline-block;
          font-family: var(--font-secondary);
          font-size: inherit;
          font-style: italic;
          font-weight: 700;
          background-image: linear-gradient(
            135deg,
            var(--soft-orange),
            var(--purple-light),
            var(--cyan)
          );
          background-size: 200% 100%;
          color: transparent;
          -webkit-background-clip: text;
          background-clip: text;
          animation: nf404GradientShift 4s ease-in-out infinite alternate;
        }

        @keyframes nf404GradientShift {
          0% {
            background-position: 0% 50%;
          }

          100% {
            background-position: 100% 50%;
          }
        }

        /* ── Description ── */
        .nf404-message {
          max-width: 410px;
          margin: 0 auto 2rem;
          font-family: var(--font-primary);
          font-size: 0.95rem;
          font-weight: 400;
          line-height: 1.65;
          color: var(--text-muted);
          opacity: 0.9;
        }

        /* ── Back button ── */
        .nf404-btn-home {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          margin-top: 1rem;
          padding: 15px 34px;
          border: none;
          border-radius: var(--radius-full);
          background: linear-gradient(
            135deg,
            var(--orange-soft),
            var(--soft-orange)
          );
          box-shadow: 0 4px 18px rgba(218, 123, 100, 0.28);
          color: var(--white);
          font-family: var(--font-primary);
          font-size: 0.925rem;
          font-weight: 600;
          cursor: pointer;
          transition: all var(--transition-slow);
        }

        .nf404-btn-home:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 26px rgba(218, 123, 100, 0.4);
        }

        .nf404-btn-home svg {
          width: 17px;
          height: 17px;
          flex-shrink: 0;
        }

        /* ── Floating circles ── */
        .nf404-float {
          position: absolute;
          z-index: 1;
        }

        .nf404-float-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: var(--white);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
          transition: transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          will-change: transform;
        }

        .nf404-icon--1 {
          width: 52px;
          height: 52px;
          background: linear-gradient(135deg, var(--purple-light), var(--purple));
        }

        .nf404-icon--2 {
          width: 44px;
          height: 44px;
          border: 2px solid var(--cyan);
          background: var(--white);
          color: var(--cyan-hover);
        }

        .nf404-icon--3 {
          width: 56px;
          height: 56px;
          background: linear-gradient(
            135deg,
            var(--orange-soft),
            var(--soft-orange)
          );
        }

        .nf404-icon--4 {
          width: 46px;
          height: 46px;
          border: 2px solid var(--navy-border);
          background: var(--white);
          color: var(--navy);
        }

        .nf404-icon--5 {
          width: 40px;
          height: 40px;
          border: 2px solid var(--soft-orange);
          background: var(--white);
          color: var(--soft-orange-dark);
        }

        .nf404-float-icon svg {
          display: block;
          width: 18px;
          height: 18px;
        }

        .nf404-float--1 {
          top: 15%;
          right: 15%;
          animation: nf404FloatAnim1 4s ease-in-out infinite alternate;
        }

        .nf404-float--2 {
          bottom: 20%;
          left: 10%;
          animation: nf404FloatAnim2 3.5s ease-in-out infinite alternate;
        }

        .nf404-float--3 {
          top: 20%;
          left: 15%;
          animation: nf404FloatAnim3 4.5s ease-in-out infinite alternate;
        }

        .nf404-float--4 {
          bottom: 15%;
          right: 12%;
          animation: nf404FloatAnim4 3.8s ease-in-out infinite alternate;
        }

        .nf404-float--5 {
          top: 10%;
          left: 40%;
          animation: nf404FloatAnim5 3.2s ease-in-out infinite alternate;
        }

        @keyframes nf404FloatAnim1 {
          from {
            transform: translate(0, 0) rotate(0deg);
          }

          to {
            transform: translate(-10px, 15px) rotate(10deg);
          }
        }

        @keyframes nf404FloatAnim2 {
          from {
            transform: translate(0, 0) rotate(-5deg);
          }

          to {
            transform: translate(15px, -10px) rotate(5deg);
          }
        }

        @keyframes nf404FloatAnim3 {
          from {
            transform: translate(0, 0) scale(1);
          }

          to {
            transform: translate(-15px, -15px) scale(1.05);
          }
        }

        @keyframes nf404FloatAnim4 {
          from {
            transform: translate(0, 0) rotate(0);
          }

          to {
            transform: translate(10px, 10px) rotate(-10deg);
          }
        }

        @keyframes nf404FloatAnim5 {
          from {
            transform: translate(0, 0);
          }

          to {
            transform: translate(0, 20px);
          }
        }

        /* ── Responsive ── */
        @media (max-width: 768px) {
          .nf404-container {
            padding: 1.25rem;
          }

          .nf404-logo-link {
            margin-bottom: 1.4rem;
          }

          .nf404-logo-link img {
            height: 24px;
          }

          .nf404-code {
            margin-bottom: 0.85rem;
            font-size: 4.75rem;
          }

          .nf404-title {
            margin-bottom: 1rem;
            font-size: 1.55rem;
          }

          .nf404-message {
            margin-bottom: 1.5rem;
            font-size: 0.9rem;
          }

          .nf404-btn-home {
            margin-top: 0.8rem;
            padding: 13px 28px;
            font-size: 0.875rem;
          }

          .nf404-float-icon {
            width: 34px !important;
            height: 34px !important;
          }

          .nf404-float-icon svg {
            width: 15px;
            height: 15px;
          }

          .nf404-float--1 {
            top: 10%;
            right: 5%;
          }

          .nf404-float--2 {
            bottom: 10%;
            left: 5%;
          }

          .nf404-float--3 {
            top: 15%;
            left: 8%;
          }

          .nf404-float--4 {
            bottom: 15%;
            right: 5%;
          }

          .nf404-float--5 {
            top: 8%;
            left: 25%;
          }
        }
      `}</style>
    </div>
  );
}

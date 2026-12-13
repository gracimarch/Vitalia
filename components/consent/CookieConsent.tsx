'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FADE_EXIT, SPRING_MODAL } from '@/lib/ease';
import {
  CookieIcon,
  LockIcon,
  ShieldCheckIcon,
  XIcon,
} from '@animateicons/react/lucide';
import {
  getConsentServerSnapshot,
  getConsentSnapshot,
  saveConsent,
  subscribeConsent,
  subscribeOpenCookieSettings,
} from '@/lib/consent';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/FormControls';
import './CookieConsent.css';

export default function CookieConsent() {
  const reduce = useReducedMotion() ?? false;
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [preferencesDraft, setPreferencesDraft] = useState(false);
  const [analyticsDraft, setAnalyticsDraft] = useState(false);

  const modalCardRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openModal = () => {
    const current = getConsentSnapshot();
    setPreferencesDraft(current?.preferences ?? false);
    setAnalyticsDraft(current?.analytics ?? false);
    if (typeof document !== 'undefined') {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    previousFocusRef.current?.focus();
    previousFocusRef.current = null;
  };

  useEffect(() => {
    return subscribeOpenCookieSettings(() => {
      openModal();
    });
  }, []);

  useEffect(() => {
    if (!modalOpen) {
      document.body.classList.remove('consent-scroll-lock');
      return;
    }

    document.body.classList.add('consent-scroll-lock');
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeModal();
        return;
      }

      if (event.key === 'Tab' && modalCardRef.current) {
        const focusable = Array.from(
          modalCardRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('consent-scroll-lock');
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen]);

  const handleAcceptAll = () => {
    saveConsent({ preferences: true, analytics: true });
    if (modalOpen) closeModal();
  };

  const handleRejectOptional = () => {
    saveConsent({ preferences: false, analytics: false });
    if (modalOpen) closeModal();
  };

  const handleSaveCustom = () => {
    saveConsent({
      preferences: preferencesDraft,
      analytics: analyticsDraft,
    });
    closeModal();
  };

  const showBanner = consent === null && !modalOpen;

  return (
    <>
      <AnimatePresence>
      {showBanner ? (
        <motion.aside
          className="cookie-banner"
          role="region"
          aria-label="Aviso de cookies y privacidad"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, transition: FADE_EXIT }}
          transition={reduce ? { duration: 0 } : SPRING_MODAL}
        >
          <div className="cookie-banner-main">
            <span className="cookie-banner-icon" aria-hidden>
              <CookieIcon size={20} />
            </span>
            <div className="cookie-banner-copy">
              <h2 className="cookie-banner-title">Tu privacidad en Vitalia</h2>
              <p className="cookie-banner-desc">
                Usamos cookies necesarias para mantener tu sesión y proteger tu
                cuenta. Con tu permiso, también podemos recordar tus preferencias
                en este dispositivo y recopilar estadísticas de uso para mejorar
                Vitalia.{' '}
                <Link href="/privacidad#cookies" className="cookie-banner-link">
                  Ver política de privacidad
                </Link>
              </p>
            </div>
          </div>

          <div className="cookie-banner-actions">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              shape="pill"
              onClick={handleRejectOptional}
            >
              Rechazar opcionales
            </Button>
            <Button
              type="button"
              variant="soft"
              size="sm"
              shape="pill"
              onClick={openModal}
            >
              Personalizar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              shape="pill"
              onClick={handleAcceptAll}
            >
              Aceptar todo
            </Button>
          </div>
        </motion.aside>
      ) : null}
      </AnimatePresence>

      <AnimatePresence>
      {modalOpen ? (
        <motion.div
          className="cookie-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          aria-describedby="cookie-modal-subtitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.2 }}
        >
          <motion.div
            className="cookie-modal-backdrop"
            onClick={closeModal}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.2 }}
          />
          <motion.div
            className="cookie-modal-card"
            ref={modalCardRef}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98, transition: FADE_EXIT }}
            transition={reduce ? { duration: 0 } : SPRING_MODAL}
          >
            <header className="cookie-modal-head">
              <div className="cookie-modal-head-copy">
                <span className="cookie-banner-icon" aria-hidden>
                  <ShieldCheckIcon size={20} />
                </span>
                <div>
                  <h2 className="cookie-modal-title" id="cookie-modal-title">
                    Configuración de cookies y privacidad
                  </h2>
                  <p className="cookie-modal-subtitle" id="cookie-modal-subtitle">
                    Elige qué categorías opcionales quieres permitir. Puedes
                    cambiar o retirar tu consentimiento en cualquier momento.
                  </p>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="cookie-modal-close"
                aria-label="Cerrar configuración de cookies"
                onClick={closeModal}
              >
                <XIcon size={18} aria-hidden />
              </button>
            </header>

            <div className="cookie-modal-body">
              <section
                className="cookie-category cookie-category--locked"
                aria-labelledby="cookie-cat-necessary"
              >
                <div className="cookie-category-head">
                  <div className="cookie-category-label">
                    <span className="cookie-category-icon" aria-hidden>
                      <LockIcon size={16} />
                    </span>
                    <h3 className="cookie-category-title" id="cookie-cat-necessary">
                      Necesarias
                    </h3>
                    <span className="cookie-category-badge">Siempre activas</span>
                  </div>
                </div>
                <p className="cookie-category-desc">
                  Permiten el funcionamiento básico de Vitalia, gestionar tu
                  sesión y guardar tus preferencias de consentimiento. Son
                  indispensables para utilizar la plataforma.
                </p>
              </section>

              <section
                className="cookie-category"
                aria-label="Categoría Preferencias"
              >
                <Toggle
                  id="consent-toggle-preferences"
                  title="Preferencias"
                  description="Permiten recordar ajustes de personalización en este dispositivo."
                  checked={preferencesDraft}
                  onChange={setPreferencesDraft}
                />
              </section>

              <section
                className="cookie-category"
                aria-label="Categoría Analítica"
              >
                <Toggle
                  id="consent-toggle-analytics"
                  title="Analítica"
                  description="Nos permite conocer cómo se utiliza Vitalia mediante estadísticas generales de uso, para evaluar su funcionamiento y mejorar la experiencia."
                  checked={analyticsDraft}
                  onChange={setAnalyticsDraft}
                />
                <p className="cookie-category-desc">
                  No utilizamos esta categoría para recopilar información personal
                  ni contenido ingresado por las personas usuarias.
                </p>
              </section>

              <p className="cookie-modal-note">
                Más información en nuestra{' '}
                <Link
                  href="/privacidad#cookies"
                  className="cookie-banner-link"
                  onClick={closeModal}
                >
                  Política de Privacidad
                </Link>
                .
              </p>
            </div>

            <footer className="cookie-modal-footer">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                shape="pill"
                onClick={handleRejectOptional}
              >
                Rechazar opcionales
              </Button>
              <div className="cookie-modal-footer-right">
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  shape="pill"
                  onClick={handleSaveCustom}
                >
                  Guardar preferencias
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  shape="pill"
                  onClick={handleAcceptAll}
                >
                  Aceptar todo
                </Button>
              </div>
            </footer>
          </motion.div>
        </motion.div>
      ) : null}
      </AnimatePresence>
    </>
  );
}

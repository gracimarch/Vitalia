"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FADE_BASE,
  FADE_EXIT,
  SPRING_COLLAPSE,
  SPRING_MODAL,
} from "@/lib/ease";
import { ChevronDownIcon } from "@animateicons/react/lucide/chevron-down-icon";
import { CookieIcon } from "@animateicons/react/lucide/cookie-icon";
import { XIcon } from "@animateicons/react/lucide/x-icon";
import {
  getConsentServerSnapshot,
  getConsentSnapshot,
  saveConsent,
  subscribeConsent,
  subscribeOpenCookieSettings,
} from "@/lib/consent";
import { Button } from "@/components/ui/Button";
import "./CookieConsent.css";

interface CategoryRowProps {
  id: string;
  title: string;
  description: string;
  note?: string;
  badge?: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}

function CategoryRow({
  id,
  title,
  description,
  note,
  badge,
  checked,
  disabled = false,
  onChange,
}: CategoryRowProps) {
  return (
    <div className={`cookie-cat${disabled ? " is-locked" : ""}`}>
      <div className="cookie-cat-copy">
        <div className="cookie-cat-head">
          <label className="cookie-cat-title" htmlFor={id}>
            {title}
          </label>
          {badge ? <span className="cookie-cat-badge">{badge}</span> : null}
        </div>
        <p className="cookie-cat-desc">{description}</p>
        {note ? <p className="cookie-cat-note">{note}</p> : null}
      </div>
      <label className="cookie-switch" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.checked)}
        />
        <span className="cookie-switch-track" aria-hidden>
          <span className="cookie-switch-thumb" />
        </span>
      </label>
    </div>
  );
}

export default function CookieConsent() {
  const reduce = useReducedMotion() ?? false;
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferencesExpanded, setPreferencesExpanded] = useState(false);
  const [preferencesDraft, setPreferencesDraft] = useState(false);
  const [analyticsDraft, setAnalyticsDraft] = useState(false);

  const cardRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const preferencesPanelId = useId();

  const restoreFocus = useCallback(() => {
    previousFocusRef.current?.focus();
    previousFocusRef.current = null;
  }, []);

  const openSettings = useCallback(() => {
    const current = getConsentSnapshot();
    setPreferencesDraft(current?.preferences ?? false);
    setAnalyticsDraft(current?.analytics ?? false);
    if (typeof document !== "undefined") {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }
    setPreferencesExpanded(true);
    setSettingsOpen(true);
  }, []);

  useEffect(() => {
    return subscribeOpenCookieSettings(() => {
      openSettings();
    });
  }, [openSettings]);

  useEffect(() => {
    if (!settingsOpen) return;

    cardRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSettingsOpen(false);
      restoreFocus();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [settingsOpen, restoreFocus]);

  const dismissCard = useCallback(() => {
    if (!settingsOpen) return;
    setSettingsOpen(false);
    restoreFocus();
  }, [settingsOpen, restoreFocus]);

  const handleAcceptAll = () => {
    saveConsent({ preferences: true, analytics: true });
    dismissCard();
  };

  const handleRejectOptional = () => {
    saveConsent({ preferences: false, analytics: false });
    dismissCard();
  };

  const handleSaveCustom = () => {
    saveConsent({
      preferences: preferencesDraft,
      analytics: analyticsDraft,
    });
    dismissCard();
  };

  const showCard = consent === null || settingsOpen;
  const canDismissWithoutSaving = consent !== null && settingsOpen;

  return (
    <AnimatePresence>
      {showCard ? (
        <motion.aside
          ref={cardRef}
          className="cookie-card"
          role="dialog"
          aria-modal="false"
          aria-label="Configuración de cookies y privacidad"
          tabIndex={-1}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, y: 16, transition: FADE_EXIT }
          }
          transition={reduce ? { duration: 0 } : SPRING_MODAL}
        >
          <header className="cookie-card-head">
            <div className="cookie-card-head-top">
              <div className="cookie-card-title-row">
                <span className="cookie-card-icon" aria-hidden>
                  <CookieIcon size={16} />
                </span>
                <h2 className="cookie-card-title">Tu privacidad en Vitalia</h2>
              </div>
              {canDismissWithoutSaving ? (
                <button
                  type="button"
                  className="cookie-card-close"
                  onClick={dismissCard}
                  aria-label="Cerrar configuración de cookies"
                >
                  <XIcon size={18} aria-hidden />
                </button>
              ) : null}
            </div>
            <p className="cookie-card-desc">
              Usamos cookies necesarias para que Vitalia funcione y proteja tu
              cuenta. Con tu permiso, también recordamos tus preferencias y
              medimos el uso de forma agregada para mejorar la experiencia.{" "}
              <Link href="/privacidad#cookies" className="cookie-card-link">
                Política de privacidad
              </Link>
            </p>
          </header>

          <AnimatePresence initial={false}>
            {preferencesExpanded ? (
              <motion.div
                key="cookie-preferences"
                id={preferencesPanelId}
                className="cookie-card-preferences"
                initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : SPRING_COLLAPSE}
              >
                <motion.div
                  className="cookie-preferences-inner"
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4, transition: FADE_EXIT }
                  }
                  transition={reduce ? { duration: 0 } : FADE_BASE}
                >
                  <CategoryRow
                    id="consent-toggle-necessary"
                    title="Necesarias"
                    badge="Siempre activas"
                    description="Permiten el funcionamiento básico de Vitalia, gestionar tu sesión y guardar tus preferencias de consentimiento. Son indispensables para utilizar la plataforma."
                    checked
                    disabled
                  />

                  <CategoryRow
                    id="consent-toggle-preferences"
                    title="Preferencias"
                    description="Permiten recordar ajustes de personalización en este dispositivo."
                    checked={preferencesDraft}
                    onChange={setPreferencesDraft}
                  />

                  <CategoryRow
                    id="consent-toggle-analytics"
                    title="Analítica"
                    description="Nos permite conocer cómo se utiliza Vitalia mediante estadísticas generales de uso, para evaluar su funcionamiento y mejorar la experiencia."
                    note="No utilizamos esta categoría para recopilar información personal ni contenido ingresado por las personas usuarias."
                    checked={analyticsDraft}
                    onChange={setAnalyticsDraft}
                  />
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <footer className="cookie-card-foot">
            <button
              type="button"
              className="cookie-preferences-toggle"
              aria-expanded={preferencesExpanded}
              aria-controls={preferencesPanelId}
              onClick={() => setPreferencesExpanded((open) => !open)}
            >
              Preferencias
              <ChevronDownIcon size={16} aria-hidden />
            </button>

            <div className="cookie-card-actions">
              {preferencesExpanded ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  shape="pill"
                  onClick={handleSaveCustom}
                >
                  Guardar preferencias
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  shape="pill"
                  onClick={handleRejectOptional}
                >
                  Rechazar opcionales
                </Button>
              )}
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
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

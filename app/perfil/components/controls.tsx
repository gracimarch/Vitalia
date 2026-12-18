'use client';

import type { ReactNode } from 'react';
import { useIconHover } from '@animateicons/react';
import { RotateCcwIcon } from '@animateicons/react/lucide/rotate-ccw-icon';
import { SaveIcon } from '@animateicons/react/lucide/save-icon';
import { Button } from '@/components/ui/Button';
import { Banner, Toast } from '@/components/ui/Feedback';
import {
  CheckboxCards,
  CheckboxChips,
  ChoiceCards,
  ChoicePills,
  Field,
  slugify,
  TextInput,
  Toggle,
} from '@/components/ui/FormControls';

export {
  CheckboxCards,
  CheckboxChips,
  ChoiceCards,
  ChoicePills,
  Field,
  slugify,
  TextInput,
  Toggle,
  Banner as ProfileBanner,
  Toast as ProfileToast,
};

export function ProfileSection({
  icon,
  title,
  description,
  tone = 'purple',
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  tone?: 'purple' | 'teal' | 'orange' | 'gold';
  children: ReactNode;
}) {
  return (
    <section className={`profile-section profile-section--${tone}`}>
      <header className="profile-section-head">
        <div className="profile-section-copy">
          <h3 className="profile-section-title">
            <span className="profile-section-title-icon" aria-hidden>
              {icon}
            </span>
            {title}
          </h3>
          {description ? (
            <p className="profile-section-desc">{description}</p>
          ) : null}
        </div>
      </header>
      <div className="profile-section-body">{children}</div>
    </section>
  );
}

export function SaveBar({
  dirty,
  saving,
  errorCount,
  onReset,
}: {
  dirty: boolean;
  saving: boolean;
  errorCount: number;
  onReset: () => void;
}) {
  const resetHover = useIconHover();
  const saveHover = useIconHover();

  if (!dirty && !saving) return null;

  const statusTitle = saving
    ? 'Guardando cambios…'
    : 'Tienes cambios sin guardar';
  const statusText = saving
    ? 'Sincronizando con tu cuenta'
    : errorCount > 0
      ? `${errorCount} campo${errorCount === 1 ? '' : 's'} por revisar`
      : 'Guarda cuando estés listo';

  return (
    <div
      className={`profile-savebar${dirty ? ' is-dirty' : ''}${
        errorCount > 0 ? ' has-errors' : ''
      }`}
    >
      <div className="profile-savebar-status" role="status" aria-live="polite">
        <div>
          <strong>{statusTitle}</strong>
          <span>{statusText}</span>
        </div>
      </div>
      <div className="profile-savebar-actions">
        {dirty ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onReset}
            disabled={saving}
            {...resetHover.triggerProps}
          >
            <RotateCcwIcon ref={resetHover.ref} size={15} aria-hidden />
            Descartar
          </Button>
        ) : null}
        <Button
          type="submit"
          variant="gradient"
          disabled={!dirty}
          loading={saving}
          loadingText="Guardando…"
          {...saveHover.triggerProps}
        >
          <SaveIcon ref={saveHover.ref} size={16} aria-hidden />
          Guardar cambios
        </Button>
      </div>
    </div>
  );
}

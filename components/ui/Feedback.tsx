'use client';

import type { ReactNode } from 'react';
import { useIconHover } from '@animateicons/react';
import { CircleAlertIcon } from '@animateicons/react/lucide/circle-alert-icon';
import { CircleCheckIcon } from '@animateicons/react/lucide/circle-check-icon';
import { InfoIcon } from '@animateicons/react/lucide/info-icon';
import { XIcon } from '@animateicons/react/lucide/x-icon';
import { ZapIcon } from '@animateicons/react/lucide/zap-icon';
import './Feedback.css';

export type BannerTone = 'info' | 'success' | 'error' | 'warning';

export interface BannerProps {
  tone?: BannerTone;
  title?: string;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Banner({
  tone = 'info',
  title,
  icon,
  className,
  children,
}: BannerProps) {
  return (
    <div
      className={`ui-banner ui-banner--${tone}${className ? ` ${className}` : ''}`}
      role="status"
    >
      <span className="ui-banner-icon" aria-hidden>
        {icon ??
          (tone === 'success' ? (
            <CircleCheckIcon size={18} />
          ) : tone === 'error' ? (
            <CircleAlertIcon size={18} />
          ) : (
            <InfoIcon size={18} />
          ))}
      </span>
      <div className="ui-banner-copy">
        {title ? <strong>{title}</strong> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastProps {
  type: ToastType;
  message: string;
  onClose: () => void;
  closeLabel?: string;
}

export function Toast({
  type,
  message,
  onClose,
  closeLabel = 'Cerrar aviso',
}: ToastProps) {
  const closeHover = useIconHover();
  return (
    <div
      className={`ui-toast ui-toast--${type}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="ui-toast-icon" aria-hidden>
        {type === 'success' ? (
          <CircleCheckIcon size={18} />
        ) : type === 'error' ? (
          <CircleAlertIcon size={18} />
        ) : (
          <ZapIcon size={18} />
        )}
      </span>
      <span className="ui-toast-message">{message}</span>
      <button
        type="button"
        className="ui-toast-close"
        onClick={onClose}
        aria-label={closeLabel}
        {...closeHover.triggerProps}
      >
        <XIcon ref={closeHover.ref} size={14} aria-hidden />
      </button>
    </div>
  );
}

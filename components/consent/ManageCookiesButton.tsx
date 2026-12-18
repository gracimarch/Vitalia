'use client';

import { openCookieSettings } from '@/lib/consent';
import { Button } from '@/components/ui/Button';
import { CookieIcon } from '@animateicons/react/lucide/cookie-icon';

export default function ManageCookiesButton({
  className,
  variant = 'soft',
  label = 'Gestionar preferencias de cookies',
}: {
  className?: string;
  variant?: 'soft' | 'ghost' | 'secondary' | 'primary';
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      shape="pill"
      className={className}
      onClick={openCookieSettings}
    >
      <CookieIcon size={15} aria-hidden />
      {label}
    </Button>
  );
}

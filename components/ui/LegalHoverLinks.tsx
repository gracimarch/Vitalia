'use client';

import Link from 'next/link';
import { useIconHover } from '@animateicons/react';
import {
  ArrowRightIcon,
  FileTextIcon,
  MailIcon,
  ShieldCheckIcon,
} from '@animateicons/react/lucide';

export function LegalContactLink({ subject }: { subject: string }) {
  const mailHover = useIconHover();

  return (
    <a
      href={`mailto:vitalia.selfcare@gmail.com?subject=${encodeURIComponent(subject)}`}
      className="legal-contact-btn"
      {...mailHover.triggerProps}
    >
      <MailIcon ref={mailHover.ref} size={16} aria-hidden />
      vitalia.selfcare@gmail.com
    </a>
  );
}

export function LegalCrossLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: 'terms' | 'privacy';
}) {
  const linkHover = useIconHover({
    trigger: [
      { icon: 'left', trigger: 'hover' },
      { icon: 'arrow', trigger: 'hover' },
    ],
  });

  return (
    <Link href={href} className="legal-also-link" {...linkHover.trigger}>
      {icon === 'terms' ? (
        <FileTextIcon {...linkHover.icon.left} size={16} aria-hidden />
      ) : (
        <ShieldCheckIcon {...linkHover.icon.left} size={16} aria-hidden />
      )}
      {label}
      <ArrowRightIcon {...linkHover.icon.arrow} size={16} aria-hidden />
    </Link>
  );
}

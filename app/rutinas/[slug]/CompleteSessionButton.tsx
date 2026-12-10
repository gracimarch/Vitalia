'use client';

import { useState } from 'react';
import { useIconHover } from '@animateicons/react';
import {
  CheckIcon,
  StarIcon,
} from '@animateicons/react/lucide';
import { logSession } from '@/lib/progress';
import { useAuth } from '@/lib/auth-context';
import { recordResourceCompletion } from '@/lib/progress-service';

export default function CompleteSessionButton({
  durationStr,
  slug,
}: {
  durationStr: string;
  slug?: string;
}) {
  const { user } = useAuth();
  const [completed, setCompleted] = useState(false);
  const btnHover = useIconHover();

  const handleComplete = () => {
    if (completed) return;
    const minutes = parseInt(durationStr, 10) || 20;
    logSession(minutes);
    if (user) {
      const resolvedSlug =
        slug ||
        (typeof window !== 'undefined'
          ? window.location.pathname.split('/').filter(Boolean).pop() ?? 'routine'
          : 'routine');
      void recordResourceCompletion(user.uid, 'routine', resolvedSlug, minutes);
    }
    setCompleted(true);
  };

  return (
    <div className="overview-complete-wrap">
      <button
        type="button"
        className={`overview-complete-btn ${completed ? 'is-completed' : ''}`}
        onClick={handleComplete}
        disabled={completed}
        {...btnHover.triggerProps}
      >
        {completed ? <CheckIcon ref={btnHover.ref} size={16} aria-hidden /> : <StarIcon ref={btnHover.ref} size={16} aria-hidden />}
        <span>{completed ? '¡Sesión registrada!' : 'Marcar como completada'}</span>
      </button>
    </div>
  );
}

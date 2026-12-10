'use client';

import { useState } from 'react';
import { useIconHover } from '@animateicons/react';
import {
  CheckIcon,
  StarIcon,
} from '@animateicons/react/lucide';
import { logSession } from '@/lib/progress';

export default function CompleteSessionButton({ durationStr }: { durationStr: string }) {
  const [completed, setCompleted] = useState(false);
  const btnHover = useIconHover();

  const handleComplete = () => {
    if (completed) return;
    const minutes = parseInt(durationStr, 10) || 20;
    logSession(minutes);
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

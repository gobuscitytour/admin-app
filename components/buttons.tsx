'use client';

import { useFormStatus } from 'react-dom';
import { useTransition } from 'react';
import type { ActionState } from '@/lib/types';

export function SubmitButton({
  children,
  pendingText = 'Saving…',
  className = 'btn btn--primary',
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Button that asks for confirmation, then runs a bound server action. */
export function ConfirmButton({
  action,
  confirmText,
  children,
  className = 'btn btn--danger btn--sm',
  onDone,
}: {
  action: () => Promise<ActionState | void>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
  onDone?: (r: ActionState | void) => void;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirmText)) return;
        start(async () => {
          const r = await action();
          if (r && !r.ok && r.message) window.alert(r.message);
          onDone?.(r);
        });
      }}
    >
      {pending ? 'Working…' : children}
    </button>
  );
}

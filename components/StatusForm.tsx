'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/buttons';
import type { ActionState } from '@/lib/types';

/** Status select (+ optional admin notes) bound to a server action. Used by quotes and messages. */
export default function StatusForm({
  action,
  statuses,
  status,
  notes,
  withNotes = false,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  statuses: readonly string[];
  status: string;
  notes?: string;
  withNotes?: boolean;
}) {
  const [state, formAction] = useActionState(action, { ok: false });
  return (
    <form action={formAction} className="stack">
      <div className="field">
        <label htmlFor="status">Status</label>
        <select id="status" name="status" className="select" defaultValue={status} aria-invalid={state.fieldErrors?.status ? true : undefined}>
          {statuses.map((s) => (
            <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        {state.fieldErrors?.status && <span className="error-text">{state.fieldErrors.status}</span>}
      </div>
      {withNotes && (
        <div className="field">
          <label htmlFor="adminNotes">Admin notes</label>
          <textarea id="adminNotes" name="adminNotes" className="textarea" rows={5} defaultValue={notes} placeholder="Private notes, never shown to the customer." />
          {state.fieldErrors?.adminNotes && <span className="error-text">{state.fieldErrors.adminNotes}</span>}
        </div>
      )}
      {state.message && (
        <div className={`alert alert--${state.ok ? 'ok' : 'error'}`} role={state.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
          <p>{state.message}</p>
        </div>
      )}
      <div><SubmitButton className="btn btn--navy">Save</SubmitButton></div>
    </form>
  );
}

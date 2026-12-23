'use client';

import { useActionState } from 'react';
import { pushQuoteToMoovs } from '@/app/actions';
import { SubmitButton } from '@/components/buttons';
import type { ActionState, Quote } from '@/lib/types';
import { fmtDate } from '@/lib/format';

export default function MoovsPanel({ id, moovs }: { id: string; moovs?: Quote['moovs'] }) {
  const [state, formAction] = useActionState(pushQuoteToMoovs.bind(null, id), { ok: false } as ActionState);
  const result = state.data as { quote?: Quote; meta?: { customerUrl?: string }; code?: string; details?: unknown } | undefined;
  const current = result?.quote?.moovs ?? moovs;
  const sent = Boolean(current?.requestId);

  return (
    <div className="stack">
      {sent ? (
        <dl className="dl">
          <dt>Request ID</dt>
          <dd className="mono">{current?.requestId}</dd>
          {current?.orderNumber && (<><dt>Order #</dt><dd className="mono">{current.orderNumber}</dd></>)}
          <dt>Synced</dt>
          <dd>{fmtDate(current?.syncedAt, true)}</dd>
        </dl>
      ) : (
        <p className="muted small" style={{ margin: 0 }}>Not sent to Moovs yet. Sending creates a quote request in the Moovs operator account.</p>
      )}
      {current?.error && !state.ok && !state.message && (
        <div className="alert alert--warn" style={{ margin: 0 }}><p>Last attempt failed: {current.error}</p></div>
      )}
      {state.message && (
        <div className={`alert alert--${state.ok ? 'ok' : 'error'}`} role={state.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
          <div>
            <strong>{state.message}</strong>
            {result?.meta?.customerUrl && (
              <p><a href={result.meta.customerUrl} target="_blank" rel="noopener noreferrer">Open customer link ↗</a></p>
            )}
            {!state.ok && result?.details != null && <pre className="code">{JSON.stringify(result.details, null, 2)}</pre>}
          </div>
        </div>
      )}
      {!sent && (
        <form action={formAction}>
          <SubmitButton className="btn btn--primary" pendingText="Sending…">Send to Moovs</SubmitButton>
        </form>
      )}
    </div>
  );
}

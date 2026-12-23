'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';

interface GoogleId {
  initialize(cfg: {
    client_id: string;
    callback: (r: { credential?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
  }): void;
  renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

export default function LoginPanel({ clientId, devLogin, next }: { clientId: string; devLogin: boolean; next: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);

  const createSession = useCallback(
    async (body: { credential?: string; email?: string }) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message || 'Sign-in failed.');
        window.location.assign(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sign-in failed.');
        setBusy(false);
      }
    },
    [next],
  );

  useEffect(() => {
    if (!clientId || !scriptReady || !slot.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      ux_mode: 'popup',
      callback: (r) => {
        if (r.credential) createSession({ credential: r.credential });
        else setError('Google did not return a credential.');
      },
    });
    window.google.accounts.id.renderButton(slot.current, {
      type: 'standard',
      theme: 'filled_blue',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      width: 280,
    });
  }, [clientId, scriptReady, createSession]);

  return (
    <>
      {clientId ? (
        <>
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onReady={() => setScriptReady(true)}
            onError={() => setError('Could not load Google sign-in. Check your connection.')}
          />
          <div className="gsi-slot" ref={slot} aria-busy={!scriptReady || busy}>
            {!scriptReady && <span className="muted small">Loading Google sign-in…</span>}
          </div>
        </>
      ) : (
        <div className="alert alert--info" role="note" style={{ textAlign: 'left', marginTop: 16 }}>
          <div>
            <strong>Google sign-in not configured</strong>
            <p>
              Set <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in <code>admin/.env</code> (and{' '}
              <code>GOOGLE_CLIENT_ID</code> in the backend), then restart the admin.
            </p>
          </div>
        </div>
      )}

      {!clientId && devLogin && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const email = new FormData(e.currentTarget).get('email');
            if (typeof email === 'string' && email) createSession({ email });
          }}
        >
          <div className="field">
            <label htmlFor="dev-email">Development sign-in</label>
            <input id="dev-email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@example.com" />
            <span className="help">
              Development only. Needs backend <code>ALLOW_DEV_LOGIN=true</code> and an email in <code>ADMIN_EMAILS</code>.
            </span>
          </div>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      )}

      {error && (
        <div className="alert alert--error" role="alert" style={{ marginTop: 14, textAlign: 'left' }}>
          <p>{error}</p>
        </div>
      )}
    </>
  );
}

'use client';

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card">
      <div className="alert alert--error" role="alert">
        <div>
          <strong>Something went wrong</strong>
          <p>{error.message || 'Unexpected error.'}{error.digest ? ` (ref ${error.digest})` : ''}</p>
        </div>
      </div>
      <button type="button" className="btn" onClick={reset}>Try again</button>
    </div>
  );
}

import { friendlyMessage, type ApiError } from '@/lib/api';

/** Renders backend failures as a banner instead of crashing the page. Server component. */
export default function ApiBanner({ error, what }: { error: ApiError; what?: string }) {
  if (error.status === 0 || error.code === 'db_unavailable') {
    return (
      <div className="alert alert--error" role="alert">
        <div>
          <strong>{error.status === 0 ? 'API unreachable' : 'Database not connected'}</strong>
          <p>
            {error.status === 0 ? (
              <>
                The backend did not respond{what ? ` while loading ${what}` : ''}. Start it (
                <code>cd backend &amp;&amp; npm run dev</code>) or check <code>API_URL</code> in <code>admin/.env</code>.
              </>
            ) : (
              friendlyMessage(error)
            )}
          </p>
        </div>
      </div>
    );
  }
  if (error.status === 403) {
    return (
      <div className="alert alert--warn" role="alert">
        <div>
          <strong>Not allowed</strong>
          <p>Your role cannot access {what || 'this page'}.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="alert alert--error" role="alert">
      <div>
        <strong>Could not load {what || 'data'}</strong>
        <p>
          {friendlyMessage(error)} <span className="mono">({error.code})</span>
        </p>
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import LoginPanel from '@/components/LoginPanel';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string }>;
}) {
  const sp = await searchParams;
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  const next = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/';
  return (
    <main className="login">
      <div className="card login__card">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">GO</span>
          <span className="brand__text">
            GoBus Admin<small>Chicago charter bus</small>
          </span>
        </div>
        <h1>Sign in</h1>
        <p className="muted small">Use the Google account your owner added as an admin.</p>
        {sp.expired === '1' && (
          <div className="alert alert--warn" role="status">
            <p>Your session expired. Please sign in again.</p>
          </div>
        )}
        <LoginPanel clientId={clientId} devLogin={process.env.NODE_ENV !== 'production'} next={next} />
      </div>
    </main>
  );
}

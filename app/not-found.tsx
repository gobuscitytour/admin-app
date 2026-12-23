import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="login">
      <div className="card login__card">
        <h1>Not found</h1>
        <p className="muted">That page or item does not exist.</p>
        <Link className="btn btn--primary" href="/">Back to dashboard</Link>
      </div>
    </main>
  );
}

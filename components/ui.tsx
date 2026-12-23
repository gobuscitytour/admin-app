// Small presentational pieces shared by server pages (no client JS).
import Link from 'next/link';

export function PageHead({
  title,
  lead,
  crumbs,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {crumbs && crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={c.href}>
                {i > 0 && ' / '}
                <Link href={c.href}>{c.label}</Link>
              </span>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  if (!status) return <span className="badge">—</span>;
  return <span className={`badge badge--${status}`}>{status}</span>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <div>{children}</div>}
    </div>
  );
}

/** Prev / next links that keep the current filters. */
export function Pager({
  basePath,
  params,
  page,
  limit,
  total,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  limit: number;
  total: number;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  return (
    <div className="pager">
      <span>
        {from}–{to} of {total}
      </span>
      <span className="actions">
        {page > 1 ? (
          <Link className="btn btn--sm" href={href(page - 1)}>← Prev</Link>
        ) : (
          <span className="btn btn--sm" aria-disabled="true">← Prev</span>
        )}
        {page < pages ? (
          <Link className="btn btn--sm" href={href(page + 1)}>Next →</Link>
        ) : (
          <span className="btn btn--sm" aria-disabled="true">Next →</span>
        )}
      </span>
    </div>
  );
}

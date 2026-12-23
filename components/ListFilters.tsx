import Link from 'next/link';

/** Status chips + search box for quotes and messages (plain GET form, no client JS). */
export default function ListFilters({
  basePath,
  statuses,
  status,
  q,
}: {
  basePath: string;
  statuses: readonly string[];
  status?: string;
  q?: string;
}) {
  const href = (s?: string) => {
    const p = new URLSearchParams();
    if (s) p.set('status', s);
    if (q) p.set('q', q);
    const qs = p.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <div className="toolbar">
      <nav className="chips" aria-label="Filter by status">
        <Link className="chip" href={href()} aria-current={!status ? 'true' : undefined}>All</Link>
        {statuses.map((s) => (
          <Link key={s} className="chip" href={href(s)} aria-current={status === s ? 'true' : undefined} style={{ textTransform: 'capitalize' }}>
            {s}
          </Link>
        ))}
      </nav>
      <form role="search" action={basePath} className="actions" style={{ marginLeft: 'auto', flex: '1 1 260px', justifyContent: 'flex-end' }}>
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" type="search" className="input" placeholder="Search name, email, phone…" defaultValue={q} />
        <button className="btn" type="submit">Search</button>
      </form>
    </div>
  );
}

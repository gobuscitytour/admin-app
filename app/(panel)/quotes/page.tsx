import Link from 'next/link';
import ApiBanner from '@/components/ApiBanner';
import ListFilters from '@/components/ListFilters';
import { Empty, PageHead, Pager, StatusBadge } from '@/components/ui';
import { load, quotes } from '@/lib/api';
import { fmtDate, fmtTime, idOf, truncate } from '@/lib/format';
import { QUOTE_STATUSES } from '@/lib/types';

export const metadata = { title: 'Quotes' };
const LIMIT = 20;

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = (QUOTE_STATUSES as readonly string[]).includes(sp.status ?? '') ? sp.status : undefined;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const res = await load(quotes.list({ status, q, page, limit: LIMIT }));
  const items = res.data ?? [];
  const total = Number(res.meta?.total ?? items.length);

  return (
    <>
      <PageHead title="Quotes" lead="Charter quote requests from the hero and calendar forms." />
      {res.error && <ApiBanner error={res.error} what="quotes" />}
      <div className="card card--flush">
        <ListFilters basePath="/quotes" statuses={QUOTE_STATUSES} status={status} q={q} />
        {!res.error && items.length === 0 ? (
          <Empty title={status || q ? 'No quotes match' : 'No quote requests yet'} />
        ) : (
          items.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Trip</th>
                    <th>Pickup → Drop-off</th>
                    <th>Trip date</th>
                    <th className="num">Pax</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((x) => (
                    <tr key={idOf(x)} className={x.status === 'new' ? 'is-new' : undefined}>
                      <td>
                        <Link className="row-title" href={`/quotes/${idOf(x)}`}>{x.name}</Link>
                        <span className="sub">{x.email}</span>
                      </td>
                      <td className="small">
                        {x.tripType}
                        {x.service && <span className="sub">{x.service}</span>}
                      </td>
                      <td className="small">
                        {truncate(x.pickup || '—', 36)}
                        <span className="sub">→ {truncate(x.drop || (x.tripType === 'hourly' ? `${x.hours ?? '?'} h` : '—'), 36)}</span>
                      </td>
                      <td className="small">
                        {fmtDate(x.date)}
                        <span className="sub">{fmtTime(x.time)}</span>
                      </td>
                      <td className="num">{x.passengers}</td>
                      <td><StatusBadge status={x.status} /></td>
                      <td className="small">{fmtDate(x.createdAt, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {total > LIMIT && <Pager basePath="/quotes" params={{ status, q }} page={page} limit={LIMIT} total={total} />}
      </div>
    </>
  );
}

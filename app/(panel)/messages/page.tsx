import Link from 'next/link';
import ApiBanner from '@/components/ApiBanner';
import ListFilters from '@/components/ListFilters';
import { Empty, PageHead, Pager, StatusBadge } from '@/components/ui';
import { load, messages } from '@/lib/api';
import { fmtDate, idOf, truncate } from '@/lib/format';
import { MESSAGE_STATUSES } from '@/lib/types';

export const metadata = { title: 'Messages' };
const LIMIT = 20;

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = (MESSAGE_STATUSES as readonly string[]).includes(sp.status ?? '') ? sp.status : undefined;
  const q = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const res = await load(messages.list({ status, q, page, limit: LIMIT }));
  const items = res.data ?? [];
  const total = Number(res.meta?.total ?? items.length);

  return (
    <>
      <PageHead title="Messages" lead="Contact form messages." />
      {res.error && <ApiBanner error={res.error} what="messages" />}
      <div className="card card--flush">
        <ListFilters basePath="/messages" statuses={MESSAGE_STATUSES} status={status} q={q} />
        {!res.error && items.length === 0 ? (
          <Empty title={status || q ? 'No messages match' : 'No messages yet'} />
        ) : (
          items.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>From</th>
                    <th>Message</th>
                    <th>Status</th>
                    <th>Received</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((m) => (
                    <tr key={idOf(m)} className={m.status === 'new' ? 'is-new' : undefined}>
                      <td>
                        <Link className="row-title" href={`/messages/${idOf(m)}`}>{m.name}</Link>
                        <span className="sub">{m.email}</span>
                      </td>
                      <td className="small">
                        {m.subject && <strong>{truncate(m.subject, 60)}</strong>}
                        <span className="sub">{truncate(m.message || '', 90)}</span>
                      </td>
                      <td><StatusBadge status={m.status} /></td>
                      <td className="small">{fmtDate(m.createdAt, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {total > LIMIT && <Pager basePath="/messages" params={{ status, q }} page={page} limit={LIMIT} total={total} />}
      </div>
    </>
  );
}

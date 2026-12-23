import Link from 'next/link';
import ApiBanner from '@/components/ApiBanner';
import { Empty, PageHead, StatusBadge } from '@/components/ui';
import { getStats, load, messages, quotes } from '@/lib/api';
import { fmtDate, idOf, truncate } from '@/lib/format';
import { RESOURCES, RESOURCE_KEYS } from '@/lib/resources';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const [stats, latestQuotes, latestMessages] = await Promise.all([
    load(getStats()),
    load(quotes.list({ limit: 6 })),
    load(messages.list({ limit: 6 })),
  ]);
  const s = stats.data;

  return (
    <>
      <PageHead title="Dashboard" lead="New leads and content at a glance." />
      {stats.error && <ApiBanner error={stats.error} what="the dashboard" />}

      <div className="stats">
        <Link href="/quotes?status=new" className={`card stat ${s?.quotes?.new ? 'stat--hot' : ''}`}>
          <div className="stat__label">New quotes</div>
          <div className="stat__value">{s?.quotes?.new ?? '—'}</div>
          <div className="muted small">{s?.quotes?.total ?? '—'} total</div>
        </Link>
        <Link href="/messages?status=new" className={`card stat ${s?.messages?.new ? 'stat--hot' : ''}`}>
          <div className="stat__label">New messages</div>
          <div className="stat__value">{s?.messages?.new ?? '—'}</div>
          <div className="muted small">{s?.messages?.total ?? '—'} total</div>
        </Link>
        {RESOURCE_KEYS.map((k) => (
          <Link key={k} href={`/${k}`} className="card stat">
            <div className="stat__label">{RESOURCES[k].label}</div>
            <div className="stat__value">{s?.content?.[k] ?? '—'}</div>
          </Link>
        ))}
      </div>

      <div className="grid-2">
        <section className="card card--flush" aria-labelledby="q-head">
          <div className="card__head">
            <h2 id="q-head">Latest quotes</h2>
            <Link href="/quotes" className="btn btn--sm">All quotes</Link>
          </div>
          {latestQuotes.error ? (
            !stats.error && <div style={{ padding: 16 }}><ApiBanner error={latestQuotes.error} what="quotes" /></div>
          ) : latestQuotes.data.length === 0 ? (
            <Empty title="No quote requests yet">They appear here as soon as a visitor submits a quote form.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Trip</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {latestQuotes.data.map((q) => (
                    <tr key={idOf(q)} className={q.status === 'new' ? 'is-new' : undefined}>
                      <td>
                        <Link className="row-title" href={`/quotes/${idOf(q)}`}>{q.name}</Link>
                        <span className="sub">{q.passengers} pax · {q.tripType}</span>
                      </td>
                      <td className="small">{truncate(q.pickup || '', 40)}</td>
                      <td className="small">{fmtDate(q.date)}</td>
                      <td><StatusBadge status={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card card--flush" aria-labelledby="m-head">
          <div className="card__head">
            <h2 id="m-head">Latest messages</h2>
            <Link href="/messages" className="btn btn--sm">All messages</Link>
          </div>
          {latestMessages.error ? (
            !stats.error && <div style={{ padding: 16 }}><ApiBanner error={latestMessages.error} what="messages" /></div>
          ) : latestMessages.data.length === 0 ? (
            <Empty title="No messages yet">Contact form messages appear here.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>From</th>
                    <th>Subject</th>
                    <th>Received</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {latestMessages.data.map((m) => (
                    <tr key={idOf(m)} className={m.status === 'new' ? 'is-new' : undefined}>
                      <td>
                        <Link className="row-title" href={`/messages/${idOf(m)}`}>{m.name}</Link>
                        <span className="sub">{m.email}</span>
                      </td>
                      <td className="small">{truncate(m.subject || m.message || '', 40)}</td>
                      <td className="small">{fmtDate(m.createdAt)}</td>
                      <td><StatusBadge status={m.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

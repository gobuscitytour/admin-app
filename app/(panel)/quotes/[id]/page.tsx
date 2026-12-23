import { notFound } from 'next/navigation';
import { deleteQuote, updateQuote } from '@/app/actions';
import ApiBanner from '@/components/ApiBanner';
import MoovsPanel from '@/components/MoovsPanel';
import StatusForm from '@/components/StatusForm';
import { ConfirmButton } from '@/components/buttons';
import { PageHead, StatusBadge } from '@/components/ui';
import { load, quotes } from '@/lib/api';
import { fmtDate, fmtTime, idOf, str } from '@/lib/format';
import { QUOTE_STATUSES, type Quote } from '@/lib/types';

export const metadata = { title: 'Quote' };

const TRIP_LABEL: Record<string, string> = { 'one-way': 'One way', 'round-trip': 'Round trip', hourly: 'Hourly' };

function coords(c: Quote['pickupCoords']) {
  if (!c) return null;
  if (typeof c === 'string') return c;
  if (typeof c.lat === 'number' && typeof c.lng === 'number') return `${c.lat}, ${c.lng}`;
  return null;
}
function mapLink(place?: string, c?: Quote['pickupCoords']) {
  const q = coords(c ?? null) || place;
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}
function stopsOf(s: Quote['stops']): string[] {
  if (!s) return [];
  if (Array.isArray(s)) return s.filter(Boolean);
  return s.split(/\n|;|\|/).map((x) => x.trim()).filter(Boolean);
}

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await load(quotes.get(id));
  if (res.error?.status === 404 || res.error?.code === 'invalid_id') notFound();
  const crumbs = [{ href: '/quotes', label: 'Quotes' }];
  if (res.error) {
    return (
      <>
        <PageHead title="Quote" crumbs={crumbs} />
        <ApiBanner error={res.error} what="this quote" />
      </>
    );
  }
  const q = res.data;
  const qid = idOf(q);
  const pickupMap = mapLink(q.pickup, q.pickupCoords);
  const dropMap = mapLink(q.drop, q.dropCoords);
  const stops = stopsOf(q.stops);

  return (
    <>
      <PageHead
        title={`${q.name} · ${q.passengers} passengers`}
        crumbs={crumbs}
        lead={<>Received {fmtDate(q.createdAt, true)} from the {q.source === 'calendar' ? 'calendar' : 'hero'} form · <StatusBadge status={q.status} /></>}
      >
        <a className="btn btn--sm" href={`mailto:${q.email}`}>Email</a>
        {q.phone && <a className="btn btn--sm" href={`tel:${q.phone}`}>Call</a>}
      </PageHead>

      <div className="detail-grid">
        <div className="grid">
          <section className="card" aria-labelledby="trip">
            <div className="card__head"><h2 id="trip">Trip</h2><span className="badge">{TRIP_LABEL[q.tripType] ?? q.tripType}</span></div>
            <div className="route" style={{ marginBottom: 18 }}>
              <span className="route__dot" aria-hidden="true" />
              <div>
                <div className="muted small">Pickup</div>
                <strong>{q.pickup || '—'}</strong>
                {pickupMap && <> · <a className="small" href={pickupMap} target="_blank" rel="noopener noreferrer">Map ↗</a></>}
              </div>
              {stops.map((s, i) => (
                <div key={i} style={{ display: 'contents' }}>
                  <span className="route__line" aria-hidden="true" />
                  <div><div className="muted small">Stop {i + 1}</div>{s}</div>
                </div>
              ))}
              {(q.drop || q.tripType !== 'hourly') && (
                <>
                  <span className="route__dot route__dot--end" aria-hidden="true" />
                  <div>
                    <div className="muted small">Drop-off</div>
                    <strong>{q.drop || '—'}</strong>
                    {q.drop && dropMap && <> · <a className="small" href={dropMap} target="_blank" rel="noopener noreferrer">Map ↗</a></>}
                  </div>
                </>
              )}
            </div>
            <dl className="dl">
              <dt>Date</dt><dd>{fmtDate(q.date)} at {fmtTime(q.time)}</dd>
              {q.tripType === 'round-trip' && (<><dt>Return</dt><dd>{q.returnDate ? `${fmtDate(q.returnDate)} at ${fmtTime(q.returnTime)}` : '—'}</dd></>)}
              {q.tripType === 'hourly' && (<><dt>Hours</dt><dd>{str(q.hours)}</dd></>)}
              <dt>Passengers</dt><dd>{q.passengers}</dd>
              <dt>Service</dt><dd>{str(q.service)}</dd>
            </dl>
          </section>

          <section className="card" aria-labelledby="customer">
            <div className="card__head"><h2 id="customer">Customer</h2></div>
            <dl className="dl">
              <dt>Name</dt><dd>{q.name}</dd>
              <dt>Email</dt><dd><a href={`mailto:${q.email}`}>{q.email}</a></dd>
              <dt>Phone</dt><dd>{q.phone ? <a href={`tel:${q.phone}`}>{q.phone}</a> : '—'}</dd>
            </dl>
            {q.notes && (
              <>
                <h3 style={{ margin: '16px 0 8px' }}>Customer notes</h3>
                <p className="message-body">{q.notes}</p>
              </>
            )}
          </section>

          <section className="card" aria-labelledby="meta">
            <div className="card__head"><h2 id="meta">Submission</h2></div>
            <dl className="dl small">
              <dt>Form</dt><dd>{q.source}</dd>
              <dt>Page</dt><dd>{str(q.meta?.page)}</dd>
              <dt>IP</dt><dd className="mono">{str(q.meta?.ip)}</dd>
              <dt>Browser</dt><dd className="small">{str(q.meta?.userAgent)}</dd>
              <dt>Updated</dt><dd>{fmtDate(q.updatedAt, true)}</dd>
            </dl>
          </section>
        </div>

        <aside className="grid">
          <section className="card" aria-labelledby="status-h">
            <div className="card__head"><h2 id="status-h">Status &amp; notes</h2></div>
            <StatusForm action={updateQuote.bind(null, qid)} statuses={QUOTE_STATUSES} status={q.status} notes={q.adminNotes} withNotes />
          </section>
          <section className="card" aria-labelledby="moovs-h">
            <div className="card__head"><h2 id="moovs-h">Moovs</h2></div>
            <MoovsPanel id={qid} moovs={q.moovs} />
          </section>
          <section className="card">
            <ConfirmButton confirmText="Delete this quote permanently? This cannot be undone." action={deleteQuote.bind(null, qid)}>
              Delete quote
            </ConfirmButton>
          </section>
        </aside>
      </div>
    </>
  );
}

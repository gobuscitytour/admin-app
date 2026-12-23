import { notFound } from 'next/navigation';
import { deleteMessage, updateMessage } from '@/app/actions';
import ApiBanner from '@/components/ApiBanner';
import StatusForm from '@/components/StatusForm';
import { ConfirmButton } from '@/components/buttons';
import { PageHead, StatusBadge } from '@/components/ui';
import { load, messages } from '@/lib/api';
import { fmtDate, idOf, str } from '@/lib/format';
import { MESSAGE_STATUSES } from '@/lib/types';

export const metadata = { title: 'Message' };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await load(messages.get(id));
  if (res.error?.status === 404 || res.error?.code === 'invalid_id') notFound();
  const crumbs = [{ href: '/messages', label: 'Messages' }];
  if (res.error) {
    return (
      <>
        <PageHead title="Message" crumbs={crumbs} />
        <ApiBanner error={res.error} what="this message" />
      </>
    );
  }
  const m = res.data;
  const mid = idOf(m);
  const reply = `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message to GoBus'}`)}`;

  return (
    <>
      <PageHead
        title={m.subject || `Message from ${m.name}`}
        crumbs={crumbs}
        lead={<>Received {fmtDate(m.createdAt, true)} · <StatusBadge status={m.status} /></>}
      >
        <a className="btn btn--primary btn--sm" href={reply}>Reply by email</a>
      </PageHead>
      <div className="detail-grid">
        <div className="grid">
          <section className="card">
            <dl className="dl" style={{ marginBottom: 16 }}>
              <dt>From</dt><dd>{m.name}</dd>
              <dt>Email</dt><dd><a href={`mailto:${m.email}`}>{m.email}</a></dd>
              <dt>Phone</dt><dd>{m.phone ? <a href={`tel:${m.phone}`}>{m.phone}</a> : '—'}</dd>
            </dl>
            <p className="message-body">{m.message}</p>
          </section>
          <section className="card">
            <dl className="dl small">
              <dt>IP</dt><dd className="mono">{str(m.meta?.ip)}</dd>
              <dt>Browser</dt><dd>{str(m.meta?.userAgent)}</dd>
            </dl>
          </section>
        </div>
        <aside className="grid">
          <section className="card" aria-labelledby="status-h">
            <div className="card__head"><h2 id="status-h">Status</h2></div>
            <StatusForm action={updateMessage.bind(null, mid)} statuses={MESSAGE_STATUSES} status={m.status} />
          </section>
          <section className="card">
            <ConfirmButton confirmText="Delete this message permanently? This cannot be undone." action={deleteMessage.bind(null, mid)}>
              Delete message
            </ConfirmButton>
          </section>
        </aside>
      </div>
    </>
  );
}

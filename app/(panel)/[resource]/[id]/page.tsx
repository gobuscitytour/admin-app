import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ApiBanner from '@/components/ApiBanner';
import ResourceForm from '@/components/ResourceForm';
import { PageHead } from '@/components/ui';
import { content, load } from '@/lib/api';
import { fmtDate, idOf, stripHtml } from '@/lib/format';
import { getResource, toFormValues } from '@/lib/resources';

type Props = {
  params: Promise<{ resource: string; id: string }>;
  searchParams: Promise<{ created?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cfg = getResource((await params).resource);
  return { title: cfg ? `Edit ${cfg.singular.toLowerCase()}` : 'Not found' };
}

export default async function EditResourcePage({ params, searchParams }: Props) {
  const { resource, id } = await params;
  const cfg = getResource(resource);
  if (!cfg) notFound();
  const res = await load(content.get(cfg.key, id));
  if (res.error?.status === 404 || res.error?.code === 'invalid_id') notFound();
  const { created } = await searchParams;
  const item = res.data;
  const title = item ? stripHtml(item[cfg.titleField]) || `Untitled ${cfg.singular.toLowerCase()}` : `Edit ${cfg.singular.toLowerCase()}`;
  const site = (process.env.NEXT_PUBLIC_FRONTEND_URL || '').replace(/\/+$/, '');
  const publicPath = item && cfg.publicPath ? cfg.publicPath(item) : null;

  return (
    <>
      <PageHead
        title={title}
        crumbs={[{ href: `/${cfg.key}`, label: cfg.label }]}
        lead={item?.updatedAt ? `Last updated ${fmtDate(item.updatedAt as string, true)}` : undefined}
      >
        {publicPath && item?.published === true && (
          <a className="btn btn--sm" href={`${site}${publicPath}`} target="_blank" rel="noopener noreferrer">
            View on site ↗
          </a>
        )}
      </PageHead>
      {created === '1' && (
        <div className="alert alert--ok" role="status"><p>{cfg.singular} created.</p></div>
      )}
      {res.error ? (
        <ApiBanner error={res.error} what={`this ${cfg.singular.toLowerCase()}`} />
      ) : (
        item && <ResourceForm key={idOf(item)} resource={cfg.key} id={idOf(item)} initial={toFormValues(cfg, item)} />
      )}
    </>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ApiBanner from '@/components/ApiBanner';
import ResourceList from '@/components/ResourceList';
import { Empty, PageHead, Pager } from '@/components/ui';
import { content, load } from '@/lib/api';
import { getResource } from '@/lib/resources';

type Props = {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ q?: string; page?: string; published?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cfg = getResource((await params).resource);
  return { title: cfg?.label ?? 'Not found' };
}

export default async function ResourceListPage({ params, searchParams }: Props) {
  const cfg = getResource((await params).resource);
  if (!cfg) notFound();
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const published = sp.published === 'true' || sp.published === 'false' ? sp.published : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  // Reorderable lists are small; load them whole (backend max 100) so the order can be saved.
  const limit = cfg.reorderable ? 100 : 20;

  const res = await load(content.list(cfg.key, { q, published, page, limit }));
  const items = res.data ?? [];
  const total = Number(res.meta?.total ?? items.length);
  const canReorder = cfg.reorderable && !q && !published && total <= items.length;

  return (
    <>
      <PageHead title={cfg.label} lead={cfg.description}>
        <Link href={`/${cfg.key}/new`} className="btn btn--primary">+ New {cfg.singular.toLowerCase()}</Link>
      </PageHead>
      {res.error && <ApiBanner error={res.error} what={cfg.label.toLowerCase()} />}

      <div className="card card--flush">
        <form className="toolbar" role="search" action={`/${cfg.key}`}>
          <label htmlFor="q" className="sr-only">Search {cfg.label}</label>
          <input id="q" name="q" type="search" className="input" placeholder={`Search ${cfg.label.toLowerCase()}…`} defaultValue={q} />
          <label htmlFor="published" className="sr-only">Visibility</label>
          <select id="published" name="published" className="select" defaultValue={published ?? ''}>
            <option value="">All</option>
            <option value="true">Published</option>
            <option value="false">Hidden</option>
          </select>
          <button className="btn" type="submit">Filter</button>
          {(q || published) && <Link className="btn btn--ghost" href={`/${cfg.key}`}>Clear</Link>}
          {cfg.reorderable && !canReorder && items.length > 0 && (
            <span className="muted small">Clear filters to reorder.</span>
          )}
        </form>

        {!res.error && items.length === 0 ? (
          <Empty title={q || published ? 'Nothing matches these filters' : `No ${cfg.label.toLowerCase()} yet`}>
            {!q && !published && (
              <Link href={`/${cfg.key}/new`} className="btn btn--primary" style={{ marginTop: 10 }}>
                Create the first one
              </Link>
            )}
          </Empty>
        ) : (
          items.length > 0 && <ResourceList resource={cfg.key} items={items} canReorder={canReorder} />
        )}

        {!cfg.reorderable && total > limit && (
          <Pager basePath={`/${cfg.key}`} params={{ q, published }} page={page} limit={limit} total={total} />
        )}
      </div>
    </>
  );
}

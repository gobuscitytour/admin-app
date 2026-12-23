import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ResourceForm from '@/components/ResourceForm';
import { PageHead } from '@/components/ui';
import { getResource, toFormValues } from '@/lib/resources';

type Props = { params: Promise<{ resource: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cfg = getResource((await params).resource);
  return { title: cfg ? `New ${cfg.singular.toLowerCase()}` : 'Not found' };
}

export default async function NewResourcePage({ params }: Props) {
  const cfg = getResource((await params).resource);
  if (!cfg) notFound();
  return (
    <>
      <PageHead title={`New ${cfg.singular.toLowerCase()}`} crumbs={[{ href: `/${cfg.key}`, label: cfg.label }]} />
      <ResourceForm resource={cfg.key} id={null} initial={toFormValues(cfg)} />
    </>
  );
}

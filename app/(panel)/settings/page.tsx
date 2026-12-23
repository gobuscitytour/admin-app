import ApiBanner from '@/components/ApiBanner';
import SettingsForm from '@/components/SettingsForm';
import { PageHead } from '@/components/ui';
import { load, settings } from '@/lib/api';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const res = await load(settings.get());
  return (
    <>
      <PageHead title="Settings" lead="Contact details, home hero text, service strip, counties and social links." />
      {res.error ? <ApiBanner error={res.error} what="settings" /> : <SettingsForm initial={res.data ?? {}} />}
    </>
  );
}

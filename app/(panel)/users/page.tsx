import ApiBanner from '@/components/ApiBanner';
import UsersManager from '@/components/UsersManager';
import { PageHead } from '@/components/ui';
import { getCurrentUser, load, users } from '@/lib/api';
import { idOf } from '@/lib/format';

export const metadata = { title: 'Users' };

export default async function UsersPage() {
  const { user, error: meError } = await getCurrentUser();
  if (user && user.role !== 'owner') {
    return (
      <>
        <PageHead title="Users" />
        <div className="alert alert--warn" role="alert"><p>Only owners can manage admin users.</p></div>
      </>
    );
  }
  const res = user ? await load(users.list()) : null;
  const error = res?.error ?? meError;
  return (
    <>
      <PageHead title="Users" lead="People who can sign in to this panel with Google." />
      {error && <ApiBanner error={error} what="users" />}
      {res?.data && <UsersManager users={res.data} meId={user ? idOf(user) : undefined} />}
    </>
  );
}

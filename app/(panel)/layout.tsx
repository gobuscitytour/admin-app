import Shell from '@/components/Shell';
import { getCurrentUser } from '@/lib/api';

export const dynamic = 'force-dynamic';

// Each page renders its own "API unreachable" banner from its own request, so the layout
// only needs the current user (null when the API is down; the shell still renders).
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getCurrentUser();
  return (
    <Shell user={user} frontendUrl={process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}>
      {children}
    </Shell>
  );
}

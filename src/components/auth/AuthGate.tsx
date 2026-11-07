'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { dashboardFor } from '@/lib/auth';
import { useAuth } from '@/store/useAuth';
import type { Role } from '@/types/auth';

/**
 * Keeps an area for one role. Signed-out visitors are sent to sign in (and brought back afterwards),
 * and someone signed in as the other role is sent to their own dashboard.
 *
 * Note: the session lives in the browser, so this is a convenience for the demo and not a security
 * boundary. A real product checks the session on the server as well.
 */
export function AuthGate({ role, children }: { role: Role; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const ready = useAuth((s) => s.ready);
  const user = useAuth((s) => s.user);
  const init = useAuth((s) => s.init);

  useEffect(() => { init(); }, [init]);

  const allowed = ready && user?.role === role;

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/signin?next=${encodeURIComponent(pathname)}`);
    else if (user.role !== role) router.replace(dashboardFor(user.role));
  }, [ready, user, role, pathname, router]);

  if (!allowed) {
    return (
      <div className="page flex min-h-screen items-center justify-center" role="status">
        <p className="text-dim">{ready ? 'Taking you to the right place…' : 'Loading…'}</p>
      </div>
    );
  }
  return <>{children}</>;
}
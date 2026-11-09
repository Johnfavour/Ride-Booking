'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RoleLink } from '@/components/auth/RoleLink';
import { dashboardFor } from '@/lib/auth';
import { NAV_LINKS } from '@/lib/site';
import { useAuth } from '@/store/useAuth';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const init = useAuth((s) => s.init);
  const ready = useAuth((s) => s.ready);
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const handleSignOut = () => {
    signOut();
    window.location.replace(new URL('/', window.location.href).toString());
  };

  useEffect(() => { init(); }, [init]);

  const linkClass = (href: string) =>
    `rounded-lg px-3 py-2 font-medium ${pathname === href ? 'bg-raised text-signal' : 'text-dim hover:text-mist'}`;

  const close = () => setOpen(false);
  const signedIn = ready && user;

  return (
    <div onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <header className="page flex items-center justify-between py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
          <Image src="/ride.png" alt="" width={32} height={20} className="h-5 w-auto" />
          <span>Ride<span className="text-signal">In</span></span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <>
              <button type="button" className="btn-ghost py-2" onClick={handleSignOut}>Sign out</button>
              <Link href={dashboardFor(user.role)} className="btn-primary py-2">Dashboard</Link>
            </>
          ) : (
            <>
              <Link href="/signin" className="btn-ghost py-2">Sign in</Link>
              <RoleLink role="rider" className="btn-primary py-2">Book a ride</RoleLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="btn-ghost px-4 py-2 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </header>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="page md:hidden">
          <div className="mb-2 flex flex-col gap-1 rounded-2xl border border-line bg-panel p-3">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined} onClick={close}>
                {l.label}
              </Link>
            ))}
            {signedIn ? (
              <>
                <Link href={dashboardFor(user.role)} className="btn-primary mt-2" onClick={close}>Dashboard</Link>
                <button type="button" className="btn-ghost" onClick={handleSignOut}>Sign out</button>
              </>
            ) : (
              <>
                <RoleLink role="rider" className="btn-primary mt-2" onClick={close}>Book a ride</RoleLink>
                <Link href="/signin" className="btn-ghost" onClick={close}>Sign in</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
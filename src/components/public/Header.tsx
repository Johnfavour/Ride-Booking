'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { NAV_LINKS } from '@/lib/site';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const linkClass = (href: string) =>
    `rounded-lg px-3 py-2 font-medium ${pathname === href ? 'bg-raised text-signal' : 'text-dim hover:text-mist'}`;

  return (
    <div onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <header className="page flex items-center justify-between py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
          <Image src="/ride.png" alt="" width={150} height={50} className="h-5 w-auto" />
          <span>Ride<span className="text-signal">In</span></span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <Link href="/customer/book" className="btn-primary hidden py-2 md:inline-flex">Book a ride</Link>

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
              <Link key={l.href} href={l.href} className={linkClass(l.href)} aria-current={pathname === l.href ? 'page' : undefined} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Link href="/customer/book" className="btn-primary mt-2" onClick={() => setOpen(false)}>Book a ride</Link>
          </div>
        </nav>
      )}
    </div>
  );
}
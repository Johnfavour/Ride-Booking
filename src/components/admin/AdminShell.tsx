'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAdmin } from '@/store/useAdmin';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/drivers', label: 'Drivers' },
  { href: '/admin/rides', label: 'Rides' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/promotions', label: 'Promotions' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const load = useAdmin((s) => s.load);
  const maintenance = useAdmin((s) => s.settings.maintenanceMode);
  const pendingDrivers = useAdmin((s) => s.drivers.filter((d) => d.status === 'pending').length);
  const failedPayments = useAdmin((s) => s.payments.filter((p) => p.status === 'failed').length);
  const liveRides = useAdmin((s) => s.rides.filter((r) => r.status === 'in_progress').length);

  useEffect(() => { void load(); }, [load]);

  const badge = (href: string) => {
    const n = href.endsWith('drivers') ? pendingDrivers : href.endsWith('payments') ? failedPayments : href.endsWith('rides') ? liveRides : 0;
    if (!n) return null;
    const what = href.endsWith('drivers') ? 'awaiting approval' : href.endsWith('payments') ? 'failed' : 'in progress';
    return <span className="rounded-full bg-signal px-2 text-xs font-bold text-signal-ink" aria-label={`${n} ${what}`}>{n}</span>;
  };

  const linkClass = (href: string) =>
    `flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 font-medium ${
      pathname === href ? 'bg-raised text-signal' : 'text-dim hover:bg-raised/60 hover:text-mist'
    }`;

  const items = NAV.map((n) => (
    <Link key={n.href} href={n.href} className={linkClass(n.href)} aria-current={pathname === n.href ? 'page' : undefined}>
      {n.label}
      {badge(n.href)}
    </Link>
  ));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-signal focus:px-4 focus:py-2 focus:text-signal-ink">
        Skip to content
      </a>
      <header className="border-b border-line bg-panel/80 backdrop-blur">
        <div className="page flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
              <Image src="/ride.png" alt="" width={150} height={50} className="h-5 w-auto" />
              <span>Ride<span className="text-signal">In</span></span>
            </Link>
            <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-dim">Admin</span>
          </div>
          <p className="text-xs text-dim">Demo console: no sign-in, simulated data</p>
        </div>
      </header>

      {maintenance && (
        <div role="status" className="border-b border-danger/40 bg-danger/10">
          <p className="page py-2 text-sm"><span className="font-semibold">Maintenance mode is on.</span> Riders would see a maintenance notice. Turn it off in Settings.</p>
        </div>
      )}

      <div className="page grid gap-6 py-6 lg:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="Admin" className="hidden self-start lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-1">{items}</nav>
        <nav aria-label="Admin" className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:hidden">{items}</nav>
        <main id="main" className="min-w-0">{children}</main>
      </div>
      <ToastContainer position="bottom-right" theme="dark" />
    </>
  );
}

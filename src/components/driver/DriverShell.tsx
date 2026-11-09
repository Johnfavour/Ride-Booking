'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useRequestGenerator } from '@/hooks/useRequestGenerator';
import { formatNaira } from '@/lib/format';
import { useAuth } from '@/store/useAuth';
import { useDriver } from '@/store/useDriver';

const NAV = [
  { href: '/driver/dashboard', label: 'Dashboard' },
  { href: '/driver/incoming', label: 'Incoming ride' },
  { href: '/driver/trip', label: 'Current trip' },
  { href: '/driver/history', label: 'Trip history' },
  { href: '/driver/earnings', label: 'Earnings' },
  { href: '/driver/ratings', label: 'Ratings' },
  { href: '/driver/profile', label: 'Profile' },
];

export function DriverShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // const [sidebarOpen, setSidebarOpen] = useState(false);

  const load = useDriver((s) => s.load);
  const loaded = useDriver((s) => s.loaded);
  const online = useDriver((s) => s.online);
  const setOnline = useDriver((s) => s.setOnline);
  const request = useDriver((s) => s.request);
  const trip = useDriver((s) => s.trip);
  const signOut = useAuth((s) => s.signOut);
  const [sidebarPath, setSidebarPath] = useState<string | null>(null);
  const sidebarOpen = sidebarPath === pathname;

  const handleSignOut = () => {
    window.location.replace(new URL('/', window.location.href).toString());
    signOut();
  };

  useEffect(() => {
    void load();
  }, [load]);

  useRequestGenerator();

  // Close the drawer whenever navigation changes.
  // useEffect(() => {
  //   setSidebarOpen(false);
  // }, [pathname]);

  // Lock background scrolling while the drawer is open.
  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  const closeSidebar = useCallback(() => {
    setSidebarPath(null);
  }, []);

  // Support closing the drawer with Escape.
  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen, closeSidebar]);

  const linkClass = (href: string) => {
    const active =
      pathname === href || pathname.startsWith(`${href}/`);

    return `flex w-full min-w-0 items-center justify-between gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
      active
        ? 'bg-raised text-signal'
        : 'text-dim hover:bg-raised/60 hover:text-mist'
    }`;
  };

  const dot = (label: string) => (
    <span
      className="h-2.5 w-2.5 shrink-0 rounded-full bg-signal"
      role="img"
      aria-label={label}
    />
  );

  const renderNavigation = () =>
    NAV.map((item) => {
      const active =
        pathname === item.href || pathname.startsWith(`${item.href}/`);

      return (
        <Link
          key={item.href}
          href={item.href}
          className={linkClass(item.href)}
          aria-current={active ? 'page' : undefined}
          onClick={closeSidebar}
        >
          <span className="min-w-0 wrap-break-words">{item.label}</span>

          {item.href.endsWith('incoming') && request && dot('New request')}

          {item.href.endsWith('trip') && trip && dot('Trip in progress')}
        </Link>
      );
    });

  return (
    <div className="min-h-screen w-full min-w-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-signal focus:px-4 focus:py-2 focus:text-signal-ink"
      >
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-line bg-panel/90 backdrop-blur">
        <div className="page flex min-w-0 items-center justify-between gap-2 py-3 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarPath(pathname)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-mist transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal lg:hidden"
              aria-label="Open driver navigation"
              aria-expanded={sidebarOpen}
              aria-controls="driver-sidebar"
            >
              <Menu size={24} strokeWidth={2} aria-hidden="true" />
            </button>

            <Link
              href="/"
              className="flex min-w-0 shrink-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight sm:text-xl"
            >
              <Image
                src="/ride.png"
                alt=""
                width={150}
                height={50}
                className="h-5 w-auto shrink-0"
              />

              <span className="whitespace-nowrap">
                Ride<span className="text-signal">In</span>
              </span>
            </Link>

            <span className="hidden rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-dim md:inline-flex">
              Driver
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <button type="button" onClick={handleSignOut} className="btn-ghost px-3 py-1.5 text-sm">Sign out</button>

            <button
              type="button"
              role="switch"
              aria-label="Driver availability"
              aria-checked={online}
              disabled={!loaded || !!trip}
              onClick={() => setOnline(!online)}
              title={
                trip
                  ? 'Finish your trip before going offline'
                  : undefined
              }
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-2 text-xs font-semibold transition-colors disabled:opacity-60 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-sm ${
                online
                  ? 'border-ok/60 bg-ok/10 text-ok'
                  : 'border-line bg-raised text-dim'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  online ? 'bg-ok' : 'bg-dim'
                }`}
              />

              {online ? 'Online' : 'Offline'}
            </button>
          </div>
        </div>
      </header>

      {/* Incoming ride notification */}
      {request && pathname !== '/driver/incoming' && (
        <div
          role="status"
          className="w-full border-b border-signal/40 bg-signal/10"
        >
          <div className="page flex min-w-0 flex-col items-start gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-mist sm:flex-1">
              <span className="font-semibold">New ride request:</span>{' '}
              {request.pickup.label} to {request.destination.label},{' '}
              you earn{' '}
              <span className="font-semibold">
                {formatNaira(request.earning)}
              </span>
            </p>

            <Link
              href="/driver/incoming"
              className="btn-primary inline-flex max-w-full shrink-0 items-center justify-center px-4 py-2 text-sm"
            >
              View request
            </Link>
          </div>
        </div>
      )}

      {/* Dashboard layout */}
      <div className="grid w-full min-w-0 max-w-full gap-4 py-4 sm:gap-6 sm:py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="sticky top-24 hidden min-w-0 self-start lg:block">
          <nav
            aria-label="Driver navigation"
            className="flex min-w-0 flex-col gap-1"
          >
            {renderNavigation()}
          </nav>
        </aside>

        {/* Mobile/tablet backdrop */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
            className="fixed inset-0 z-50 cursor-default bg-black/60 backdrop-blur-[2px] lg:hidden"
          />
        )}

        {/* Mobile/tablet slide-in sidebar */}
        <aside
          id="driver-sidebar"
          aria-label="Driver navigation"
          aria-hidden={!sidebarOpen}
          inert={!sidebarOpen}
          className={`fixed inset-y-0 left-0 z-[60] flex w-[min(85vw,300px)] max-w-full flex-col overflow-hidden border-r border-line bg-panel shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Sidebar header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-4">
            <div className="flex min-w-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight">
              <Image
                src="/ride.png"
                alt=""
                width={150}
                height={50}
                className="h-5 w-auto shrink-0"
              />

              <span className="whitespace-nowrap">
                Ride<span className="text-signal">In</span>
              </span>

              <span className="rounded-full bg-raised px-2 py-0.5 text-xs font-semibold text-dim">
                Driver
              </span>
            </div>

            <button
              type="button"
              onClick={closeSidebar}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-dim transition-colors hover:bg-raised hover:text-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              aria-label="Close driver navigation"
            >
              <X size={24} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          {/* Driver availability */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-mist">
                Driver status
              </p>

              <p className="mt-1 break-words text-xs text-dim">
                {online
                  ? 'You are available for rides'
                  : 'You are currently offline'}
              </p>
            </div>

            <span
              className={`h-3 w-3 shrink-0 rounded-full ${
                online ? 'bg-ok' : 'bg-dim'
              }`}
              aria-label={online ? 'Online' : 'Offline'}
            />
          </div>

          {/* Navigation links */}
          <nav
            aria-label="Driver mobile navigation"
            className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3"
          >
            {renderNavigation()}
          </nav>

          {/* Footer links */}
          <div className="shrink-0 space-y-2 border-t border-line p-3">
            {/* <Link
              href="/customer/dashboard"
              onClick={closeSidebar}
              className="flex items-center rounded-lg px-3 py-3 text-sm font-medium text-dim transition-colors hover:bg-raised/60 hover:text-mist"
            >
              Switch to rider view
            </Link> */}

            <p className="px-3 text-xs text-dim">
              Every rides starts with you
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main
          id="main"
          className="page min-w-0 w-full max-w-full [overflow-wrap:anywhere]"
        >
          {children}
        </main>
      </div>

      <ToastContainer position="bottom-right" theme="dark" />
    </div>
  );
}
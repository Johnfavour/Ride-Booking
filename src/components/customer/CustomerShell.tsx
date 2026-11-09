'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { initials } from '@/lib/format';
import { useAuth } from '@/store/useAuth';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';

const NAV = [
  { href: '/customer/dashboard', label: 'Dashboard' },
  { href: '/customer/book', label: 'Book ride' },
  { href: '/customer/tracking', label: 'Ride tracking' },
  { href: '/customer/rides', label: 'My rides' },
  { href: '/customer/scheduled', label: 'Scheduled rides' },
  { href: '/customer/places', label: 'Saved places' },
  { href: '/customer/payments', label: 'Payments' },
  { href: '/customer/notifications', label: 'Notifications' },
  { href: '/customer/profile', label: 'Profile' },
  { href: '/customer/settings', label: 'Settings' },
];

export function CustomerShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadAccount = useAccount((s) => s.load);
  const loadBookings = useBookings((s) => s.load);
  // const name = useAccount((s) => s.profile.name);
  const profileName = useAccount((s) => s.profile.name);
  const authName = useAuth((s) => s.user?.name);
  const signOut = useAuth((s) => s.signOut);
  const name = profileName || authName || '';
  const unread = useAccount(
    (s) => s.notifications.filter((n) => !n.read).length
  );
  const [sidebarPath, setSidebarPath] = useState<string | null>(null);

  const sidebarOpen = sidebarPath === pathname;

  const closeSidebar = useCallback(() => {
    setSidebarPath(null);
  }, []);

  const handleSignOut = () => {
    signOut();
    window.location.replace(new URL('/', window.location.href).toString());
  };

  useEffect(() => {
    void loadAccount();
    void loadBookings();
  }, [loadAccount, loadBookings]);

  // Close the mobile sidebar whenever the route changes.
  // useEffect(() => {
  //   setSidebarOpen(false);
  // }, [pathname]);
  

  // Prevent background scrolling while the mobile sidebar is open.
  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  // Close the sidebar with the Escape key.
  // const closeSidebar = useCallback(() => {
  //   setSidebarOpen(false);
  // }, []);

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

    return `flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
      active
        ? 'bg-raised text-signal'
        : 'text-dim hover:bg-raised/60 hover:text-mist'
    }`;
  };

  const renderNavigation = () =>
    NAV.map((item) => {
      const active =
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`);

      return (
        <Link
          key={item.href}
          href={item.href}
          className={linkClass(item.href)}
          aria-current={active ? 'page' : undefined}
          onClick={closeSidebar}
        >
          <span>{item.label}</span>

          {item.href.endsWith('notifications') && unread > 0 && (
            <span
              className="rounded-full bg-signal px-2 py-0.5 text-xs font-bold text-signal-ink"
              aria-label={`${unread} unread notifications`}
            >
              {unread}
            </span>
          )}
        </Link>
      );
    });

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-signal focus:px-4 focus:py-2 focus:text-signal-ink"
      >
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-panel/90 backdrop-blur">
        <div className="page flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* Hamburger: visible below the large breakpoint */}
            <button
              type="button"
              onClick={() => setSidebarPath(pathname)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-mist transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal lg:hidden"
              aria-label="Open customer navigation"
              aria-expanded={sidebarOpen}
              aria-controls="customer-sidebar"
            >
              <Menu size={24} strokeWidth={2} aria-hidden="true" />
            </button>

            <Link
              href="/"
              className="flex min-w-0 items-center gap-2 font-display text-xl font-extrabold tracking-tight"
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
          </div>

          <div className="flex items-center gap-3">
            <Link href="/customer/profile" className="flex items-center gap-2 text-sm text-dim hover:text-mist">
              <span className="hidden sm:inline">{name || 'Guest'}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-signal font-bold text-signal-ink" aria-hidden="true">{initials(name)}</span>
            </Link>
            <button type="button" onClick={handleSignOut} className="btn-ghost px-3 py-1.5 text-sm">Sign out</button>
          </div>
        </div>
      </header>

      {/* Dashboard layout */}
      <div className="page grid min-w-0 gap-6 py-4 sm:py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <aside className="sticky top-24 hidden self-start lg:block">
          <nav
            aria-label="Customer navigation"
            className="flex flex-col gap-1"
          >
            {renderNavigation()}
          </nav>
        </aside>

        {/* Mobile and tablet overlay */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
            className="fixed inset-0 z-50 cursor-default bg-black/60 backdrop-blur-[2px] lg:hidden"
          />
        )}

        {/* Mobile and tablet sidebar */}
        <aside
          id="customer-sidebar"
          aria-label="Customer navigation"
          aria-hidden={!sidebarOpen}
          className={`fixed inset-y-0 left-0 z-[60] flex w-[min(85vw,300px)] flex-col border-r border-line bg-panel shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
            sidebarOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }`}
          inert={!sidebarOpen}
        >
          {/* Sidebar heading */}
          <div className="flex items-center justify-between border-b border-line px-4 py-4">
            <Link
              href="/"
              className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight"
              onClick={closeSidebar}
            >
              <Image
                src="/ride.png"
                alt=""
                width={150}
                height={50}
                className="h-5 w-auto"
              />
              <span>
                Ride<span className="text-signal">In</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={closeSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-dim transition-colors hover:bg-raised hover:text-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              aria-label="Close customer navigation"
            >
              <X size={24} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          {/* User details */}
          <Link
            href="/customer/profile"
            onClick={closeSidebar}
            className="flex items-center gap-3 border-b border-line px-4 py-4 transition-colors hover:bg-raised/50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-signal font-bold text-signal-ink">
              {initials(name)}
            </span>

            <span className="min-w-0">
              <span className="block truncate font-semibold text-mist">
                {name || 'Guest'}
              </span>
              <span className="block text-xs text-dim">
                Customer account
              </span>
            </span>
          </Link>

          {/* Navigation links */}
          <nav
            aria-label="Customer mobile navigation"
            className="flex-1 space-y-1 overflow-y-auto p-3"
          >
            {renderNavigation()}
          </nav>

          <div className="border-t border-line p-4 text-xs text-dim">
            RideIn customer dashboard
          </div>
        </aside>

        {/* Main content */}
        <main id="main" className="min-w-0">
          {children}
        </main>
      </div>

      <ToastContainer position="bottom-right" theme="dark" />
    </>
  );
}
'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { WeatherLine } from '@/components/shared/WeatherLine';
import { formatNaira, formatRelative, formatWhen } from '@/lib/format';
import { displayStatus } from '@/lib/status';
import { computeStats } from '@/lib/stats';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';

export function DashboardView() {
  const { bookings, loaded } = useBookings();
  const name = useAccount((s) => s.profile.name);
  const unread = useAccount((s) => s.notifications.filter((n) => !n.read).length);
  const stats = useMemo(() => computeStats(bookings), [bookings]);
  const max = Math.max(1, ...stats.monthly.map((m) => m.count));
  const first = name.trim().split(' ')[0];
  const title = first ? `Welcome back, ${first}` : 'Dashboard';

  if (!loaded) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="skeleton h-24" />
        <div className="grid gap-6 xl:grid-cols-2"><div className="skeleton h-56" /><div className="skeleton h-56" /></div>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <>
        <PageHeader title={title} />
        <div className="card py-14 text-center">
          <h2 className="font-display text-2xl font-bold">No rides yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-dim">Book your first ride and your trips, spending and forecasts will show up here.</p>
          <Link href="/customer/book" className="btn-primary mt-6">Book a ride</Link>
        </div>
      </>
    );
  }

  const tiles: [string, string][] = [
    ['Upcoming', String(stats.upcoming)],
    ['Completed', String(stats.completed)],
    ['Spent', formatNaira(stats.spent)],
    ['Distance', `${Math.round(stats.km)} km`],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={unread > 0 ? `You have ${unread} unread ${unread === 1 ? 'notification' : 'notifications'}.` : undefined}
        action={<Link href="/customer/book" className="btn-primary py-2">Book a ride</Link>}
      />

      <dl className="card grid grid-cols-2 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line">
        {tiles.map(([k, v]) => (
          <div key={k} className="sm:px-5 sm:first:pl-0">
            <dt className="text-sm text-dim">{k}</dt>
            <dd className="font-display text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card" aria-labelledby="next-title">
          <h2 id="next-title" className="font-display text-lg font-bold">Next ride</h2>
          {stats.next ? (
            <div className="mt-4 space-y-4">
              <div>
                <p className="font-semibold">{stats.next.pickup.label} <span className="text-dim">to</span> {stats.next.destination.label}</p>
                <p className="text-sm text-dim">{formatWhen(stats.next.date, stats.next.time)} · {formatRelative(stats.next.date, stats.next.time)}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <WeatherLine title="Forecast at pickup" place={stats.next.pickup} date={stats.next.date} time={stats.next.time} />
                <WeatherLine title="Forecast at destination" place={stats.next.destination} date={stats.next.date} time={stats.next.time} />
              </div>
              {/* <WeatherLine title="Forecast at pickup" place={stats.next.pickup} date={stats.next.date} time={stats.next.time} /> */}
              <div className="flex flex-wrap gap-2">
                <Link href={`/customer/tracking/${stats.next.id}`} className="btn-primary px-4 py-1.5 text-sm">Track</Link>
                <Link href={`/customer/book/${stats.next.id}`} className="btn-ghost px-4 py-1.5 text-sm">Edit</Link>
                <Link href="/customer/scheduled" className="btn-ghost px-4 py-1.5 text-sm">All scheduled</Link>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-dim">Nothing scheduled. <Link href="/customer/book" className="text-signal underline">Book your next ride</Link>.</p>
          )}
        </section>

        <section className="card" aria-labelledby="month-title">
          <h2 id="month-title" className="font-display text-lg font-bold">Rides per month</h2>
          <div
            role="img"
            aria-label={`Rides per month: ${stats.monthly.map((m) => `${m.label} ${m.count}`).join(', ')}`}
            className="mt-5 flex h-36 items-end gap-3"
          >
            {stats.monthly.map((m) => (
              <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-xs text-dim">{m.count || ''}</span>
                <div className="w-full rounded-t-md bg-signal" style={{ height: `${Math.max(m.count ? 8 : 3, (m.count / max) * 100)}%`, opacity: m.count ? 1 : 0.25 }} />
                <span className="text-xs text-dim">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card" aria-labelledby="routes-title">
          <h2 id="routes-title" className="font-display text-lg font-bold">Frequent routes</h2>
          <ol className="mt-4 divide-y divide-line">
            {stats.topRoutes.map((r) => (
              <li key={r.route} className="flex justify-between gap-3 py-2.5">
                <span className="truncate">{r.route}</span>
                <span className="shrink-0 text-dim">{r.count} {r.count === 1 ? 'ride' : 'rides'}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card" aria-labelledby="recent-title">
          <h2 id="recent-title" className="font-display text-lg font-bold">Recent bookings</h2>
          <ul className="mt-4 divide-y divide-line">
            {stats.recent.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate">{b.destination.label}</span>
                  <span className="block text-sm text-dim">{formatWhen(b.date, b.time)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-medium">{formatNaira(b.fare)}</span>
                  <span className="block text-xs capitalize text-dim">{displayStatus(b)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

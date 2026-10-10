'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { BarChart } from '@/components/driver/BarChart';
import { Stars } from '@/components/driver/Stars';
import { PageHeader } from '@/components/shared/PageHeader';
import { acceptanceRate, dailyTotals, filterDays, ratingStats, summarize } from '@/lib/driver';
import { formatNaira } from '@/lib/format';
import { useDriver } from '@/store/useDriver';

export function DriverDashboardView() {
  const loaded = useDriver((s) => s.loaded);
  const online = useDriver((s) => s.online);
  const history = useDriver((s) => s.history);
  const stats = useDriver((s) => s.stats);
  const trip = useDriver((s) => s.trip);
  const request = useDriver((s) => s.request);
  const name = useDriver((s) => s.profile.name);
  const setOnline = useDriver((s) => s.setOnline);
  const loadSample = useDriver((s) => s.loadSample);

  const view = useMemo(() => {
    const now = new Date();
    return {
      today: summarize(filterDays(history, 1, now)),
      week: dailyTotals(history, 7, now),
      ratings: ratingStats(history),
      rate: acceptanceRate(stats),
    };
  }, [history, stats]);

  if (!loaded) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="skeleton h-28" /><div className="skeleton h-24" /><div className="skeleton h-56" />
      </div>
    );
  }

  const first = name.trim().split(' ')[0];

  const status = trip
    ? { title: 'You’re on a trip', body: `${trip.request.pickup.label} to ${trip.request.destination.label}`, cta: <Link href="/driver/trip" className="btn-primary">Open trip</Link> }
    : request
      ? { title: 'New ride request', body: `${request.pickup.label} to ${request.destination.label}`, cta: <Link href="/driver/incoming" className="btn-primary">View request</Link> }
      : online
        ? { title: 'You’re online', body: 'Waiting for the next ride request. Stay on this page or any driver page.', cta: <button type="button" className="btn-ghost" onClick={() => setOnline(false)}>Go offline</button> }
        : { title: 'You’re offline', body: 'Go online to start receiving ride requests.', cta: <button type="button" className="btn-primary" onClick={() => setOnline(true)}>Go online</button> };

  const tiles: [string, React.ReactNode][] = [
    ['Today’s earnings', formatNaira(view.today.net)],
    ['Trips today', String(view.today.trips)],
    ['Rating', view.ratings.count ? <span>{view.ratings.average.toFixed(2)} <span className="text-signal">★</span></span> : '—'],
    ['Acceptance', view.rate === null ? '—' : `${view.rate}%`],
  ];

  return (
    <div className="space-y-6 min-w-0">
      <PageHeader title={first ? `Hello, ${first}` : 'Driver dashboard'} description="Your day at a glance." />

      <section className="card flex min-w-0 flex-wrap items-center justify-between gap-4" aria-live="polite">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold">{status.title}</h2>
          <p className="mt-1 text-dim">{status.body}</p>
        </div>
        {status.cta}
      </section>

      <dl className="card grid min-w-0 grid-cols-2 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line">
        {tiles.map(([k, v]) => (
          <div key={k} className="min-w-0 sm:px-5 sm:first:pl-0">
            <dt className="text-sm text-dim">{k}</dt>
            <dd className="font-display text-2xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>

      {history.length === 0 ? (
        <div className="card min-w-0 py-10 text-center">
          <p className="text-dim">No completed trips yet. Go online and accept a ride, or load sample trips to explore the screens.</p>
          <button type="button" className="btn-ghost mt-4" onClick={loadSample}>Load sample trips</button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-6 xl:grid-cols-2">
          <section className="card min-w-0" aria-labelledby="week-title">
            <h2 id="week-title" className="font-display text-lg font-bold">Last 7 days</h2>
            <div className="mt-5 w-full min-w-0 overflow-hidden">
              <BarChart
                data={view.week.map((d) => ({ label: d.label, value: d.net }))}
                format={formatNaira}
                ariaLabel={`Net earnings per day: ${view.week.map((d) => `${d.label} ${formatNaira(d.net)}`).join(', ')}`}
              />
            </div>
          </section>

          <section className="card min-w-0" aria-labelledby="recent-title">
            <div className="flex items-baseline justify-between">
              <h2 id="recent-title" className="font-display text-lg font-bold">Recent trips</h2>
              <Link href="/driver/history" className="text-sm text-signal hover:underline">View all</Link>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {history.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{t.pickup} to {t.destination}</span>
                    <span className="block text-sm text-dim"><Stars value={t.rating} /> · {t.rider}</span>
                  </span>
                  <span className="shrink-0 font-display font-bold">{formatNaira(t.earning + t.tip)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card min-w-0 xl:col-span-2" aria-labelledby="stats-title">
            <h2 id="stats-title" className="font-display text-lg font-bold">Your numbers</h2>
            <dl className="mt-4 grid min-w-0 gap-4 sm:grid-cols-3">
              <div className="min-w-0"><dt className="text-sm text-dim">Requests offered</dt><dd className="font-display text-xl font-bold">{stats.offered}</dd></div>
              <div className="min-w-0"><dt className="text-sm text-dim">Accepted</dt><dd className="font-display text-xl font-bold">{stats.accepted}</dd></div>
              <div className="min-w-0"><dt className="text-sm text-dim">Cancelled by you</dt><dd className="font-display text-xl font-bold">{stats.cancelled}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
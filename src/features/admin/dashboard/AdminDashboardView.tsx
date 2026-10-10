'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Kpi } from '@/components/admin/Kpi';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { BarChart } from '@/components/shared/BarChart';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDateTime, formatNaira, timeAgo } from '@/lib/format';
import { delta, kpis, previousRange, rangeDays, revenueByDay } from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';
import type { RideStatus } from '@/types/admin';

const STATUS_ORDER: RideStatus[] = ['completed', 'in_progress', 'scheduled', 'cancelled'];

export function AdminDashboardView() {
  const loaded = useAdmin((s) => s.loaded);
  const users = useAdmin((s) => s.users);
  const drivers = useAdmin((s) => s.drivers);
  const rides = useAdmin((s) => s.rides);
  const payments = useAdmin((s) => s.payments);
  const audit = useAdmin((s) => s.audit);

  const d = useMemo(() => {
    const now = new Date();
    const range = rangeDays(7, now);
    const cur = kpis(rides, range);
    const prev = kpis(rides, previousRange(range));
    const byStatus = STATUS_ORDER.map((s) => ({ status: s, count: rides.filter((r) => r.status === s).length }));
    return { cur, prev, chart: revenueByDay(rides, 14, now), byStatus, maxStatus: Math.max(1, ...byStatus.map((x) => x.count)) };
  }, [rides]);

  if (!loaded) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="skeleton h-28" /><div className="skeleton h-56" /><div className="skeleton h-56" />
      </div>
    );
  }

  const pending = drivers.filter((x) => x.status === 'pending').length;
  const failed = payments.filter((p) => p.status === 'failed').length;
  const live = rides.filter((r) => r.status === 'in_progress').length;
  const userName = (id: string) => users.find((u) => u.id === id)?.name ?? 'Unknown rider';

  const attention = [
    { show: pending > 0, text: `${pending} ${pending === 1 ? 'driver is' : 'drivers are'} waiting for approval`, href: '/admin/drivers', cta: 'Review' },
    { show: failed > 0, text: `${failed} failed ${failed === 1 ? 'payment needs' : 'payments need'} attention`, href: '/admin/payments', cta: 'Resolve' },
    { show: live > 0, text: `${live} ${live === 1 ? 'ride is' : 'rides are'} in progress right now`, href: '/admin/rides', cta: 'View' },
  ].filter((a) => a.show);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="How the platform performed over the last 7 days." />

      <dl className="card grid grid-cols-2 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line">
        <Kpi label="Gross bookings" value={formatNaira(d.cur.gmv)} delta={delta(d.cur.gmv, d.prev.gmv)} />
        <Kpi label="Platform revenue" value={formatNaira(d.cur.revenue)} delta={delta(d.cur.revenue, d.prev.revenue)} />
        <Kpi label="Completed rides" value={String(d.cur.completed)} delta={delta(d.cur.completed, d.prev.completed)} />
        <Kpi label="Cancellation rate" value={`${d.cur.cancellationRate}%`} delta={delta(d.cur.cancellationRate, d.prev.cancellationRate)} invert />
      </dl>

      <section className="card" aria-labelledby="attention-title">
        <h2 id="attention-title" className="font-display text-lg font-bold">Needs attention</h2>
        {attention.length === 0 ? (
          <p className="mt-3 text-dim">Nothing needs your attention right now.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {attention.map((a) => (
              <li key={a.href} className="flex items-center justify-between gap-3 py-3">
                <span>{a.text}</span>
                <Link href={a.href} className="btn-ghost px-4 py-1.5 text-sm">{a.cta}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card" aria-labelledby="rev-title">
          <h2 id="rev-title" className="font-display text-lg font-bold">Gross bookings, last 14 days</h2>
          <div className="mt-5">
            <BarChart
              data={d.chart.map((x) => ({ label: x.label, value: x.gmv }))}
              labelEvery={2}
              format={formatNaira}
              ariaLabel={`Gross bookings per day over the last 14 days. Total ${formatNaira(d.chart.reduce((n, x) => n + x.gmv, 0))}.`}
            />
          </div>
        </section>

        <section className="card" aria-labelledby="status-title">
          <h2 id="status-title" className="font-display text-lg font-bold">Rides by status</h2>
          <ul className="mt-4 space-y-3">
            {d.byStatus.map((x) => (
              <li key={x.status} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0"><StatusBadge status={x.status} /></span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                  <span className="block h-full rounded-full bg-signal" style={{ width: `${(x.count / d.maxStatus) * 100}%` }} />
                </span>
                <span className="w-10 shrink-0 text-right text-dim">{x.count}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
            <div><dt className="text-dim">Riders</dt><dd className="font-semibold">{users.filter((u) => u.status === 'active').length} active of {users.length}</dd></div>
            <div><dt className="text-dim">Drivers</dt><dd className="font-semibold">{drivers.filter((x) => x.status === 'active').length} active of {drivers.length}</dd></div>
          </dl>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card" aria-labelledby="recent-title">
          <div className="flex items-baseline justify-between">
            <h2 id="recent-title" className="font-display text-lg font-bold">Latest rides</h2>
            <Link href="/admin/rides" className="text-sm text-signal hover:underline">View all</Link>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {rides.filter((r) => r.status !== 'scheduled').slice(0, 6).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.pickup} to {r.destination}</span>
                  <span className="block text-sm text-dim">{userName(r.userId)} · {formatDateTime(r.at)}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-medium">{formatNaira(r.fare)}</span>
                  <StatusBadge status={r.status} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="activity-title">
          <h2 id="activity-title" className="font-display text-lg font-bold">Recent admin activity</h2>
          {audit.length === 0 ? (
            <p className="mt-4 text-dim">No admin actions yet. Approve a driver or refund a payment and it will be logged here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {audit.slice(0, 6).map((a) => (
                <li key={a.id} className="py-2.5">
                  <p>{a.message}</p>
                  <p className="text-sm text-dim">{timeAgo(a.at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Kpi } from '@/components/admin/Kpi';
import { BarChart } from '@/components/shared/BarChart';
import { PageHeader } from '@/components/shared/PageHeader';
import { downloadCsv } from '@/lib/download';
import { TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import {
  delta, driverStats, inRange, kpis, previousRange, rangeDays, revenueByDay, revenueByTier, ridesByHour, toCsv, topRoutes,
} from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';

const PERIODS = [7, 30, 90];

export function ReportsView() {
  const loaded = useAdmin((s) => s.loaded);
  const rides = useAdmin((s) => s.rides);
  const users = useAdmin((s) => s.users);
  const drivers = useAdmin((s) => s.drivers);
  const payments = useAdmin((s) => s.payments);
  const [days, setDays] = useState(30);
  const now = useMemo(() => new Date(), []);

  const r = useMemo(() => {
    const range = rangeDays(days, now);
    const inPeriod = rides.filter((x) => inRange(x.at, range));
    const dStats = driverStats(inPeriod);
    return {
      range,
      inPeriod,
      cur: kpis(rides, range),
      prev: kpis(rides, previousRange(range)),
      daily: revenueByDay(rides, days, now),
      hours: ridesByHour(inPeriod),
      routes: topRoutes(inPeriod, 5),
      tiers: revenueByTier(inPeriod),
      topDrivers: drivers
        .map((d) => ({ d, s: dStats.get(d.id) }))
        .filter((x) => x.s)
        .sort((a, b) => b.s!.earnings - a.s!.earnings)
        .slice(0, 5),
    };
  }, [rides, drivers, days, now]);

  const userName = new Map(users.map((u) => [u.id, u.name]));
  const driverName = new Map(drivers.map((d) => [d.id, d.name]));
  const stamp = now.toISOString().slice(0, 10);

  const exportRides = () => {
    const csv = toCsv(r.inPeriod, [
      { header: 'Ride ID', value: (x) => x.id },
      { header: 'Date and time', value: (x) => x.at },
      { header: 'Rider', value: (x) => userName.get(x.userId) ?? '' },
      { header: 'Driver', value: (x) => (x.driverId ? driverName.get(x.driverId) ?? '' : '') },
      { header: 'Pickup', value: (x) => x.pickup },
      { header: 'Destination', value: (x) => x.destination },
      { header: 'Ride type', value: (x) => TIERS[x.tier].label },
      { header: 'Distance (km)', value: (x) => x.distanceKm },
      { header: 'Fare (NGN)', value: (x) => x.fare },
      { header: 'Commission (NGN)', value: (x) => x.commission },
      { header: 'Status', value: (x) => x.status },
      { header: 'Payment method', value: (x) => x.method },
    ]);
    downloadCsv(`ridein-rides-${days}d-${stamp}.csv`, csv);
    toast.success(`Exported ${r.inPeriod.length} rides`);
  };

  const exportPayments = () => {
    const csv = toCsv(payments, [
      { header: 'Payment ID', value: (x) => x.id },
      { header: 'Ride ID', value: (x) => x.rideId },
      { header: 'Rider', value: (x) => userName.get(x.userId) ?? '' },
      { header: 'Amount (NGN)', value: (x) => x.amount },
      { header: 'Method', value: (x) => x.method },
      { header: 'Status', value: (x) => x.status },
      { header: 'Date and time', value: (x) => x.at },
    ]);
    downloadCsv(`ridein-payments-${stamp}.csv`, csv);
    toast.success(`Exported ${payments.length} payments`);
  };

  const exportDrivers = () => {
    const stats = driverStats(rides);
    const csv = toCsv(drivers, [
      { header: 'Driver ID', value: (x) => x.id },
      { header: 'Name', value: (x) => x.name },
      { header: 'Email', value: (x) => x.email },
      { header: 'Vehicle', value: (x) => x.vehicle },
      { header: 'Plate', value: (x) => x.plate },
      { header: 'Status', value: (x) => x.status },
      { header: 'Trips', value: (x) => stats.get(x.id)?.trips ?? 0 },
      { header: 'Earnings (NGN)', value: (x) => stats.get(x.id)?.earnings ?? 0 },
      { header: 'Average rating', value: (x) => (stats.get(x.id)?.rating ?? 0).toFixed(2) },
    ]);
    downloadCsv(`ridein-drivers-${stamp}.csv`, csv);
    toast.success(`Exported ${drivers.length} drivers`);
  };

  const maxHour = Math.max(1, ...r.hours);
  const peak = r.hours.indexOf(maxHour);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Performance over a period, compared with the period before it."
        action={
          <fieldset className="flex rounded-xl border border-line p-1">
            <legend className="sr-only">Period</legend>
            {PERIODS.map((p) => (
              <label key={p} className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal ${days === p ? 'bg-signal text-signal-ink' : 'text-dim hover:text-mist'}`}>
                <input type="radio" name="period" className="sr-only" checked={days === p} onChange={() => setDays(p)} />
                {p} days
              </label>
            ))}
          </fieldset>
        }
      />

      {!loaded ? (
        <div className="space-y-6" aria-busy="true"><div className="skeleton h-28" /><div className="skeleton h-56" /></div>
      ) : (
        <div className="space-y-6">
          <dl className="card grid grid-cols-2 gap-y-5 sm:grid-cols-5 sm:divide-x sm:divide-line">
            <Kpi label="Gross bookings" value={formatNaira(r.cur.gmv)} delta={delta(r.cur.gmv, r.prev.gmv)} />
            <Kpi label="Platform revenue" value={formatNaira(r.cur.revenue)} delta={delta(r.cur.revenue, r.prev.revenue)} />
            <Kpi label="Completed rides" value={String(r.cur.completed)} delta={delta(r.cur.completed, r.prev.completed)} />
            <Kpi label="Average fare" value={formatNaira(r.cur.avgFare)} delta={delta(r.cur.avgFare, r.prev.avgFare)} />
            <Kpi label="Cancellation rate" value={`${r.cur.cancellationRate}%`} delta={delta(r.cur.cancellationRate, r.prev.cancellationRate)} invert />
          </dl>

          <section className="card" aria-labelledby="rev-title">
            <h2 id="rev-title" className="font-display text-lg font-bold">Gross bookings per day</h2>
            <div className="mt-5">
              <BarChart
                data={r.daily.map((d) => ({ label: d.label, value: d.gmv }))}
                labelEvery={days === 7 ? 1 : days === 30 ? 5 : 15}
                format={formatNaira}
                ariaLabel={`Gross bookings per day over the last ${days} days. Total ${formatNaira(r.cur.gmv)}.`}
              />
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="card" aria-labelledby="hours-title">
              <h2 id="hours-title" className="font-display text-lg font-bold">When riders travel</h2>
              <p className="mt-1 text-sm text-dim">Completed rides by hour of day. Busiest hour: {r.cur.completed ? `${peak}:00` : '—'}.</p>
              <div className="mt-5">
                <BarChart
                  data={r.hours.map((v, h) => ({ label: String(h), value: v }))}
                  labelEvery={3}
                  ariaLabel={`Completed rides by hour of day. Busiest hour ${peak}:00 with ${maxHour} rides.`}
                />
              </div>
            </section>

            <section className="card" aria-labelledby="tier-title">
              <h2 id="tier-title" className="font-display text-lg font-bold">By ride type</h2>
              <ul className="mt-4 divide-y divide-line">
                {r.tiers.map((t) => (
                  <li key={t.tier} className="flex items-center justify-between gap-3 py-3">
                    <span><span className="block font-medium">{TIERS[t.tier].label}</span><span className="block text-sm text-dim">{t.rides} rides · revenue {formatNaira(t.revenue)}</span></span>
                    <span className="font-display font-bold">{formatNaira(t.gmv)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card" aria-labelledby="routes-title">
              <h2 id="routes-title" className="font-display text-lg font-bold">Top routes</h2>
              {r.routes.length === 0 ? <p className="mt-4 text-dim">No completed rides in this period.</p> : (
                <ol className="mt-4 divide-y divide-line">
                  {r.routes.map((x) => (
                    <li key={x.route} className="flex justify-between gap-3 py-2.5"><span className="truncate">{x.route}</span><span className="shrink-0 text-dim">{x.count} {x.count === 1 ? 'ride' : 'rides'}</span></li>
                  ))}
                </ol>
              )}
            </section>

            <section className="card" aria-labelledby="drivers-title">
              <h2 id="drivers-title" className="font-display text-lg font-bold">Top drivers</h2>
              {r.topDrivers.length === 0 ? <p className="mt-4 text-dim">No completed rides in this period.</p> : (
                <ol className="mt-4 divide-y divide-line">
                  {r.topDrivers.map(({ d, s }) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                      <span><span className="block font-medium">{d.name}</span><span className="text-sm text-dim">{s!.trips} trips{s!.rating ? ` · ${s!.rating.toFixed(2)} ★` : ''}</span></span>
                      <span className="font-display font-bold">{formatNaira(s!.earnings)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <section className="card" aria-labelledby="export-title">
            <h2 id="export-title" className="font-display text-lg font-bold">Export data</h2>
            <p className="mt-1 text-dim">Download CSV files that open in Excel or Google Sheets.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-ghost" onClick={exportRides}>Rides, last {days} days ({r.inPeriod.length})</button>
              <button type="button" className="btn-ghost" onClick={exportPayments}>All payments ({payments.length})</button>
              <button type="button" className="btn-ghost" onClick={exportDrivers}>Drivers ({drivers.length})</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

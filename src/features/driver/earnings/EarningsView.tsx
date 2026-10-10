'use client';

import { useMemo, useState } from 'react';
import { BarChart } from '@/components/driver/BarChart';
import { PageHeader } from '@/components/shared/PageHeader';
import { byTier, COMMISSION, dailyTotals, filterDays, summarize } from '@/lib/driver';
import { TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import { useDriver } from '@/store/useDriver';

const PERIODS = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
];

export function EarningsView() {
  const loaded = useDriver((s) => s.loaded);
  const history = useDriver((s) => s.history);
  const loadSample = useDriver((s) => s.loadSample);
  const [days, setDays] = useState(7);

  const data = useMemo(() => {
    const now = new Date();
    const inPeriod = filterDays(history, days, now);
    return { sum: summarize(inPeriod), daily: dailyTotals(history, days, now), tiers: byTier(inPeriod), trips: inPeriod };
  }, [history, days]);

  const average = data.sum.trips ? Math.round(data.sum.net / data.sum.trips) : 0;
  const best = data.daily.reduce((a, b) => (b.net > a.net ? b : a), data.daily[0]);

  return (
    <>
      <PageHeader
        title="Earnings"
        description={`You keep ${Math.round((1 - COMMISSION) * 100)}% of every fare, plus all tips.`}
        action={
          <fieldset className="flex rounded-xl border border-line p-1">
            <legend className="sr-only">Period</legend>
            {PERIODS.map((p) => (
              <label key={p.days} className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal ${days === p.days ? 'bg-signal text-signal-ink' : 'text-dim hover:text-mist'}`}>
                <input type="radio" name="period" className="sr-only" checked={days === p.days} onChange={() => setDays(p.days)} />
                {p.label}
              </label>
            ))}
          </fieldset>
        }
      />

      {!loaded ? (
        <div className="space-y-6" aria-busy="true"><div className="skeleton h-28" /><div className="skeleton h-56" /></div>
      ) : history.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">Your earnings will appear here once you complete trips.</p>
          <button type="button" className="btn-ghost mt-4" onClick={loadSample}>Load sample trips</button>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="card" aria-labelledby="net-title">
            <h2 id="net-title" className="text-sm font-medium text-dim">Net earnings, last {days} days</h2>
            <p className="font-display text-4xl font-extrabold text-signal">{formatNaira(data.sum.net)}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
              <div><dt className="text-sm text-dim">Trips</dt><dd className="font-display text-xl font-bold">{data.sum.trips}</dd></div>
              <div><dt className="text-sm text-dim">Gross fares</dt><dd className="font-display text-xl font-bold">{formatNaira(data.sum.gross)}</dd></div>
              <div><dt className="text-sm text-dim">Commission</dt><dd className="font-display text-xl font-bold">−{formatNaira(data.sum.commission)}</dd></div>
              <div><dt className="text-sm text-dim">Tips</dt><dd className="font-display text-xl font-bold">{formatNaira(data.sum.tips)}</dd></div>
            </dl>
          </section>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="card" aria-labelledby="daily-title">
              <h2 id="daily-title" className="font-display text-lg font-bold">Daily earnings</h2>
              <div className="mt-5">
                <BarChart
                  data={data.daily.map((d) => ({ label: d.label, value: d.net }))}
                  labelEvery={days > 7 ? 5 : 1}
                  format={formatNaira}
                  ariaLabel={`Net earnings per day over the last ${days} days. Best day ${best.date} at ${formatNaira(best.net)}.`}
                />
              </div>
              {data.sum.trips > 0 && (
                <p className="mt-4 text-sm text-dim">Average per trip <span className="font-semibold text-mist">{formatNaira(average)}</span> · best day <span className="font-semibold text-mist">{formatNaira(best.net)}</span></p>
              )}
            </section>

            <section className="card" aria-labelledby="tier-title">
              <h2 id="tier-title" className="font-display text-lg font-bold">By ride type</h2>
              <ul className="mt-4 divide-y divide-line">
                {data.tiers.map((t) => (
                  <li key={t.tier} className="flex items-center justify-between gap-3 py-3">
                    <span>
                      <span className="block font-medium">{TIERS[t.tier].label}</span>
                      <span className="block text-sm text-dim">{t.trips} {t.trips === 1 ? 'trip' : 'trips'}</span>
                    </span>
                    <span className="font-display font-bold">{formatNaira(t.net)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Stars } from '@/components/driver/Stars';
import { PageHeader } from '@/components/shared/PageHeader';
import { filterDays, summarize } from '@/lib/driver';
import { TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import { useDriver } from '@/store/useDriver';

const PAGE = 15;
const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: '30', label: 'Last 30 days' },
  { value: '7', label: 'Last 7 days' },
  { value: '1', label: 'Today' },
];

const when = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export function TripHistoryView() {
  const loaded = useDriver((s) => s.loaded);
  const history = useDriver((s) => s.history);
  const loadSample = useDriver((s) => s.loadSample);
  const [period, setPeriod] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'highest'>('newest');
  const [shown, setShown] = useState(PAGE);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = period === 'all' ? history : filterDays(history, Number(period), new Date());
    return base
      .filter((t) => !q || `${t.rider} ${t.pickup} ${t.destination}`.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'newest' ? b.completedAt.localeCompare(a.completedAt) : b.earning + b.tip - (a.earning + a.tip)));
  }, [history, period, search, sort]);

  const total = summarize(visible);

  return (
    <>
      <PageHeader title="Trip history" description="Every trip you have completed." />

      {!loaded ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading trips"><div className="skeleton h-20" /><div className="skeleton h-20" /></div>
      ) : history.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">No trips yet. Completed rides will be listed here.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/driver/incoming" className="btn-primary">Find a ride</Link>
            <button type="button" className="btn-ghost" onClick={loadSample}>Load sample trips</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="mb-5 flex flex-wrap gap-3">
            <input type="search" aria-label="Search trips by rider or place" placeholder="Search rider or place" className="field-input min-w-0 flex-1"
              value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} />
            <select aria-label="Period" className="field-input w-auto" value={period} onChange={(e) => { setPeriod(e.target.value); setShown(PAGE); }}>
              {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <select aria-label="Sort trips" className="field-input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="newest">Newest first</option>
              <option value="highest">Highest earnings</option>
            </select>
          </div>

          <p className="mb-3 text-sm text-dim" role="status">
            {visible.length} {visible.length === 1 ? 'trip' : 'trips'} · you earned <span className="font-semibold text-mist">{formatNaira(total.net)}</span>
          </p>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-dim">No trips match your filters.</p>
          ) : (
            <>
              <ul className="space-y-3">
                {visible.slice(0, shown).map((t) => (
                  <li key={t.id} className="rounded-xl border border-line bg-raised/50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold">{t.pickup} <span className="text-dim">to</span> {t.destination}</p>
                        <p className="text-sm text-dim">{when(t.completedAt)} · {t.distanceKm} km · {TIERS[t.tier].label} · {t.rider}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-lg font-bold">{formatNaira(t.earning + t.tip)}</p>
                        <p className="text-xs text-dim">Fare {formatNaira(t.fare)}{t.tip > 0 && ` · tip ${formatNaira(t.tip)}`}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-sm"><Stars value={t.rating} />{t.comment && <span className="ml-2 text-dim">“{t.comment}”</span>}</p>
                  </li>
                ))}
              </ul>
              {shown < visible.length && (
                <div className="mt-5 text-center">
                  <button type="button" className="btn-ghost" onClick={() => setShown((n) => n + PAGE)}>Show more ({visible.length - shown} left)</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}

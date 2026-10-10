'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Stars } from '@/components/driver/Stars';
import { PageHeader } from '@/components/shared/PageHeader';
import { ratingStats } from '@/lib/driver';
import { useDriver } from '@/store/useDriver';

const TARGET = 4.5;
const TIPS = [
  'Be at the pickup point on time and confirm the rider’s name.',
  'Keep the car clean and at a comfortable temperature.',
  'Follow the route shown unless the rider asks you to change it.',
  'Offer help with luggage and greet riders politely.',
];

const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(iso));

export function RatingsView() {
  const loaded = useDriver((s) => s.loaded);
  const history = useDriver((s) => s.history);
  const loadSample = useDriver((s) => s.loadSample);
  const stats = useMemo(() => ratingStats(history), [history]);
  const feedback = useMemo(() => history.filter((t) => t.comment).slice(0, 8), [history]);

  return (
    <>
      <PageHeader title="Ratings" description="What riders say about your trips." />

      {!loaded ? (
        <div className="space-y-6" aria-busy="true"><div className="skeleton h-40" /><div className="skeleton h-40" /></div>
      ) : stats.count === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">Riders rate you after each trip. Your ratings will show up here.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/driver/incoming" className="btn-primary">Find a ride</Link>
            <button type="button" className="btn-ghost" onClick={loadSample}>Load sample trips</button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <section className="card text-center" aria-labelledby="avg-title">
              <h2 id="avg-title" className="text-sm font-medium text-dim">Average rating</h2>
              <p className="font-display text-6xl font-extrabold">{stats.average.toFixed(2)}</p>
              <p className="mt-1 text-2xl"><Stars value={stats.average} /></p>
              <p className="mt-2 text-sm text-dim">from {stats.count} {stats.count === 1 ? 'rating' : 'ratings'}</p>
              <p className={`mt-4 rounded-xl px-4 py-2 text-sm font-medium ${stats.average >= TARGET ? 'bg-ok/10 text-ok' : 'bg-signal/10 text-signal'}`}>
                {stats.average >= TARGET ? `You’re above the ${TARGET.toFixed(1)} target. Great work.` : `The target is ${TARGET.toFixed(1)}. See the tips below.`}
              </p>
            </section>

            <section className="card" aria-labelledby="dist-title">
              <h2 id="dist-title" className="font-display text-lg font-bold">Rating breakdown</h2>
              <ul className="mt-4 space-y-3">
                {[5, 4, 3, 2, 1].map((n) => {
                  const count = stats.distribution[n];
                  const pct = Math.round((count / stats.count) * 100);
                  return (
                    <li key={n} className="flex items-center gap-3 text-sm">
                      <span className="w-12 shrink-0">{n} star{n > 1 && 's'}</span>
                      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                        <span className="block h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-20 shrink-0 text-right text-dim">{count} ({pct}%)</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="card" aria-labelledby="feedback-title">
              <h2 id="feedback-title" className="font-display text-lg font-bold">Recent feedback</h2>
              {feedback.length === 0 ? (
                <p className="mt-4 text-dim">No written feedback yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-line">
                  {feedback.map((t) => (
                    <li key={t.id} className="py-3">
                      <p className="flex flex-wrap items-center gap-2 text-sm"><Stars value={t.rating} /><span className="text-dim">{t.rider} · {when(t.completedAt)}</span></p>
                      <p className="mt-1">“{t.comment}”</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card" aria-labelledby="tips-title">
              <h2 id="tips-title" className="font-display text-lg font-bold">Tips for great ratings</h2>
              <ul className="mt-4 space-y-3">
                {TIPS.map((t) => (
                  <li key={t} className="flex gap-3"><span aria-hidden="true" className="mt-0.5 text-signal">✓</span><span>{t}</span></li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

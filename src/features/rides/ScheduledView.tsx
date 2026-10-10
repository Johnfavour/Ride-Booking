'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { RideCard } from '@/components/shared/RideCard';
import { toDate } from '@/lib/datetime';
import { dayLabel } from '@/lib/format';
import { displayStatus } from '@/lib/status';
import { useBookings } from '@/store/useBookings';
import type { Booking } from '@/types/booking';
import { useRideActions } from './useRideActions';

export function ScheduledView() {
  const { bookings, loaded } = useBookings();
  const { askCancel, dialog } = useRideActions();

  const groups = useMemo(() => {
    const upcoming = bookings
      .filter((b) => displayStatus(b) === 'upcoming')
      .sort((a, b) => toDate(a.date, a.time).getTime() - toDate(b.date, b.time).getTime());
    const map = new Map<string, Booking[]>();
    for (const b of upcoming) map.set(b.date, [...(map.get(b.date) ?? []), b]);
    return [...map.entries()];
  }, [bookings]);

  const total = groups.reduce((n, [, items]) => n + items.length, 0);

  return (
    <>
      <PageHeader
        title="Scheduled rides"
        description={loaded ? `${total} upcoming ${total === 1 ? 'ride' : 'rides'}, soonest first.` : undefined}
        action={<Link href="/customer/book" className="btn-primary py-2">Schedule a ride</Link>}
      />
      {!loaded ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading rides"><div className="skeleton h-28" /><div className="skeleton h-28" /></div>
      ) : groups.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">Nothing scheduled. Plan a ride ahead and it will show up here.</p>
          <Link href="/customer/book" className="btn-primary mt-4">Book a ride</Link>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map(([date, items]) => (
            <section key={date} aria-labelledby={`day-${date}`}>
              <h2 id={`day-${date}`} className="mb-3 font-display text-lg font-bold">{dayLabel(date)}</h2>
              <ul className="space-y-3">
                {items.map((b) => <RideCard key={b.id} booking={b} onCancel={() => askCancel(b)} />)}
              </ul>
            </section>
          ))}
        </div>
      )}
      {dialog}
    </>
  );
}


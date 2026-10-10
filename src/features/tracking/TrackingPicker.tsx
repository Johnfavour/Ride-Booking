'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { RideCard } from '@/components/shared/RideCard';
import { toDate } from '@/lib/datetime';
import { displayStatus } from '@/lib/status';
import { useBookings } from '@/store/useBookings';

export function TrackingPicker() {
  const { bookings, loaded } = useBookings();
  const upcoming = useMemo(
    () => bookings.filter((b) => displayStatus(b) === 'upcoming').sort((a, b) => toDate(a.date, a.time).getTime() - toDate(b.date, b.time).getTime()),
    [bookings],
  );

  return (
    <>
      <PageHeader title="Ride tracking" description="Choose an upcoming ride to follow it live. Trips are simulated in the demo." />
      {!loaded ? (
        <div className="skeleton h-28" aria-busy="true" />
      ) : upcoming.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">No upcoming rides to track. Book one and you can follow it here.</p>
          <Link href="/customer/book" className="btn-primary mt-4">Book a ride</Link>
        </div>
      ) : (
        <ul className="space-y-3">{upcoming.map((b) => <RideCard key={b.id} booking={b} />)}</ul>
      )}
    </>
  );
}

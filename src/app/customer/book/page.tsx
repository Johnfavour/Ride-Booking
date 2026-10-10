import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookingFlow } from '@/features/booking/BookingFlow';

export const metadata: Metadata = { title: 'Book a ride' };

// BookingFlow reads ?rebook= from the URL, which requires a Suspense boundary.
export default function Page() {
  return (
    <Suspense fallback={<div className="card" aria-busy="true"><div className="skeleton h-72" /></div>}>
      <BookingFlow />
    </Suspense>
  );
}

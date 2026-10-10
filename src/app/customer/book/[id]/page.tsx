import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BookingFlow } from '@/features/booking/BookingFlow';

export const metadata: Metadata = { title: 'Edit ride' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="card" aria-busy="true"><div className="skeleton h-72" /></div>}>
      <BookingFlow editId={id} />
    </Suspense>
  );
}

import type { Metadata } from 'next';
import { TrackingView } from '@/features/tracking/TrackingView';

export const metadata: Metadata = { title: 'Ride tracking' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TrackingView id={id} />;
}

import type { Metadata } from 'next';
import { TrackingPicker } from '@/features/tracking/TrackingPicker';

export const metadata: Metadata = { title: 'Ride tracking' };

export default function Page() {
  return <TrackingPicker />;
}

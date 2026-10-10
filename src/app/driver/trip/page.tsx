import type { Metadata } from 'next';
import { CurrentTripView } from '@/features/driver/trip/CurrentTripView';

export const metadata: Metadata = { title: 'Current trip' };

export default function Page() {
  return <CurrentTripView />;
}

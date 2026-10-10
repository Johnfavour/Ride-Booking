import type { Metadata } from 'next';
import { TripHistoryView } from '@/features/driver/history/TripHistoryView';

export const metadata: Metadata = { title: 'Trip history' };

export default function Page() {
  return <TripHistoryView />;
}

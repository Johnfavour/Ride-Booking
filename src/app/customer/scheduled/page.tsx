import type { Metadata } from 'next';
import { ScheduledView } from '@/features/rides/ScheduledView';

export const metadata: Metadata = { title: 'Scheduled rides' };

export default function Page() {
  return <ScheduledView />;
}

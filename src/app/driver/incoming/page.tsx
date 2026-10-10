import type { Metadata } from 'next';
import { IncomingView } from '@/features/driver/incoming/IncomingView';

export const metadata: Metadata = { title: 'Incoming ride' };

export default function Page() {
  return <IncomingView />;
}

import type { Metadata } from 'next';
import { EarningsView } from '@/features/driver/earnings/EarningsView';

export const metadata: Metadata = { title: 'Earnings' };

export default function Page() {
  return <EarningsView />;
}

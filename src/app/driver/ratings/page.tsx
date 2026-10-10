import type { Metadata } from 'next';
import { RatingsView } from '@/features/driver/ratings/RatingsView';

export const metadata: Metadata = { title: 'Ratings' };

export default function Page() {
  return <RatingsView />;
}

import type { Metadata } from 'next';
import { RidesView } from '@/features/admin/rides/RidesView';

export const metadata: Metadata = { title: 'Rides' };

export default function Page() {
  return <RidesView />;
}

import type { Metadata } from 'next';
import { MyRidesView } from '@/features/rides/MyRidesView';

export const metadata: Metadata = { title: 'My rides' };

export default function Page() {
  return <MyRidesView />;
}

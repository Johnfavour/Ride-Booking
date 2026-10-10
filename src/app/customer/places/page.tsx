import type { Metadata } from 'next';
import { PlacesView } from '@/features/places/PlacesView';

export const metadata: Metadata = { title: 'Saved places' };

export default function Page() {
  return <PlacesView />;
}

import type { Metadata } from 'next';
import { DriversView } from '@/features/admin/drivers/DriversView';

export const metadata: Metadata = { title: 'Drivers' };

export default function Page() {
  return <DriversView />;
}

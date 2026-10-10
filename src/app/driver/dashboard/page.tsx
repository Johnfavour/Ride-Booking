import type { Metadata } from 'next';
import { DriverDashboardView } from '@/features/driver/dashboard/DriverDashboardView';

export const metadata: Metadata = { title: 'Dashboard' };

export default function Page() {
  return <DriverDashboardView />;
}

import type { Metadata } from 'next';
import { DriverProfileView } from '@/features/driver/profile/DriverProfileView';

export const metadata: Metadata = { title: 'Profile' };

export default function Page() {
  return <DriverProfileView />;
}

import type { Metadata } from 'next';
import { AuthGate } from '@/components/auth/AuthGate';
import { DriverShell } from '@/components/driver/DriverShell';

export const metadata: Metadata = {
  title: { default: 'Driver', template: '%s | RideIn Driver' },
  robots: { index: false, follow: false },
};

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate role="driver">
      <DriverShell>{children}</DriverShell>
    </AuthGate>
  );
}
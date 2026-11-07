import type { Metadata } from 'next';
import { AuthGate } from '@/components/auth/AuthGate';
import { CustomerShell } from '@/components/customer/CustomerShell';

export const metadata: Metadata = {
  title: { default: 'Account', template: '%s | RideIn' },
  robots: { index: false, follow: false },
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate role="rider">
      <CustomerShell>{children}</CustomerShell>
    </AuthGate>
  );
}
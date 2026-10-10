import type { Metadata } from 'next';
import { CustomerShell } from '@/components/customer/CustomerShell';

export const metadata: Metadata = {
  title: { default: 'Account', template: '%s | RideIn' },
};

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return <CustomerShell>{children}</CustomerShell>;
}

import type { Metadata } from 'next';
import { AdminPaymentsView } from '@/features/admin/payments/AdminPaymentsView';

export const metadata: Metadata = { title: 'Payments' };

export default function Page() {
  return <AdminPaymentsView />;
}

import type { Metadata } from 'next';
import { ReportsView } from '@/features/admin/reports/ReportsView';

export const metadata: Metadata = { title: 'Reports' };

export default function Page() {
  return <ReportsView />;
}

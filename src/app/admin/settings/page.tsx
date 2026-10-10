import type { Metadata } from 'next';
import { AdminSettingsView } from '@/features/admin/settings/AdminSettingsView';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
  return <AdminSettingsView />;
}

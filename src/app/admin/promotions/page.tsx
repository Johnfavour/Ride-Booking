import type { Metadata } from 'next';
import { PromotionsView } from '@/features/admin/promotions/PromotionsView';

export const metadata: Metadata = { title: 'Promotions' };

export default function Page() {
  return <PromotionsView />;
}

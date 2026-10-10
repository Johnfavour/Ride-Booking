import type { PromoState, Promotion } from '@/types/admin';
import { toISODate } from './datetime';
import { formatNaira } from './format';

/** Where a promotion stands today. Terminal states win over paused. */
export function promoState(p: Promotion, now = new Date()): PromoState {
  const today = toISODate(now);
  if (today > p.endsAt) return 'expired';
  if (p.used >= p.maxUses) return 'exhausted';
  if (p.paused) return 'paused';
  if (today < p.startsAt) return 'scheduled';
  return 'active';
}

export const discountLabel = (p: Promotion) => (p.type === 'percent' ? `${p.value}% off` : `${formatNaira(p.value)} off`);

/** Discount a rider would get on a fare, or 0 if the fare is below the minimum. */
export function discountFor(p: Promotion, fare: number): number {
  if (fare < p.minFare) return 0;
  const raw = p.type === 'percent' ? Math.round((fare * p.value) / 100) : p.value;
  return Math.min(raw, fare);
}

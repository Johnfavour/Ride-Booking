import type { RideTier } from '@/types/booking';
import { TIERS } from './fare';

export const SITE = {
  name: 'RideIn',
  supportEmail: 'support@ridein.example',
};

export const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/safety', label: 'Safety' },
  { href: '/help', label: 'Help' },
] as const;

/** Ride types shown on the marketing pages, derived from the same tiers the fare calculator uses. */
export const RIDE_TYPES = (Object.keys(TIERS) as RideTier[]).map((id) => ({ id, ...TIERS[id] }));

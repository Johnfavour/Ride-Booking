import type { Role } from '@/types/auth';

export const DASHBOARD: Record<Role, string> = {
  rider: '/customer/dashboard',
  driver: '/driver/dashboard',
};

const AREA: Record<Role, string> = { rider: '/customer', driver: '/driver' };

export const dashboardFor = (role: Role) => DASHBOARD[role];

/** Anything other than "driver" means rider, so a mangled link still lands somewhere sensible. */
export const parseRole = (value: string | null | undefined): Role => (value === 'driver' ? 'driver' : 'rider');

/**
 * Where to send someone after signing in. A `?next=` address is only followed when it stays
 * inside that person's own area, so it can't be used to bounce them to another site or another role's pages.
 */
export function safeNext(next: string | null | undefined, role: Role): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return DASHBOARD[role];
  const path = next.split(/[?#]/)[0];
  const area = AREA[role];
  return path === area || path.startsWith(`${area}/`) ? next : DASHBOARD[role];
}

/** One-tap accounts for people who just want to look around. Their passwords are public on purpose. */
export const DEMO_ACCOUNTS = {
  rider: { name: 'Demo Rider', email: 'demo.rider@ridein.example', phone: '+234 801 000 0001', password: 'demo-pass-1' },
  driver: {
    name: 'Demo Driver', email: 'demo.driver@ridein.example', phone: '+234 801 000 0002', password: 'demo-pass-1',
    vehicle: 'Toyota Corolla', color: 'Silver', plate: 'DEM-123OK',
  },
} as const;



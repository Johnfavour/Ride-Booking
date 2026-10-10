import type { Place, RideTier } from '@/types/booking';

export const MIN_LEAD_MINUTES = 15;

export const TIERS: Record<
  RideTier,
  { label: string; blurb: string; seats: number; base: number; perKm: number }
> = {
  economy: { label: 'Economy', blurb: 'Everyday rides, up to 4 seats', seats: 4, base: 600, perKm: 130 },
  comfort: { label: 'Comfort', blurb: 'Newer cars with extra legroom', seats: 4, base: 900, perKm: 190 },
  xl: { label: 'XL', blurb: 'Vans and SUVs, up to 6 seats', seats: 6, base: 1400, perKm: 260 },
};

const ROAD_FACTOR = 1.35; // straight-line -> typical road distance
const AVG_SPEED_KMH = 28;

type Coord = Pick<Place, 'lat' | 'lon'>;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km (haversine). */
export function distanceKm(a: Coord, b: Coord): number {
  const R = 6371;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function roadDistanceKm(a: Coord, b: Coord): number {
  return Math.round(distanceKm(a, b) * ROAD_FACTOR * 10) / 10;
}

export function estimateMinutes(km: number): number {
  return Math.max(5, Math.round((km / AVG_SPEED_KMH) * 60));
}

/** Peak hours and late nights cost more. `time` is "HH:mm". */
export function surgeMultiplier(time: string): number {
  const hour = Number(time.slice(0, 2));
  if ((hour >= 7 && hour < 10) || (hour >= 16 && hour < 20)) return 1.3;
  if (hour >= 22 || hour < 5) return 1.2;
  return 1;
}

export interface FareBreakdown {
  base: number;
  distanceCharge: number;
  surcharge: number;
  multiplier: number;
  total: number;
}

export function computeFare(km: number, tier: RideTier, time: string): FareBreakdown {
  const t = TIERS[tier];
  const multiplier = surgeMultiplier(time);
  const distanceCharge = Math.round(t.perKm * km);
  const subtotal = t.base + distanceCharge;
  const total = Math.round((subtotal * multiplier) / 50) * 50; // round to nearest ₦50
  return { base: t.base, distanceCharge, surcharge: total - subtotal, multiplier, total };
}

import type { Place, RideTier } from '@/types/booking';
import type { CompletedTrip, DriverStats, RideRequest } from '@/types/driver';
import { toISODate, toTime } from './datetime';
import { computeFare, estimateMinutes, roadDistanceKm, TIERS } from './fare';


export const COMMISSION = 0.2;
export const REQUEST_TTL_MS = 25_000;

export const earningFor = (fare: number) => Math.round(fare * (1 - COMMISSION));

/** Small seeded random number generator so demo data and tests are reproducible. */
export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

export const LOCATIONS: Place[] = [
  { label: 'Yaba, Lagos', lat: 6.5095, lon: 3.3711 },
  { label: 'Ikeja, Lagos', lat: 6.6018, lon: 3.3515 },
  { label: 'Surulere, Lagos', lat: 6.5009, lon: 3.3569 },
  { label: 'Maryland, Lagos', lat: 6.5667, lon: 3.3667 },
  { label: 'Oshodi, Lagos', lat: 6.557, lon: 3.349 },
  { label: 'Ikoyi, Lagos', lat: 6.4549, lon: 3.4246 },
  { label: 'Victoria Island, Lagos', lat: 6.4281, lon: 3.4219 },
  { label: 'Lekki Phase 1, Lagos', lat: 6.4478, lon: 3.4723 },
  { label: 'Ajah, Lagos', lat: 6.4698, lon: 3.5852 },
  { label: 'Apapa, Lagos', lat: 6.4478, lon: 3.3594 },
  { label: 'Festac Town, Lagos', lat: 6.4667, lon: 3.2833 },
  { label: 'Ojota, Lagos', lat: 6.5833, lon: 3.3833 },
];

const RIDERS = ['Adaeze O.', 'Bola A.', 'Chuka N.', 'Dayo F.', 'Efe I.', 'Femi B.', 'Gbenga K.', 'Halima S.', 'Ife M.', 'Jide T.', 'Kemi L.', 'Lanre P.'];

const COMMENTS: Record<number, string[]> = {
  5: ['Smooth ride and very polite.', 'Arrived quickly and knew the route.', 'Clean car, great conversation.', 'Perfect trip, thank you!'],
  4: ['Good ride overall.', 'Took a slightly longer route but all fine.', 'Friendly and on time.'],
  3: ['Ride was okay, a little late.', 'Average trip.'],
  2: ['Driver was late to the pickup.', 'The route was confusing.'],
  1: ['Had to wait a long time.'],
};

export function generateRequest(rng: Rng, now: Date, tiers: RideTier[]): RideRequest {
  const pickup = pick(rng, LOCATIONS);
  let destination = pick(rng, LOCATIONS);
  while (destination === pickup) destination = pick(rng, LOCATIONS);

  const tier = pick<RideTier>(rng, tiers.length ? tiers : ['economy']);
  const passengers = 1 + Math.floor(rng() * TIERS[tier].seats);
  const distanceKm = roadDistanceKm(pickup, destination);
  const fare = computeFare(distanceKm, tier, toTime(now)).total;
  const pickupDistanceKm = Math.round((0.8 + rng() * 3.7) * 10) / 10;

  return {
    id: `req-${Math.floor(rng() * 2 ** 32).toString(36)}`,
    rider: pick(rng, RIDERS),
    riderRating: Math.round((4 + rng()) * 10) / 10,
    pickup,
    destination,
    tier,
    passengers,
    distanceKm,
    pickupDistanceKm,
    pickupEtaMin: estimateMinutes(pickupDistanceKm),
    fare,
    earning: earningFor(fare),
    expiresAt: now.getTime() + REQUEST_TTL_MS,
  };
}

/** The rider's rating of the driver, skewed towards good ratings. */
export function rateTrip(rng: Rng): { rating: number; comment?: string } {
  const r = rng();
  const rating = r < 0.62 ? 5 : r < 0.88 ? 4 : r < 0.96 ? 3 : r < 0.99 ? 2 : 1;
  return { rating, comment: rng() < 0.6 ? pick(rng, COMMENTS[rating]) : undefined };
}

export function completeTrip(req: RideRequest, rng: Rng, at: Date): CompletedTrip {
  const { rating, comment } = rateTrip(rng);
  const tip = rating >= 4 && rng() < 0.3 ? pick(rng, [200, 500, 1000]) : 0;
  return {
    id: req.id,
    rider: req.rider,
    pickup: req.pickup.label,
    destination: req.destination.label,
    tier: req.tier,
    distanceKm: req.distanceKm,
    fare: req.fare,
    commission: req.fare - req.earning,
    earning: req.earning,
    tip,
    rating,
    comment,
    completedAt: at.toISOString(),
  };
}

/** Sample trip history over the last two weeks, newest first. */
export function seedTrips(rng: Rng, now: Date, count = 24): CompletedTrip[] {
  const trips = Array.from({ length: count }, () => {
    const at = new Date(now);
    at.setDate(at.getDate() - Math.floor(rng() * 14));
    at.setHours(6 + Math.floor(rng() * 16), Math.floor(rng() * 60), 0, 0);
    if (at.getTime() > now.getTime()) at.setDate(at.getDate() - 1);
    const req = generateRequest(rng, at, ['economy', 'comfort', 'xl']);
    return completeTrip(req, rng, at);
  });
  return trips.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export interface Summary {
  trips: number;
  gross: number;
  commission: number;
  tips: number;
  net: number;
}

export function summarize(trips: CompletedTrip[]): Summary {
  return trips.reduce<Summary>(
    (s, t) => ({
      trips: s.trips + 1,
      gross: s.gross + t.fare,
      commission: s.commission + t.commission,
      tips: s.tips + t.tip,
      net: s.net + t.earning + t.tip,
    }),
    { trips: 0, gross: 0, commission: 0, tips: 0, net: 0 },
  );
}

const startOfDay = (d: Date) => {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  return s;
};

/** Trips from the last `days` days including today (days = 1 means today only). */
export function filterDays(trips: CompletedTrip[], days: number, now: Date): CompletedTrip[] {
  const start = startOfDay(now);
  start.setDate(start.getDate() - (days - 1));
  return trips.filter((t) => new Date(t.completedAt).getTime() >= start.getTime());
}

export interface DayTotal {
  date: string;
  label: string;
  net: number;
  trips: number;
}

/** One entry per day, oldest first, including days with no trips. */
export function dailyTotals(trips: CompletedTrip[], days: number, now: Date): DayTotal[] {
  const byDay = new Map<string, { net: number; trips: number }>();
  for (const t of trips) {
    const key = toISODate(new Date(t.completedAt));
    const cur = byDay.get(key) ?? { net: 0, trips: 0 };
    byDay.set(key, { net: cur.net + t.earning + t.tip, trips: cur.trips + 1 });
  }
  return Array.from({ length: days }, (_, i) => {
    const d = startOfDay(now);
    d.setDate(d.getDate() - (days - 1 - i));
    const date = toISODate(d);
    const v = byDay.get(date) ?? { net: 0, trips: 0 };
    return { date, label: days <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : String(d.getDate()), ...v };
  });
}

export function ratingStats(trips: CompletedTrip[]) {
  const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const t of trips) {
    distribution[t.rating]++;
    sum += t.rating;
  }
  return { count: trips.length, average: trips.length ? sum / trips.length : 0, distribution };
}

export function byTier(trips: CompletedTrip[]) {
  return (Object.keys(TIERS) as RideTier[]).map((tier) => ({ tier, ...summarize(trips.filter((t) => t.tier === tier)) }));
}

/** Percentage of offered requests that were accepted, or null before any offer. */
export function acceptanceRate(s: DriverStats): number | null {
  return s.offered ? Math.round((s.accepted / s.offered) * 100) : null;
}

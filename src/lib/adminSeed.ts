import type { RideTier } from '@/types/booking';
import type {
  AdminData, AdminDriver, AdminPayment, AdminRide, AdminUser, DocStatus, DriverStatus, PlatformSettings, Promotion, RideStatus,
} from '@/types/admin';
import { toISODate, toTime } from './datetime';
import { COMMISSION, LOCATIONS, rateTrip, type Rng } from './driver';
import { computeFare, roadDistanceKm, TIERS } from './fare';

const FIRST = ['Adaeze', 'Bola', 'Chuka', 'Dayo', 'Efe', 'Femi', 'Gbenga', 'Halima', 'Ife', 'Jide', 'Kemi', 'Lanre', 'Musa', 'Ngozi', 'Obi', 'Funmi', 'Tunde', 'Zainab', 'Emeka', 'Sade'];
const LAST = ['Okafor', 'Adeyemi', 'Bello', 'Eze', 'Balogun', 'Nwosu', 'Yusuf', 'Ogunleye', 'Ibrahim', 'Okeke', 'Afolabi', 'Danjuma', 'Oladipo', 'Obi', 'Lawal'];
const VEHICLES = ['Toyota Corolla', 'Honda Accord', 'Toyota Camry', 'Hyundai Elantra', 'Kia Rio', 'Honda Civic', 'Toyota Sienna'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];
const digits = (rng: Rng, n: number) => Array.from({ length: n }, () => Math.floor(rng() * 10)).join('');
const letters = (rng: Rng, n: number) => Array.from({ length: n }, () => LETTERS[Math.floor(rng() * LETTERS.length)]).join('');
const daysAgo = (rng: Rng, now: Date, max: number) => new Date(now.getTime() - rng() * max * 86400000).toISOString();

export function defaultSettings(): PlatformSettings {
  return {
    commissionPct: Math.round(COMMISSION * 100),
    cancellationFee: 500,
    surgeEnabled: true,
    surgeMultiplier: 1.3,
    supportEmail: 'support@ridein.example',
    maintenanceMode: false,
    fares: {
      economy: { base: TIERS.economy.base, perKm: TIERS.economy.perKm },
      comfort: { base: TIERS.comfort.base, perKm: TIERS.comfort.perKm },
      xl: { base: TIERS.xl.base, perKm: TIERS.xl.perKm },
    },
  };
}

function makeUsers(rng: Rng, now: Date): AdminUser[] {
  return Array.from({ length: 40 }, (_, i) => {
    const first = pick(rng, FIRST);
    const last = pick(rng, LAST);
    return {
      id: `U-${100 + i}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${i}@example.com`.toLowerCase(),
      phone: `+23480${digits(rng, 8)}`,
      city: 'Lagos',
      status: rng() < 0.08 ? 'suspended' : 'active',
      joinedAt: daysAgo(rng, now, 150),
    };
  });
}

function makeDrivers(rng: Rng, now: Date): AdminDriver[] {
  const statusAt = (i: number): DriverStatus => (i < 12 ? 'active' : i < 15 ? 'pending' : i < 17 ? 'suspended' : 'rejected');
  return Array.from({ length: 18 }, (_, i) => {
    const status = statusAt(i);
    const first = pick(rng, FIRST);
    const last = pick(rng, LAST);
    const tiers: RideTier[] = ['economy'];
    if (rng() < 0.6) tiers.push('comfort');
    if (rng() < 0.3) tiers.push('xl');

    const insurance: DocStatus = status === 'pending' ? 'pending' : status === 'suspended' || (status === 'active' && rng() < 0.2) ? 'expired' : 'verified';
    const licence: DocStatus = status === 'pending' ? (rng() < 0.5 ? 'verified' : 'pending') : status === 'rejected' ? 'expired' : 'verified';
    const registration: DocStatus = status === 'pending' ? 'pending' : 'verified';

    return {
      id: `D-${200 + i}`,
      name: `${first} ${last}`,
      email: `${first}.${last}.driver${i}@example.com`.toLowerCase(),
      phone: `+23481${digits(rng, 8)}`,
      vehicle: pick(rng, VEHICLES),
      plate: `${letters(rng, 3)}-${100 + Math.floor(rng() * 900)}${letters(rng, 2)}`,
      tiers,
      status,
      joinedAt: daysAgo(rng, now, 240),
      documents: { licence, registration, insurance },
    };
  });
}

function makeRide(rng: Rng, id: string, at: Date, status: RideStatus, users: AdminUser[], drivers: AdminDriver[]): AdminRide {
  const pickup = pick(rng, LOCATIONS);
  let destination = pick(rng, LOCATIONS);
  while (destination === pickup) destination = pick(rng, LOCATIONS);

  const tier = pick<RideTier>(rng, ['economy', 'economy', 'comfort', 'xl']);
  const distanceKm = roadDistanceKm(pickup, destination);
  const fare = computeFare(distanceKm, tier, toTime(at)).total;
  const hasDriver = status === 'scheduled' ? false : status === 'cancelled' ? rng() > 0.4 : true;

  return {
    id,
    userId: pick(rng, users).id,
    driverId: hasDriver ? pick(rng, drivers).id : null,
    pickup: pickup.label,
    destination: destination.label,
    tier,
    distanceKm,
    fare,
    commission: Math.round(fare * COMMISSION),
    status,
    method: rng() < 0.55 ? 'card' : 'cash',
    rating: status === 'completed' ? rateTrip(rng).rating : undefined,
    at: at.toISOString(),
  };
}

function makeRides(rng: Rng, now: Date, users: AdminUser[], drivers: AdminDriver[]): AdminRide[] {
  const active = drivers.filter((d) => d.status === 'active');
  const peakHour = () => (rng() < 0.45 ? pick(rng, [7, 8, 9, 16, 17, 18, 19]) : 6 + Math.floor(rng() * 17));
  const rides: AdminRide[] = [];

  for (let i = 0; i < 180; i++) {
    const at = new Date(now);
    at.setDate(at.getDate() - Math.floor(rng() * 60));
    at.setHours(peakHour(), Math.floor(rng() * 60), 0, 0);
    if (at.getTime() > now.getTime()) at.setDate(at.getDate() - 1);
    rides.push(makeRide(rng, '', at, rng() < 0.85 ? 'completed' : 'cancelled', users, active));
  }
  for (let i = 0; i < 3; i++) {
    rides.push(makeRide(rng, '', new Date(now.getTime() - (3 + rng() * 22) * 60000), 'in_progress', users, active));
  }
  for (let i = 0; i < 6; i++) {
    rides.push(makeRide(rng, '', new Date(now.getTime() + (1 + rng() * 47) * 3600000), 'scheduled', users, active));
  }

  return rides.sort((a, b) => b.at.localeCompare(a.at)).map((r, i) => ({ ...r, id: `R-${1000 + (rides.length - i)}` }));
}

function makePayments(rng: Rng, rides: AdminRide[]): AdminPayment[] {
  return rides.flatMap((r, i): AdminPayment[] => {
    const base = { id: `P-${5000 + (rides.length - i)}`, rideId: r.id, userId: r.userId, amount: r.fare, method: r.method, at: r.at };
    if (r.status === 'completed') {
      if (r.method === 'cash') return [{ ...base, status: 'paid' }];
      const x = rng();
      return [{ ...base, status: x < 0.94 ? 'paid' : x < 0.98 ? 'failed' : 'refunded' }];
    }
    if (r.status === 'cancelled') return r.method === 'card' && rng() < 0.3 ? [{ ...base, status: 'refunded' }] : [];
    return r.method === 'card' ? [{ ...base, status: 'pending' }] : [];
  });
}

function makePromotions(now: Date): Promotion[] {
  const day = (offset: number) => toISODate(new Date(now.getTime() + offset * 86400000));
  return [
    { id: 'PR-1', code: 'WELCOME10', description: '10% off your first ride', type: 'percent', value: 10, minFare: 1000, maxUses: 500, used: 187, startsAt: day(-60), endsAt: day(60), paused: false },
    { id: 'PR-2', code: 'LAGOS500', description: '₦500 off rides over ₦3,000', type: 'fixed', value: 500, minFare: 3000, maxUses: 300, used: 120, startsAt: day(-20), endsAt: day(40), paused: false },
    { id: 'PR-3', code: 'WEEKEND15', description: '15% off weekend rides', type: 'percent', value: 15, minFare: 1500, maxUses: 400, used: 0, startsAt: day(6), endsAt: day(36), paused: false },
    { id: 'PR-4', code: 'RAINY20', description: '20% off rides on rainy days', type: 'percent', value: 20, minFare: 2000, maxUses: 250, used: 64, startsAt: day(-30), endsAt: day(30), paused: true },
    { id: 'PR-5', code: 'LAUNCH5', description: 'Launch week discount', type: 'percent', value: 5, minFare: 0, maxUses: 1000, used: 612, startsAt: day(-120), endsAt: day(-30), paused: false },
  ];
}

/** A complete, reproducible demo platform. Dates are relative to `now`. */
export function generatePlatform(rng: Rng, now: Date): AdminData {
  const users = makeUsers(rng, now);
  const drivers = makeDrivers(rng, now);
  const rides = makeRides(rng, now, users, drivers);
  return {
    users,
    drivers,
    rides,
    payments: makePayments(rng, rides),
    promotions: makePromotions(now),
    settings: defaultSettings(),
    audit: [],
  };
}

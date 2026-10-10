import type { AdminDriver, AdminPayment, AdminRide } from '@/types/admin';
import type { RideTier } from '@/types/booking';
import { toISODate } from './datetime';
import { TIERS } from './fare';

export interface Range {
  from: Date;
  to: Date;
}

const startOfDay = (d: Date) => {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  return s;
};

/** The last `days` days including today. */
export function rangeDays(days: number, now: Date): Range {
  const from = startOfDay(now);
  from.setDate(from.getDate() - (days - 1));
  return { from, to: now };
}

/** The period of the same length immediately before `r`. */
export function previousRange(r: Range): Range {
  const ms = r.to.getTime() - r.from.getTime();
  return { from: new Date(r.from.getTime() - ms - 1), to: new Date(r.from.getTime() - 1) };
}

export const inRange = (iso: string, r: Range) => {
  const t = new Date(iso).getTime();
  return t >= r.from.getTime() && t <= r.to.getTime();
};

export interface Kpis {
  gmv: number;
  revenue: number;
  completed: number;
  cancelled: number;
  cancellationRate: number;
  avgFare: number;
}

/** Headline numbers for the rides that happened in `range`. */
export function kpis(rides: AdminRide[], range: Range): Kpis {
  let gmv = 0, revenue = 0, completed = 0, cancelled = 0;
  for (const r of rides) {
    if (!inRange(r.at, range)) continue;
    if (r.status === 'completed') { completed++; gmv += r.fare; revenue += r.commission; }
    else if (r.status === 'cancelled') cancelled++;
  }
  const finished = completed + cancelled;
  return {
    gmv,
    revenue,
    completed,
    cancelled,
    cancellationRate: finished ? Math.round((cancelled / finished) * 100) : 0,
    avgFare: completed ? Math.round(gmv / completed) : 0,
  };
}

/** Percentage change from `previous` to `current`, or null when there is no baseline. */
export function delta(current: number, previous: number): number | null {
  return previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
}

export interface DayRevenue {
  date: string;
  label: string;
  gmv: number;
  revenue: number;
}

export function revenueByDay(rides: AdminRide[], days: number, now: Date): DayRevenue[] {
  const byDay = new Map<string, { gmv: number; revenue: number }>();
  for (const r of rides) {
    if (r.status !== 'completed') continue;
    const key = toISODate(new Date(r.at));
    const cur = byDay.get(key) ?? { gmv: 0, revenue: 0 };
    byDay.set(key, { gmv: cur.gmv + r.fare, revenue: cur.revenue + r.commission });
  }
  return Array.from({ length: days }, (_, i) => {
    const d = startOfDay(now);
    d.setDate(d.getDate() - (days - 1 - i));
    const date = toISODate(d);
    const v = byDay.get(date) ?? { gmv: 0, revenue: 0 };
    return { date, label: days <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : String(d.getDate()), ...v };
  });
}

/** Completed rides per hour of the day (24 entries). */
export function ridesByHour(rides: AdminRide[]): number[] {
  const hours = Array<number>(24).fill(0);
  for (const r of rides) if (r.status === 'completed') hours[new Date(r.at).getHours()]++;
  return hours;
}

export function topRoutes(rides: AdminRide[], n = 5) {
  const map = new Map<string, number>();
  for (const r of rides) {
    if (r.status !== 'completed') continue;
    const route = `${r.pickup} to ${r.destination}`;
    map.set(route, (map.get(route) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([route, count]) => ({ route, count }));
}

export function revenueByTier(rides: AdminRide[]) {
  return (Object.keys(TIERS) as RideTier[]).map((tier) => {
    const done = rides.filter((r) => r.status === 'completed' && r.tier === tier);
    return { tier, rides: done.length, gmv: done.reduce((n, r) => n + r.fare, 0), revenue: done.reduce((n, r) => n + r.commission, 0) };
  });
}

/** Per-rider totals from completed rides. */
export function userStats(rides: AdminRide[]) {
  const map = new Map<string, { rides: number; spent: number }>();
  for (const r of rides) {
    if (r.status !== 'completed') continue;
    const cur = map.get(r.userId) ?? { rides: 0, spent: 0 };
    map.set(r.userId, { rides: cur.rides + 1, spent: cur.spent + r.fare });
  }
  return map;
}

export interface DriverStat {
  trips: number;
  /** What the driver kept: fares minus commission */
  earnings: number;
  rating: number | null;
}

/** Per-driver totals from completed rides. */
export function driverStats(rides: AdminRide[]) {
  const acc = new Map<string, { trips: number; earnings: number; ratingSum: number; ratings: number }>();
  for (const r of rides) {
    if (r.status !== 'completed' || !r.driverId) continue;
    const cur = acc.get(r.driverId) ?? { trips: 0, earnings: 0, ratingSum: 0, ratings: 0 };
    acc.set(r.driverId, {
      trips: cur.trips + 1,
      earnings: cur.earnings + (r.fare - r.commission),
      ratingSum: cur.ratingSum + (r.rating ?? 0),
      ratings: cur.ratings + (r.rating ? 1 : 0),
    });
  }
  const out = new Map<string, DriverStat>();
  for (const [id, v] of acc) out.set(id, { trips: v.trips, earnings: v.earnings, rating: v.ratings ? v.ratingSum / v.ratings : null });
  return out;
}

export const docsNeedingAttention = (d: AdminDriver) => Object.values(d.documents).filter((s) => s !== 'verified').length;

export function paymentTotals(payments: AdminPayment[]) {
  const t = { paid: 0, pending: 0, refunded: 0, failed: 0 };
  const n = { paid: 0, pending: 0, refunded: 0, failed: 0 };
  for (const p of payments) {
    t[p.status] += p.amount;
    n[p.status]++;
  }
  return { amounts: t, counts: n };
}

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

/**
 * Builds CSV text. Quotes fields that need it, and neutralises cells that a
 * spreadsheet would treat as a formula (= + - @), which blocks CSV injection.
 */
export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const cell = (raw: string | number) => {
    let s = String(raw);
    if (typeof raw === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map((c) => cell(c.header)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => cell(c.value(row))).join(','));
  return lines.join('\r\n');
}

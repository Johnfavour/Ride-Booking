import type { Booking } from '@/types/booking';
import { toDate } from './datetime';
import { displayStatus } from './status';

export interface DashboardStats {
  upcoming: number;
  completed: number;
  cancelled: number;
  spent: number;
  km: number;
  next?: Booking;
  monthly: { label: string; count: number }[];
  topRoutes: { route: string; count: number }[];
  recent: Booking[];
}

export function computeStats(bookings: Booking[], now = Date.now(), months = 6): DashboardStats {
  let upcoming = 0, completed = 0, cancelled = 0, spent = 0, km = 0;
  const upcomingList: Booking[] = [];

  for (const b of bookings) {
    const s = displayStatus(b, now);
    if (s === 'upcoming') { upcoming++; upcomingList.push(b); }
    else if (s === 'completed') { completed++; spent += b.fare; km += b.distanceKm; }
    else cancelled++;
  }
  upcomingList.sort((a, b) => toDate(a.date, a.time).getTime() - toDate(b.date, b.time).getTime());

  const base = new Date(now);
  const buckets = Array.from({ length: months }, (_, i) => {
    const d = new Date(base.getFullYear(), base.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString('en-GB', { month: 'short' }), count: 0 };
  });

  const routes = new Map<string, number>();
  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const d = toDate(b.date, b.time);
    const bucket = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (bucket) bucket.count++;
    const route = `${b.pickup.label} to ${b.destination.label}`;
    routes.set(route, (routes.get(route) ?? 0) + 1);
  }

  return {
    upcoming, completed, cancelled, spent, km,
    next: upcomingList[0],
    monthly: buckets.map(({ label, count }) => ({ label, count })),
    topRoutes: [...routes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([route, count]) => ({ route, count })),
    recent: [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
  };
}

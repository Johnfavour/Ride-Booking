import { describe, expect, it } from 'vitest';
import { computeStats } from './stats';
import { toISODate, toTime } from './datetime';
import type { Booking } from '../types/booking';

const NOW = new Date('2026-10-04T12:00:00').getTime();
const place = (label: string) => ({ label, lat: 6.5, lon: 3.4 });

function ride(id: string, offsetDays: number, over: Partial<Booking> = {}): Booking {
  const d = new Date(NOW + offsetDays * 86400000);
  return {
    id, pickup: place('Yaba'), destination: place('Lekki'), date: toISODate(d), time: toTime(d),
    tier: 'economy', passengers: 1, notes: '', distanceKm: 10, fare: 2000, status: 'scheduled',
    createdAt: d.toISOString(), ...over,
  };
}

describe('computeStats', () => {
  const data = [ride('a', -3), ride('b', 2), ride('c', 5), ride('d', -1, { status: 'cancelled' })];
  const s = computeStats(data, NOW);

  it('counts by derived status', () => {
    expect(s.completed).toBe(1);
    expect(s.upcoming).toBe(2);
    expect(s.cancelled).toBe(1);
  });
  it('totals spend and distance for completed rides only', () => {
    expect(s.spent).toBe(2000);
    expect(s.km).toBe(10);
  });
  it('picks the soonest upcoming ride', () => {
    expect(s.next?.id).toBe('b');
  });
  it('builds six monthly buckets and ignores cancelled rides', () => {
    expect(s.monthly).toHaveLength(6);
    expect(s.monthly.reduce((n, m) => n + m.count, 0)).toBe(3);
  });
  it('ranks routes by frequency', () => {
    expect(s.topRoutes[0]).toEqual({ route: 'Yaba to Lekki', count: 3 });
  });
});

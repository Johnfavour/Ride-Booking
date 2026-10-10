import { describe, expect, it } from 'vitest';
import { generatePlatform } from './adminSeed';
import { COMMISSION, makeRng } from './driver';

const NOW = new Date('2026-10-14T15:00:00');
const data = generatePlatform(makeRng(2026), NOW);

describe('generatePlatform', () => {
  it('is reproducible for the same seed', () => {
    expect(generatePlatform(makeRng(2026), NOW)).toEqual(data);
  });

  it('creates the expected amount of data', () => {
    expect(data.users).toHaveLength(40);
    expect(data.drivers).toHaveLength(18);
    expect(data.rides).toHaveLength(189);
    expect(data.promotions.length).toBeGreaterThanOrEqual(4);
  });

  it('only references riders and drivers that exist', () => {
    const users = new Set(data.users.map((u) => u.id));
    const drivers = new Set(data.drivers.map((d) => d.id));
    for (const r of data.rides) {
      expect(users.has(r.userId)).toBe(true);
      if (r.driverId) expect(drivers.has(r.driverId)).toBe(true);
    }
  });

  it('gives every completed or live ride a driver, and scheduled rides none', () => {
    for (const r of data.rides) {
      if (r.status === 'completed' || r.status === 'in_progress') expect(r.driverId).not.toBeNull();
      if (r.status === 'scheduled') expect(r.driverId).toBeNull();
    }
  });

  it('keeps commission at the platform rate', () => {
    for (const r of data.rides) expect(r.commission).toBe(Math.round(r.fare * COMMISSION));
  });

  it('has unique ids and payments that point at real rides', () => {
    const ids = new Set(data.rides.map((r) => r.id));
    expect(ids.size).toBe(data.rides.length);
    expect(new Set(data.payments.map((p) => p.id)).size).toBe(data.payments.length);
    for (const p of data.payments) expect(ids.has(p.rideId)).toBe(true);
  });

  it('puts past rides in the past, and scheduled rides in the future', () => {
    for (const r of data.rides) {
      const t = new Date(r.at).getTime();
      if (r.status === 'completed' || r.status === 'cancelled') expect(t).toBeLessThanOrEqual(NOW.getTime());
      if (r.status === 'scheduled') expect(t).toBeGreaterThan(NOW.getTime());
    }
  });
});

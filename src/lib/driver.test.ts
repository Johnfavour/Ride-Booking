import { describe, expect, it } from 'vitest';
import {
  REQUEST_TTL_MS, acceptanceRate, dailyTotals, earningFor, filterDays, generateRequest, makeRng, ratingStats, seedTrips, summarize,
} from './driver';
import { TIERS } from './fare';

const NOW = new Date('2026-10-14T15:00:00');

describe('makeRng', () => {
  it('is reproducible for the same seed', () => {
    const a = makeRng(7);
    const b = makeRng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('generateRequest', () => {
  const req = generateRequest(makeRng(1), NOW, ['economy', 'comfort']);
  it('never has the same pickup and destination', () => {
    expect(req.pickup.label).not.toBe(req.destination.label);
  });
  it('keeps passengers within the ride type seats', () => {
    expect(req.passengers).toBeGreaterThanOrEqual(1);
    expect(req.passengers).toBeLessThanOrEqual(TIERS[req.tier].seats);
  });
  it('pays the driver the fare minus commission', () => {
    expect(req.earning).toBe(earningFor(req.fare));
    expect(req.earning).toBeLessThan(req.fare);
  });
  it('expires after the request window', () => {
    expect(req.expiresAt).toBe(NOW.getTime() + REQUEST_TTL_MS);
  });
});

describe('seedTrips', () => {
  const trips = seedTrips(makeRng(42), NOW, 30);
  it('creates the requested number of trips, newest first', () => {
    expect(trips).toHaveLength(30);
    expect(trips[0].completedAt >= trips[29].completedAt).toBe(true);
  });
  it('keeps every trip in the past and within two weeks', () => {
    for (const t of trips) {
      const at = new Date(t.completedAt).getTime();
      expect(at).toBeLessThanOrEqual(NOW.getTime());
      expect(at).toBeGreaterThan(NOW.getTime() - 16 * 86400000);
    }
  });
});

describe('summaries', () => {
  const trips = seedTrips(makeRng(3), NOW, 20);
  it('adds up fares, commission, tips and net', () => {
    const s = summarize(trips);
    expect(s.trips).toBe(20);
    expect(s.gross - s.commission + s.tips).toBe(s.net);
  });
  it('daily totals cover every day and match the overall net', () => {
    const days = dailyTotals(trips, 14, NOW);
    expect(days).toHaveLength(14);
    expect(days.reduce((n, d) => n + d.net, 0)).toBe(summarize(filterDays(trips, 14, NOW)).net);
  });
  it('filters to today only', () => {
    const today = filterDays(trips, 1, NOW);
    for (const t of today) expect(new Date(t.completedAt).toDateString()).toBe(NOW.toDateString());
  });
});

describe('ratingStats', () => {
  it('averages and counts by star', () => {
    const base = seedTrips(makeRng(9), NOW, 3).map((t, i) => ({ ...t, rating: [5, 4, 3][i] }));
    const r = ratingStats(base);
    expect(r.count).toBe(3);
    expect(r.average).toBe(4);
    expect(r.distribution).toEqual({ 5: 1, 4: 1, 3: 1, 2: 0, 1: 0 });
  });
  it('handles no trips', () => {
    expect(ratingStats([]).average).toBe(0);
  });
});

describe('acceptanceRate', () => {
  it('is null before any request', () => {
    expect(acceptanceRate({ offered: 0, accepted: 0, cancelled: 0 })).toBeNull();
  });
  it('rounds to a whole percentage', () => {
    expect(acceptanceRate({ offered: 3, accepted: 2, cancelled: 0 })).toBe(67);
  });
});

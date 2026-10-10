import { describe, expect, it } from 'vitest';
import { generatePlatform } from './adminSeed';
import { makeRng } from './driver';
import { delta, driverStats, kpis, paymentTotals, previousRange, rangeDays, revenueByDay, ridesByHour, toCsv, topRoutes, userStats } from './reports';
import { discountFor, promoState } from './promotions';
import type { Promotion } from '@/types/admin';

const NOW = new Date('2026-10-14T15:00:00');
const data = generatePlatform(makeRng(7), NOW);

describe('ranges', () => {
  it('previousRange ends just before the range starts', () => {
    const r = rangeDays(7, NOW);
    const p = previousRange(r);
    expect(p.to.getTime()).toBe(r.from.getTime() - 1);
  });
});

describe('kpis', () => {
  it('counts completed and cancelled rides inside the range only', () => {
    const k = kpis(data.rides, rangeDays(30, NOW));
    const expected = data.rides.filter((r) => r.status === 'completed' && new Date(r.at) >= rangeDays(30, NOW).from && new Date(r.at) <= NOW);
    expect(k.completed).toBe(expected.length);
    expect(k.gmv).toBe(expected.reduce((n, r) => n + r.fare, 0));
    expect(k.revenue).toBe(expected.reduce((n, r) => n + r.commission, 0));
  });
  it('computes cancellation rate and average fare', () => {
    const k = kpis(data.rides, rangeDays(60, NOW));
    expect(k.cancellationRate).toBe(Math.round((k.cancelled / (k.completed + k.cancelled)) * 100));
    expect(k.avgFare).toBe(Math.round(k.gmv / k.completed));
  });
});

describe('delta', () => {
  it('returns the percentage change', () => expect(delta(150, 100)).toBe(50));
  it('handles decreases', () => expect(delta(75, 100)).toBe(-25));
  it('is null with no baseline', () => expect(delta(10, 0)).toBeNull());
});

describe('aggregations', () => {
  it('revenueByDay covers every day and sums to the same GMV', () => {
    const days = revenueByDay(data.rides, 60, NOW);
    expect(days).toHaveLength(60);
    expect(days.reduce((n, d) => n + d.gmv, 0)).toBe(kpis(data.rides, rangeDays(60, NOW)).gmv);
  });
  it('ridesByHour has 24 buckets that sum to completed rides', () => {
    const hours = ridesByHour(data.rides);
    expect(hours).toHaveLength(24);
    expect(hours.reduce((a, b) => a + b, 0)).toBe(data.rides.filter((r) => r.status === 'completed').length);
  });
  it('topRoutes are sorted by count', () => {
    const t = topRoutes(data.rides, 5);
    for (let i = 1; i < t.length; i++) expect(t[i - 1].count).toBeGreaterThanOrEqual(t[i].count);
  });
  it('user and driver stats only count completed rides', () => {
    const completed = data.rides.filter((r) => r.status === 'completed');
    expect([...userStats(data.rides).values()].reduce((n, v) => n + v.rides, 0)).toBe(completed.length);
    expect([...driverStats(data.rides).values()].reduce((n, v) => n + v.trips, 0)).toBe(completed.length);
  });
  it('payment totals add up', () => {
    const { amounts, counts } = paymentTotals(data.payments);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(data.payments.length);
    expect(Object.values(amounts).reduce((a, b) => a + b, 0)).toBe(data.payments.reduce((n, p) => n + p.amount, 0));
  });
});

describe('toCsv', () => {
  const cols = [{ header: 'Name', value: (r: { n: string }) => r.n }];
  it('writes a header and one line per row', () => {
    expect(toCsv([{ n: 'a' }, { n: 'b' }], cols)).toBe('Name\r\na\r\nb');
  });
  it('quotes commas, quotes and newlines', () => {
    expect(toCsv([{ n: 'a,b' }, { n: 'say "hi"' }, { n: 'x\ny' }], cols)).toBe('Name\r\n"a,b"\r\n"say ""hi"""\r\n"x\ny"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([{ n: '=SUM(A1)' }, { n: '+1' }, { n: '@cmd' }], cols)).toBe("Name\r\n'=SUM(A1)\r\n'+1\r\n'@cmd");
  });
  it('leaves negative numbers alone', () => {
    expect(toCsv([{ n: -5 as unknown as string }], cols)).toBe('Name\r\n-5');
  });
});

describe('promotions', () => {
  const base: Promotion = { id: 'x', code: 'TEST10', description: 'Test', type: 'percent', value: 10, minFare: 1000, maxUses: 10, used: 0, startsAt: '2026-10-01', endsAt: '2026-10-31', paused: false };

  it('is active inside its window', () => expect(promoState(base, NOW)).toBe('active'));
  it('is scheduled before it starts', () => expect(promoState({ ...base, startsAt: '2026-11-01', endsAt: '2026-11-30' }, NOW)).toBe('scheduled'));
  it('is expired after it ends', () => expect(promoState({ ...base, endsAt: '2026-10-10' }, NOW)).toBe('expired'));
  it('is exhausted when all uses are taken', () => expect(promoState({ ...base, used: 10 }, NOW)).toBe('exhausted'));
  it('is paused when switched off', () => expect(promoState({ ...base, paused: true }, NOW)).toBe('paused'));
  it('expired wins over paused', () => expect(promoState({ ...base, paused: true, endsAt: '2026-10-10' }, NOW)).toBe('expired'));

  it('applies percentage and fixed discounts', () => {
    expect(discountFor(base, 5000)).toBe(500);
    expect(discountFor({ ...base, type: 'fixed', value: 700 }, 5000)).toBe(700);
  });
  it('never discounts more than the fare, or below the minimum', () => {
    expect(discountFor({ ...base, type: 'fixed', value: 9000 }, 2000)).toBe(2000);
    expect(discountFor(base, 500)).toBe(0);
  });
});

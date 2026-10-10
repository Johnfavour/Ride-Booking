import { describe, expect, it } from 'vitest';
import { computeFare, distanceKm, estimateMinutes, surgeMultiplier } from './fare';

const lagos = { lat: 6.5244, lon: 3.3792 };
const ibadan = { lat: 7.3775, lon: 3.947 };

describe('distanceKm', () => {
  it('is ~0 for identical points', () => {
    expect(distanceKm(lagos, lagos)).toBeCloseTo(0, 5);
  });
  it('measures Lagos to Ibadan at roughly 110 km', () => {
    const d = distanceKm(lagos, ibadan);
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(125);
  });
});

describe('surgeMultiplier', () => {
  it('surges at morning and evening peaks', () => {
    expect(surgeMultiplier('08:30')).toBe(1.3);
    expect(surgeMultiplier('17:00')).toBe(1.3);
  });
  it('surges lightly late at night', () => {
    expect(surgeMultiplier('23:15')).toBe(1.2);
    expect(surgeMultiplier('02:00')).toBe(1.2);
  });
  it('is flat off-peak', () => {
    expect(surgeMultiplier('13:00')).toBe(1);
  });
});

describe('computeFare', () => {
  it('grows with distance', () => {
    expect(computeFare(20, 'economy', '13:00').total).toBeGreaterThan(
      computeFare(10, 'economy', '13:00').total,
    );
  });
  it('orders tiers economy < comfort < xl', () => {
    const e = computeFare(10, 'economy', '13:00').total;
    const c = computeFare(10, 'comfort', '13:00').total;
    const x = computeFare(10, 'xl', '13:00').total;
    expect(e).toBeLessThan(c);
    expect(c).toBeLessThan(x);
  });
  it('reports the surcharge separately and rounds to ₦50', () => {
    const f = computeFare(10, 'economy', '08:00');
    expect(f.surcharge).toBeGreaterThan(0);
    expect(f.total % 50).toBe(0);
    expect(f.base + f.distanceCharge + f.surcharge).toBe(f.total);
  });
});

describe('estimateMinutes', () => {
  it('never returns less than 5 minutes', () => {
    expect(estimateMinutes(0.2)).toBe(5);
  });
});

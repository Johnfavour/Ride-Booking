import { describe, expect, it } from 'vitest';
import { APPROACH, TRIP, carState, cubicPoint, driverFor } from './tracking';

describe('driverFor', () => {
  it('is deterministic for the same ride', () => {
    expect(driverFor('ride-1')).toEqual(driverFor('ride-1'));
  });
  it('produces a plausible rating and plate', () => {
    const d = driverFor('abc');
    expect(d.rating).toBeGreaterThanOrEqual(4.5);
    expect(d.rating).toBeLessThanOrEqual(4.9);
    expect(d.plate).toMatch(/^[A-Z]{3}-\d{3}[A-Z]{2}$/);
  });
});

describe('route geometry', () => {
  it('starts and ends where the control points say', () => {
    expect(cubicPoint(TRIP, 0)).toEqual(TRIP[0]);
    expect(cubicPoint(TRIP, 1)).toEqual(TRIP[3]);
  });
  it('joins the approach to the trip at the pickup', () => {
    expect(APPROACH[3]).toEqual(TRIP[0]);
  });
});

describe('carState', () => {
  it('is hidden while searching and visible once assigned', () => {
    expect(carState('searching', 0)).toBeNull();
    expect(carState('assigned', 0)).not.toBeNull();
  });
  it('finishes at the destination', () => {
    const end = carState('completed', 1)!;
    expect(end.x).toBeCloseTo(TRIP[3].x);
    expect(end.y).toBeCloseTo(TRIP[3].y);
  });
});

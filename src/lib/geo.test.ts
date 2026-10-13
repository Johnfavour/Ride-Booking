import { describe, expect, it } from 'vitest';
import { carPosition, hashString, offsetPoint, pathLengthKm, pointAlong, showsDriver, startPointFor, type LatLng } from './geo';
import { distanceKm } from './fare';

const A: LatLng = [6.5, 3.3];
const B: LatLng = [6.5, 3.4];
const C: LatLng = [6.6, 3.4];
const near = (a: LatLng, b: LatLng) => {
  expect(a[0]).toBeCloseTo(b[0], 6);
  expect(a[1]).toBeCloseTo(b[1], 6);
};

describe('pointAlong', () => {
  it('returns the ends at 0 and 1', () => {
    near(pointAlong([A, B], 0), A);
    near(pointAlong([A, B], 1), B);
  });
  it('finds the middle of a straight segment', () => near(pointAlong([A, B], 0.5), [6.5, 3.35]));
  it('walks by distance, not by vertex count', () => {
    // A to B and B to C are both about 11 km, so the midpoint of the whole path is the corner B.
    const mid = pointAlong([A, B, C], 0.5);
    expect(distanceKm({ lat: mid[0], lon: mid[1] }, { lat: B[0], lon: B[1] })).toBeLessThan(0.3);
  });
  it('clamps out-of-range progress', () => {
    near(pointAlong([A, B], -1), A);
    near(pointAlong([A, B], 2), B);
  });
  it('copes with degenerate paths', () => {
    expect(pointAlong([], 0.5)).toEqual([0, 0]);
    near(pointAlong([A], 0.5), A);
    near(pointAlong([A, A], 0.5), A);
  });
});

describe('pathLengthKm', () => {
  it('adds up the segments', () => {
    expect(pathLengthKm([A, B, C])).toBeCloseTo(pathLengthKm([A, B]) + pathLengthKm([B, C]), 6);
  });
});

describe('offsetPoint', () => {
  it('lands the requested distance away', () => {
    for (const bearing of [0, 45, 90, 180, 270, 333]) {
      const p = offsetPoint(A, 1.4, bearing);
      expect(distanceKm({ lat: A[0], lon: A[1] }, { lat: p[0], lon: p[1] })).toBeCloseTo(1.4, 2);
    }
  });
  it('heads north at bearing 0', () => expect(offsetPoint(A, 1, 0)[0]).toBeGreaterThan(A[0]));
});

describe('startPointFor', () => {
  it('is stable for a key and differs between keys', () => {
    expect(startPointFor('ride-1', A)).toEqual(startPointFor('ride-1', A));
    expect(startPointFor('ride-1', A)).not.toEqual(startPointFor('ride-2', A));
  });
  it('hashes consistently', () => expect(hashString('abc')).toBe(hashString('abc')));
});

describe('carPosition', () => {
  const start: LatLng = [6.49, 3.29];
  const route: LatLng[] = [A, B, C];
  it('is hidden before a driver is assigned', () => {
    expect(carPosition('idle', 0, start, A, route)).toBeNull();
    expect(carPosition('searching', 0, start, A, route)).toBeNull();
    expect(carPosition('cancelled', 0, start, A, route)).toBeNull();
  });
  it('waits at the start once assigned', () => expect(carPosition('assigned', 0, start, A, route)).toEqual(start));
  it('drives to the pickup, then along the route', () => {
    near(carPosition('arriving', 1, start, A, route)!, A);
    near(carPosition('in_trip', 0, start, A, route)!, A);
    near(carPosition('in_trip', 1, start, A, route)!, C);
  });
  it('ends at the destination', () => near(carPosition('completed', 1, start, A, route)!, C));
});

describe('showsDriver', () => {
  it('is true only once a driver exists', () => {
    expect(showsDriver('idle')).toBe(false);
    expect(showsDriver('searching')).toBe(false);
    expect(showsDriver('arriving')).toBe(true);
    expect(showsDriver('completed')).toBe(true);
  });
});

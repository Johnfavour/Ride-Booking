import type { Phase } from './tracking';
import { distanceKm } from './fare';

/** [latitude, longitude], the order Leaflet uses. */
export type LatLng = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const km = (a: LatLng, b: LatLng) => distanceKm({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] });

export function pathLengthKm(path: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += km(path[i - 1], path[i]);
  return total;
}

/** The point `t` (0 to 1) of the way along a path, measured by distance rather than by vertex. */
export function pointAlong(path: LatLng[], t: number): LatLng {
  if (path.length === 0) return [0, 0];
  if (path.length === 1) return path[0];
  const total = pathLengthKm(path);
  if (total === 0) return path[0];

  let remaining = Math.min(1, Math.max(0, t)) * total;
  for (let i = 1; i < path.length; i++) {
    const seg = km(path[i - 1], path[i]);
    if (remaining <= seg || i === path.length - 1) {
      const f = seg === 0 ? 0 : Math.min(1, remaining / seg);
      const [a, b] = [path[i - 1], path[i]];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    remaining -= seg;
  }
  return path[path.length - 1];
}

/** The point `distance` km away from `from`, heading `bearing` degrees clockwise from north. */
export function offsetPoint(from: LatLng, distance: number, bearing: number): LatLng {
  const R = 6371;
  const d = distance / R;
  const t = rad(bearing);
  const lat1 = rad(from[0]);
  const lon1 = rad(from[1]);
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(t));
  const lon2 = lon1 + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [deg(lat2), ((deg(lon2) + 540) % 360) - 180];
}

export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Where the driver starts, a short distance from the pickup. The same key always gives the same point. */
export function startPointFor(key: string, pickup: LatLng, distance = 1.4): LatLng {
  return offsetPoint(pickup, distance, hashString(key) % 360);
}

/**
 * Where the car is during the simulation, or null before a driver is assigned.
 * `route` is the pickup-to-destination path.
 */
export function carPosition(phase: Phase, progress: number, start: LatLng, pickup: LatLng, route: LatLng[]): LatLng | null {
  switch (phase) {
    case 'assigned': return start;
    case 'arriving': return pointAlong([start, pickup], progress);
    case 'in_trip': return pointAlong(route, progress);
    case 'completed': return route[route.length - 1] ?? pickup;
    default: return null;
  }
}

/** The driver's approach is only drawn once one has been assigned. */
export const showsDriver = (phase: Phase) =>
  phase === 'assigned' || phase === 'arriving' || phase === 'in_trip' || phase === 'completed';

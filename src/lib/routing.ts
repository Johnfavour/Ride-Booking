import type { LatLng } from './geo';

const cache = new Map<string, LatLng[]>();
const keyOf = (a: LatLng, b: LatLng) => `${a[0].toFixed(5)},${a[1].toFixed(5)}>${b[0].toFixed(5)},${b[1].toFixed(5)}`;

export const clearRouteCache = () => cache.clear();

/**
 * Road geometry from the public OSRM demo server (free, no key, best-effort).
 * Any problem (offline, rate limit, timeout, odd response) falls back to a straight
 * line, so the map always has something sensible to draw. Failures are not cached.
 */
export async function fetchRoute(from: LatLng, to: LatLng, signal?: AbortSignal, timeoutMs = 6000): Promise<LatLng[]> {
  const straight: LatLng[] = [from, to];
  const key = keyOf(from, to);
  const hit = cache.get(key);
  if (hit) return hit;

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort);
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return straight;

    const data = (await res.json()) as { code?: string; routes?: { geometry?: { coordinates?: [number, number][] } }[] };
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (data.code !== 'Ok' || !Array.isArray(coords) || coords.length < 2) return straight;

    const path = coords.map(([lon, lat]) => [lat, lon] as LatLng);
    cache.set(key, path);
    return path;
  } catch {
    return straight;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRouteCache, fetchRoute } from './routing';
import type { LatLng } from './geo';

const A: LatLng = [6.5095, 3.3711];
const B: LatLng = [6.4478, 3.4723];
const osrm = (coordinates: [number, number][], code = 'Ok') => ({ code, routes: [{ geometry: { coordinates } }] });
const respond = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
const hang = (_u: unknown, init?: RequestInit) =>
  new Promise((_res, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))));

beforeEach(() => clearRouteCache());
afterEach(() => vi.unstubAllGlobals());

describe('fetchRoute', () => {
  it('converts OSRM [lon, lat] into [lat, lon]', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respond(osrm([[3.3711, 6.5095], [3.4, 6.48], [3.4723, 6.4478]]))));
    expect(await fetchRoute(A, B)).toEqual([[6.5095, 3.3711], [6.48, 3.4], [6.4478, 3.4723]]);
  });

  it('asks OSRM with lon,lat order and full geojson geometry', async () => {
    // const fetchMock = vi.fn(() => respond(osrm([[3.3711, 6.5095], [3.4723, 6.4478]])));
    const fetchMock = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(() => 
      respond(osrm([[3.3711, 6.5095], [3.4723, 6.4478]])));
    vi.stubGlobal('fetch', fetchMock);
    await fetchRoute(A, B);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('/driving/3.3711,6.5095;3.4723,6.4478');
    expect(url).toContain('geometries=geojson');
  });

  it('caches successful routes', async () => {
    const fetchMock = vi.fn(() => respond(osrm([[3.3711, 6.5095], [3.4723, 6.4478]])));
    vi.stubGlobal('fetch', fetchMock);
    await fetchRoute(A, B);
    await fetchRoute(A, B);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a network error', () => Promise.reject(new Error('offline'))],
    ['a server error', () => respond({}, 500)],
    ['a non-Ok code', () => respond(osrm([[1, 2], [3, 4]], 'NoRoute'))],
    ['too few points', () => respond(osrm([[3.3711, 6.5095]]))],
    ['a malformed body', () => respond({ nonsense: true })],
  ])('falls back to a straight line on %s', async (_name, impl) => {
    vi.stubGlobal('fetch', vi.fn(impl));
    expect(await fetchRoute(A, B)).toEqual([A, B]);
  });

  it('does not cache a fallback, so a later try can succeed', async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce(() => Promise.reject(new Error('offline')))
      .mockImplementation(() => respond(osrm([[3.3711, 6.5095], [3.4, 6.48], [3.4723, 6.4478]])));
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchRoute(A, B)).toEqual([A, B]);
    expect((await fetchRoute(A, B)).length).toBe(3);
  });

  it('gives up after the timeout', async () => {
    vi.stubGlobal('fetch', vi.fn(hang));
    expect(await fetchRoute(A, B, undefined, 20)).toEqual([A, B]);
  });

  it('stops when the caller aborts', async () => {
    vi.stubGlobal('fetch', vi.fn(hang));
    const ctrl = new AbortController();
    const pending = fetchRoute(A, B, ctrl.signal, 5000);
    ctrl.abort();
    expect(await pending).toEqual([A, B]);
  });
});
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const SECRET = 'sk-test-1234567890';
const NAMES = ['WEATHER_API_KEY', 'VITE_API_KEY', 'VITE_MY_API_KEY'];

const owm = {
  list: [
    { dt: 1760000000, main: { temp: 27.4 }, weather: [{ main: 'Clouds', description: 'broken clouds' }] },
    { dt: 1760010800, main: { temp: 25.6 }, weather: [{ main: 'Rain', description: 'light rain' }] },
  ],
};

const call = (qs = 'lat=6.5244&lon=3.3792') => GET(new Request(`http://localhost/api/weather?${qs}`));
const mockFetch = (res: Response | Error) =>
  vi.stubGlobal('fetch', vi.fn(() => (res instanceof Error ? Promise.reject(res) : Promise.resolve(res))));
const ok = () => new Response(JSON.stringify(owm), { status: 200 });

let saved: Record<string, string | undefined>;
beforeEach(() => {
  saved = Object.fromEntries(NAMES.map((n) => [n, process.env[n]]));
  NAMES.forEach((n) => delete process.env[n]);
});
afterEach(() => {
  NAMES.forEach((n) => (saved[n] === undefined ? delete process.env[n] : (process.env[n] = saved[n])));
  vi.unstubAllGlobals();
});

describe('input validation', () => {
  it.each(['lat=abc&lon=3', 'lat=91&lon=3', 'lat=6&lon=181', 'lat=6', 'lon=3', 'lat=&lon=3', 'lat=6&lon=', ''])('rejects %s with 400', async (qs) => {
    process.env.WEATHER_API_KEY = SECRET;
    expect((await call(qs)).status).toBe(400);
  });
});

describe('finding the API key', () => {
  it('answers 503 with a clear message when no key is set', async () => {
    const res = await call();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/not configured/i);
  });

  it('uses WEATHER_API_KEY', async () => {
    process.env.WEATHER_API_KEY = SECRET;
    mockFetch(ok());
    await call();
    expect(String((fetch as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain(`appid=${SECRET}`);
  });

  it('falls back to the old VITE_API_KEY', async () => {
    process.env.VITE_API_KEY = SECRET;
    mockFetch(ok());
    expect((await call()).status).toBe(200);
    expect(String((fetch as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain(`appid=${SECRET}`);
  });

  it('falls back to VITE_MY_API_KEY (the name in the old README)', async () => {
    process.env.VITE_MY_API_KEY = SECRET;
    mockFetch(ok());
    expect((await call()).status).toBe(200);
  });

  it('prefers WEATHER_API_KEY over the Vite names', async () => {
    process.env.WEATHER_API_KEY = SECRET;
    process.env.VITE_API_KEY = 'old-key';
    mockFetch(ok());
    await call();
    const url = String((fetch as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain(`appid=${SECRET}`);
    expect(url).not.toContain('old-key');
  });

  it('skips an empty value and trims stray whitespace', async () => {
    process.env.WEATHER_API_KEY = '   ';
    process.env.VITE_API_KEY = `  ${SECRET}\n`;
    mockFetch(ok());
    await call();
    const url = String((fetch as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url.endsWith(`appid=${SECRET}`)).toBe(true); // trimmed: no spaces or newline encoded in
  });
});

describe('a successful forecast', () => {
  beforeEach(() => { process.env.WEATHER_API_KEY = SECRET; });

  it('returns trimmed, rounded slots', async () => {
    mockFetch(ok());
    const body = await (await call()).json();
    expect(body.slots).toEqual([
      { dt: 1760000000, tempC: 27, main: 'Clouds', description: 'broken clouds' },
      { dt: 1760010800, tempC: 26, main: 'Rain', description: 'light rain' },
    ]);
  });

  it('never leaks the API key to the browser', async () => {
    mockFetch(ok());
    const res = await call();
    expect(JSON.stringify(await res.json())).not.toContain(SECRET);
    expect(JSON.stringify([...res.headers.entries()])).not.toContain(SECRET);
  });

  it('is cacheable so repeat lookups do not burn the API quota', async () => {
    mockFetch(ok());
    expect((await call()).headers.get('cache-control')).toContain('s-maxage=600');
  });

  it('asks OpenWeatherMap for metric units at the requested coordinates', async () => {
    mockFetch(ok());
    await call('lat=6.5&lon=3.4');
    const url = String((fetch as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toContain('lat=6.5&lon=3.4');
    expect(url).toContain('units=metric');
  });
});

describe('when OpenWeatherMap misbehaves', () => {
  beforeEach(() => { process.env.WEATHER_API_KEY = SECRET; });

  it('reports a rejected key clearly', async () => {
    mockFetch(new Response('{}', { status: 401 }));
    const res = await call();
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/rejected/i);
  });

  it('reports other failures as unavailable', async () => {
    mockFetch(new Response('{}', { status: 500 }));
    expect((await (await call()).json()).error).toMatch(/unavailable/i);
  });

  it('survives a network failure with JSON, not a crash', async () => {
    mockFetch(new Error('ECONNRESET'));
    const res = await call();
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/unavailable/i);
  });

  it('survives an unreadable response body', async () => {
    mockFetch(new Response('<html>not json</html>', { status: 200 }));
    expect((await call()).status).toBe(502);
  });

  it('treats a response with no list as an empty forecast', async () => {
    mockFetch(new Response('{}', { status: 200 }));
    expect((await (await call()).json()).slots).toEqual([]);
  });
});
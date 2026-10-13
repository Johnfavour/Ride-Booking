import { NextResponse } from 'next/server';

interface OwmEntry {
  dt: number;
  main: { temp: number };
  weather: { main: string; description: string }[];
}

/**
 * The OpenWeatherMap key, read on the server only. WEATHER_API_KEY is the preferred name.
 * The old Vite names are accepted too, so an existing .env file or Vercel variable keeps working.
 * (A VITE_ or plain variable is never exposed to the browser by Next.js, unlike in Vite.)
 */
const KEY_NAMES = ['WEATHER_API_KEY', 'VITE_API_KEY', 'VITE_MY_API_KEY'] as const;

function weatherKey(): string | undefined {
  for (const name of KEY_NAMES) {
    const value = process.env[name]?.trim(); // a stray space or newline from copy-paste is a common cause of 401s
    if (value) return value;
  }
  return undefined;
}

const unavailable = () => NextResponse.json({ error: 'Weather is unavailable right now.' }, { status: 502 });

/** GET /api/weather?lat=..&lon=.. : proxies OpenWeatherMap so the API key never reaches the browser. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawLat = searchParams.get('lat');
  const rawLon = searchParams.get('lon');
  // Number(null) and Number('') are both 0, so a missing coordinate must be rejected explicitly.
  const lat = rawLat?.trim() ? Number(rawLat) : NaN;
  const lon = rawLon?.trim() ? Number(rawLon) : NaN;

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'Invalid coordinates.' }, { status: 400 });
  }

  const key = weatherKey();
  if (!key) {
    return NextResponse.json({ error: 'Weather is not configured on the server.' }, { status: 503 });
  }

  let res: Response;
  try {
    res = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(key)}`,
      { next: { revalidate: 600 } },
    );
  } catch {
    return unavailable(); // network failure: answer with JSON instead of crashing the route
  }

  if (!res.ok) {
    return res.status === 401
      ? NextResponse.json({ error: 'Weather API key was rejected.' }, { status: 502 })
      : unavailable();
  }

  let list: OwmEntry[];
  try {
    list = ((await res.json()) as { list?: OwmEntry[] }).list ?? [];
  } catch {
    return unavailable();
  }

  const slots = list.map((e) => ({
    dt: e.dt,
    tempC: Math.round(e.main.temp),
    main: e.weather[0]?.main ?? '',
    description: e.weather[0]?.description ?? '',
  }));

  return NextResponse.json({ slots }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' } });
}
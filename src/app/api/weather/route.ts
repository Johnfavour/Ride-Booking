import { NextResponse } from 'next/server';

interface OwmEntry {
  dt: number;
  main: { temp: number };
  weather: { main: string; description: string }[];
}

/** GET /api/weather?lat=..&lon=.. : proxies OpenWeatherMap so the API key never reaches the browser. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat'));
  const lon = Number(searchParams.get('lon'));

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'Invalid coordinates.' }, { status: 400 });
  }

  const key = process.env.WEATHER_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Weather is not configured on the server.' }, { status: 503 });
  }

  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${key}`,
    { next: { revalidate: 600 } },
  );
  if (!res.ok) {
    const error = res.status === 401 ? 'Weather API key was rejected.' : 'Weather is unavailable right now.';
    return NextResponse.json({ error }, { status: 502 });
  }

  const data = (await res.json()) as { list: OwmEntry[] };
  const slots = data.list.map((e) => ({
    dt: e.dt,
    tempC: Math.round(e.main.temp),
    main: e.weather[0]?.main ?? '',
    description: e.weather[0]?.description ?? '',
  }));

  return NextResponse.json({ slots }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' } });
}


import { NextResponse } from 'next/server';

interface OwmEntry {
  dt: number;
  main: { temp: number };
  weather: { main: string; description: string }[];
}


function getWeatherApiKey(): string | undefined {
  return process.env.OPENWEATHER_API_KEY?.trim() || undefined;
}

function unavailable() {
  return NextResponse.json(
    { error: 'Weather is unavailable right now.' },
    { status: 502 },
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawLat = searchParams.get('lat');
  const rawLon = searchParams.get('lon');

  const lat = rawLat?.trim() ? Number(rawLat) : NaN;
  const lon = rawLon?.trim() ? Number(rawLon) : NaN;

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return NextResponse.json(
      { error: 'Invalid coordinates.' },
      { status: 400 },
    );
  }

  const apiKey = getWeatherApiKey();

  if (!apiKey) {
    console.error(
      '[weather] No weather API key found in the server environment.',
    );

    return NextResponse.json(
      { error: 'Weather is not configured on the server.' },
      { status: 503 },
    );
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    units: 'metric',
    appid: apiKey,
  });

  let response: Response;

  try {
    response = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?${params.toString()}`,
      { next: { revalidate: 600 } },
    );
  } catch (error) {
    console.error('[weather] OpenWeatherMap request failed:', error);
    return unavailable();
  }

  if (!response.ok) {
    if (response.status === 401) {
      console.error('[weather] OpenWeatherMap rejected the API key.');

      return NextResponse.json(
        { error: 'Weather API key was rejected.' },
        { status: 502 },
      );
    }

    console.error(
      `[weather] OpenWeatherMap returned HTTP ${response.status}.`,
    );

    return unavailable();
  }

  try {
    const data = (await response.json()) as {
      list?: OwmEntry[];
    };

    const slots = (data.list ?? []).map((entry) => ({
      dt: entry.dt,
      tempC: Math.round(entry.main.temp),
      main: entry.weather[0]?.main ?? '',
      description: entry.weather[0]?.description ?? '',
    }));

    return NextResponse.json(
      { slots },
      {
        headers: {
          'Cache-Control':
            'public, s-maxage=600, stale-while-revalidate=300',
        },
      },
    );
  } catch (error) {
    console.error('[weather] Invalid forecast response:', error);
    return unavailable();
  }
}
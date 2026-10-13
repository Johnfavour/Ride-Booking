import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface OpenWeatherSlot {
  dt: number;
  main: {
    temp: number;
  };
  weather: Array<{
    main: string;
    description: string;
  }>;
}

interface OpenWeatherResponse {
  list: OpenWeatherSlot[];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get('lat'));
  const lon = Number(searchParams.get('lon'));
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (
    !searchParams.has('lat') ||
    !searchParams.has('lon') ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return NextResponse.json(
      { error: 'Valid pickup coordinates are required.' },
      { status: 400 },
    );
  }

  if (!apiKey) {
    console.error('Missing OPENWEATHER_API_KEY environment variable.');

    return NextResponse.json(
      { error: 'Weather service is not configured.' },
      { status: 500 },
    );
  }

  const url = new URL(
    'https://api.openweathermap.org/data/2.5/forecast',
  );

  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lon));
  url.searchParams.set('units', 'metric');
  url.searchParams.set('appid', apiKey);

  try {
    const response = await fetch(url, {
      next: { revalidate: 600 },
    });

    if (!response.ok) {
      if (response.status === 401) {
        console.error('OpenWeatherMap rejected the configured API key.');
      }

      return NextResponse.json(
        {
          error:
            response.status === 401
              ? 'Weather service authentication failed.'
              : 'Unable to retrieve the weather forecast.',
        },
        { status: response.status === 401 ? 502 : 503 },
      );
    }

    const data = (await response.json()) as OpenWeatherResponse;

    const slots = (data.list ?? []).map((item) => ({
      dt: item.dt,
      tempC: item.main.temp,
      main: item.weather[0]?.main ?? 'Unknown',
      description:
        item.weather[0]?.description ?? 'Unknown conditions',
    }));

    return NextResponse.json({ slots });
  } catch (error) {
    console.error('OpenWeatherMap request failed:', error);

    return NextResponse.json(
      { error: 'Unable to connect to the weather service.' },
      { status: 502 },
    );
  }
}
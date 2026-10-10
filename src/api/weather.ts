import type { Place } from '@/types/booking';
import { toDate } from '@/lib/datetime';
import { weatherEmoji } from '@/lib/weatherEmoji';

export interface WeatherSlot {
  tempC: number;
  description: string;
  emoji: string;
  isRain: boolean;
}

interface ApiSlot {
  dt: number;
  tempC: number;
  main: string;
  description: string;
}

const RAIN = new Set(['Rain', 'Drizzle', 'Thunderstorm']);

/**
 * Forecast for the booked date and time. The OpenWeatherMap key stays on the
 * server: this calls our own /api/weather route. Returns null when the trip is
 * outside the 5-day forecast window.
 */
export async function getForecast(
  place: Pick<Place, 'lat' | 'lon'>,
  date: string,
  time: string,
  signal?: AbortSignal,
): Promise<WeatherSlot | null> {
  const target = toDate(date, time).getTime();
  const now = Date.now();
  if (target > now + 5 * 24 * 3600 * 1000 || target < now - 3 * 3600 * 1000) return null;

  const res = await fetch(`/api/weather?lat=${place.lat}&lon=${place.lon}`, { signal });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'Weather is unavailable right now.');
  }

  const { slots } = (await res.json()) as { slots: ApiSlot[] };
  if (!slots.length) return null;
  const nearest = slots.reduce((best, s) => (Math.abs(s.dt * 1000 - target) < Math.abs(best.dt * 1000 - target) ? s : best));
  return {
    tempC: nearest.tempC,
    description: nearest.description,
    emoji: weatherEmoji(nearest.main, nearest.description),
    isRain: RAIN.has(nearest.main),
  };
}

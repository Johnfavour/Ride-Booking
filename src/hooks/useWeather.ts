import { useEffect, useState } from 'react';
import { getForecast, type WeatherSlot } from '@/api/weather';
import type { Place } from '@/types/booking';

export type WeatherState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: WeatherSlot }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

interface WeatherResult {
  key: string;
  state: WeatherState;
}

export function useWeather(
  place: Place | undefined,
  date: string,
  time: string,
): WeatherState {
  const [result, setResult] = useState<WeatherResult | null>(null);

  const lat = place?.lat;
  const lon = place?.lon;

  const validInputs =
    lat !== undefined &&
    lon !== undefined &&
    Boolean(date) &&
    Boolean(time);

  const requestKey = validInputs
    ? `${lat}:${lon}:${date}:${time}`
    : null;

  useEffect(() => {
    if (requestKey === null || lat === undefined || lon === undefined) {
      return;
    }

    const ctrl = new AbortController();

    getForecast({ lat, lon }, date, time, ctrl.signal)
      .then((data) => {
        if (!ctrl.signal.aborted) {
          setResult({
            key: requestKey,
            state: data
              ? { status: 'ok', data }
              : { status: 'unavailable' },
          });
        }
      })
      .catch((error: unknown) => {
        if (ctrl.signal.aborted) return;

        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        setResult({
          key: requestKey,
          state: {
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to load weather.',
          },
        });
      });

    return () => ctrl.abort();
  }, [requestKey, lat, lon, date, time]);

  if (requestKey === null) {
    return { status: 'idle' };
  }

  if (result?.key !== requestKey) {
    return { status: 'loading' };
  }

  return result.state;
}
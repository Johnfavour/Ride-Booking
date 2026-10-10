import { useEffect, useState } from 'react';
import { getForecast, type WeatherSlot } from '@/api/weather';
import type { Place } from '@/types/booking';

export type WeatherState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: WeatherSlot }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

export function useWeather(place: Place | undefined, date: string, time: string): WeatherState {
  const [state, setState] = useState<WeatherState>({ status: 'idle' });
  const lat = place?.lat;
  const lon = place?.lon;

  useEffect(() => {
    if (lat === undefined || lon === undefined || !date || !time) {
      setState({ status: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    getForecast({ lat, lon }, date, time, ctrl.signal)
      .then((data) => setState(data ? { status: 'ok', data } : { status: 'unavailable' }))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setState({ status: 'error', message: e.message });
      });
    return () => ctrl.abort();
  }, [lat, lon, date, time]);

  return state;
}

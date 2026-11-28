'use client';

import { useWeather } from '@/hooks/useWeather';
import type { Place } from '@/types/booking';

export function WeatherLine({ title, place, date, time }: { title: string; place?: Place; date: string; time: string }) {
  const w = useWeather(place, date, time);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-raised/60 px-4 py-3" aria-live="polite">
      {w.status === 'ok' && <span className="text-3xl" aria-hidden="true">{w.data.emoji}</span>}
      <div className="text-sm">
        <p className="font-medium">{title}</p>
        {w.status === 'idle' && <p className="text-dim">Choose a location to see the forecast.</p>}
        {w.status === 'loading' && <p className="text-dim">Checking the forecast…</p>}
        {w.status === 'unavailable' && <p className="text-dim">Forecasts cover the next 5 days. Check again closer to your trip.</p>}
        {w.status === 'error' && <p className="text-danger">{w.message}</p>}
        {w.status === 'ok' && (
          <p className="text-dim">
            {w.data.tempC}°C, {w.data.description}
            {w.data.isRain && <span className="ml-2 font-medium text-signal">Rain expected. Allow extra time.</span>}
          </p>
        )}
      </div>
    </div>
  );
}



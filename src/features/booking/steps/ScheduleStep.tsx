'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { WeatherLine } from '@/components/shared/WeatherLine';
import { todayISO } from '@/lib/datetime';
import type { BookingFormValues } from '../schema';

export function ScheduleStep() {
  const { register, control, formState: { errors } } = useFormContext<BookingFormValues>();
  const [pickup, date, time] = useWatch({ control, name: ['pickup', 'date', 'time'] });

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="date" className="field-label">Date</label>
          <input id="date" type="date" min={todayISO()} className="field-input" aria-invalid={!!errors.date} {...register('date')} />
          {errors.date && <p className="field-error">{errors.date.message}</p>}
        </div>
        <div>
          <label htmlFor="time" className="field-label">Pickup time</label>
          <input id="time" type="time" className="field-input" aria-invalid={!!errors.time} {...register('time')} />
          {errors.time && <p className="field-error">{errors.time.message}</p>}
        </div>
      </div>
      <WeatherLine title="Forecast at pickup" place={pickup} date={date} time={time} />
    </div>
  );
}

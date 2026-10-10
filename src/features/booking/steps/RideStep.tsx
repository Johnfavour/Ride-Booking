'use client';

import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { computeFare, roadDistanceKm, TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import type { RideTier } from '@/types/booking';
import type { BookingFormValues } from '../schema';

export function RideStep() {
  const { control, register, formState: { errors } } = useFormContext<BookingFormValues>();
  const [pickup, destination, time, passengers] = useWatch({ control, name: ['pickup', 'destination', 'time', 'passengers'] });
  const km = roadDistanceKm(pickup, destination);

  return (
    <div className="space-y-6">
      <Controller
        name="tier"
        control={control}
        render={({ field }) => (
          <fieldset>
            <legend className="field-label">Choose a ride</legend>
            <div className="space-y-3">
              {(Object.keys(TIERS) as RideTier[]).map((t) => {
                const selected = field.value === t;
                return (
                  <label
                    key={t}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal ${
                      selected ? 'border-signal bg-raised' : 'border-line hover:bg-raised/60'
                    }`}
                  >
                    <input type="radio" className="sr-only" name="tier" value={t} checked={selected} onChange={() => field.onChange(t)} />
                    <span>
                      <span className="block font-semibold">{TIERS[t].label}</span>
                      <span className="block text-sm text-dim">{TIERS[t].blurb}</span>
                    </span>
                    <span className="font-display text-lg font-bold">{formatNaira(computeFare(km, t, time).total)}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      />

      <div>
        <span className="field-label" id="pax-label">Passengers</span>
        <div className="flex items-center gap-4" role="group" aria-labelledby="pax-label">
          <Controller
            name="passengers"
            control={control}
            render={({ field }) => (
              <>
                <button type="button" className="btn-ghost h-11 w-11 p-0" aria-label="Fewer passengers"
                  disabled={passengers <= 1} onClick={() => field.onChange(passengers - 1)}>−</button>
                <span className="w-6 text-center text-lg font-semibold" aria-live="polite">{field.value}</span>
                <button type="button" className="btn-ghost h-11 w-11 p-0" aria-label="More passengers"
                  disabled={passengers >= 6} onClick={() => field.onChange(passengers + 1)}>+</button>
              </>
            )}
          />
        </div>
        {errors.passengers && <p className="field-error">{errors.passengers.message}</p>}
      </div>

      <div>
        <label htmlFor="notes" className="field-label">Note for the driver (optional)</label>
        <textarea id="notes" rows={3} className="field-input" placeholder="Gate colour, landmark, luggage…" {...register('notes')} />
        {errors.notes && <p className="field-error">{errors.notes.message}</p>}
      </div>
    </div>
  );
}

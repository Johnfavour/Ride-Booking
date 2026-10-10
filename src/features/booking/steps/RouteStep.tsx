'use client';

import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { LocationInput } from '@/components/shared/LocationInput';
import { useAccount } from '@/store/useAccount';
import type { Place } from '@/types/booking';
import type { BookingFormValues } from '../schema';

export function RouteStep() {
  const { control, getValues, setValue, formState: { errors } } = useFormContext<BookingFormValues>();
  const places = useAccount((s) => s.places);
  const [remount, setRemount] = useState(0); // remounts the inputs so their text refreshes

  const swap = () => {
    const [p, d] = getValues(['pickup', 'destination']);
    setValue('pickup', d, { shouldValidate: !!d });
    setValue('destination', p, { shouldValidate: !!p });
    setRemount((n) => n + 1);
  };

  const fill = (name: 'pickup' | 'destination', place: Place) => {
    setValue(name, place, { shouldValidate: true });
    setRemount((n) => n + 1);
  };

  const chips = (name: 'pickup' | 'destination') =>
    places.length > 0 && (
      <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={`Saved places for ${name}`}>
        <span className="text-sm text-dim">Saved:</span>
        {places.map((p) => (
          <button key={p.id} type="button" onClick={() => fill(name, p.place)}
            className="rounded-full border border-line bg-raised px-3 py-1 text-sm hover:border-signal">
            {p.label}
          </button>
        ))}
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="relative z-10">
        <Controller
          key={`p${remount}`}
          name="pickup"
          control={control}
          render={({ field }) => (
            <LocationInput label="Pickup location" placeholder="Search an address or area" allowCurrentLocation
              value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.pickup?.message} />
          )}
        />
        {chips('pickup')}
      </div>
      <div className="flex justify-center">
        <button type="button" onClick={swap} className="btn-ghost px-4 py-2 text-sm" aria-label="Swap pickup and destination">
          ⇅ Swap
        </button>
      </div>
      <div className="relative z-10">
        <Controller
          key={`d${remount}`}
          name="destination"
          control={control}
          render={({ field }) => (
            <LocationInput label="Destination" placeholder="Where to?"
              value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.destination?.message} />
          )}
        />
        {chips('destination')}
      </div>
    </div>
  );
}

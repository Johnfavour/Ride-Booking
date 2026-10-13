'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { computeFare, estimateMinutes, roadDistanceKm, TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import type { BookingFormValues } from './schema';
import { LiveMap } from '@/components/map/LiveMap';

/** Live trip card beside the form. */
export function TripSummary() {
  const { control } = useFormContext<BookingFormValues>();
  const [pickup, destination, tier, time] = useWatch({ control, name: ['pickup', 'destination', 'tier', 'time'] });
  const ready = pickup && destination;
  const km = ready ? roadDistanceKm(pickup, destination) : 0;

  return (
    <aside
      className="card relative z-0 h-fit lg:sticky lg:top-6"
      aria-label="Trip summary"
    >
      <h2 className="font-display text-lg font-bold">Your trip</h2>
      {ready && (
        <div className="mt-4">
          <LiveMap pickup={pickup} destination={destination} phase="idle" progress={0} routeKey="preview" heightClass="h-44" />
        </div>
      )}
      <ol className="mt-4 space-y-3 border-l-2 border-line pl-4">
        <li>
          <p className="text-sm text-dim">Pickup</p>
          <p className="font-medium">{pickup?.label ?? 'Not chosen yet'}</p>
        </li>
        <li>
          <p className="text-sm text-dim">Destination</p>
          <p className="font-medium">{destination?.label ?? 'Not chosen yet'}</p>
        </li>
      </ol>
      {ready ? (
        <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
          <div>
            <p className="text-sm text-dim">{km} km, about {estimateMinutes(km)} min</p>
            <p className="text-sm text-dim">{TIERS[tier].label}</p>
          </div>
          <p className="font-display text-2xl font-extrabold text-signal">{formatNaira(computeFare(km, tier, time).total)}</p>
        </div>
      ) : (
        <p className="mt-5 border-t border-line pt-4 text-sm text-dim">Choose pickup and destination to see distance and fare.</p>
      )}
    </aside>
  );
}

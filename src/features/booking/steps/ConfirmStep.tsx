'use client';

import Link from 'next/link';
import { useFormContext, useWatch } from 'react-hook-form';
import { WeatherLine } from '@/components/shared/WeatherLine';
import { computeFare, estimateMinutes, roadDistanceKm, TIERS } from '@/lib/fare';
import { formatNaira, formatWhen, paymentLabel } from '@/lib/format';
import { useAccount } from '@/store/useAccount';
import type { BookingFormValues } from '../schema';

export function ConfirmStep() {
  const { control } = useFormContext<BookingFormValues>();
  const v = useWatch({ control }) as BookingFormValues;
  const payments = useAccount((s) => s.payments);
  const defaultId = useAccount((s) => s.defaultPaymentId);
  const method = payments.find((p) => p.id === defaultId) ?? payments[0];
  const km = roadDistanceKm(v.pickup, v.destination);
  const fare = computeFare(km, v.tier, v.time);

  const rows: [string, string][] = [
    ['From', v.pickup.label],
    ['To', v.destination.label],
    ['When', formatWhen(v.date, v.time)],
    ['Ride', `${TIERS[v.tier].label}, ${v.passengers} ${v.passengers === 1 ? 'passenger' : 'passengers'}`],
    ['Trip', `${km} km, about ${estimateMinutes(km)} min`],
  ];

  return (
    <div className="space-y-6">
      <dl className="divide-y divide-line rounded-xl border border-line">
        {rows.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-dim">{k}</dt>
            <dd className="text-right font-medium">{val}</dd>
          </div>
        ))}
        {v.notes && (
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-dim">Note</dt>
            <dd className="text-right">{v.notes}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-dim">Payment</dt>
          <dd className="text-right font-medium">
            {method ? paymentLabel(method) : 'Cash'}{' '}
            <Link href="/customer/payments" className="ml-1 text-sm font-normal text-signal underline">Change</Link>
          </dd>
        </div>
      </dl>

      <dl className="space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-dim">Base fare</dt><dd>{formatNaira(fare.base)}</dd></div>
        <div className="flex justify-between"><dt className="text-dim">Distance ({km} km)</dt><dd>{formatNaira(fare.distanceCharge)}</dd></div>
        {fare.surcharge > 0 && (
          <div className="flex justify-between"><dt className="text-dim">Busy-hour adjustment</dt><dd>{formatNaira(fare.surcharge)}</dd></div>
        )}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Estimated total</dt><dd>{formatNaira(fare.total)}</dd></div>
      </dl>

      <div className="grid gap-3 sm:grid-cols-2">
        <WeatherLine title="Pickup weather" place={v.pickup} date={v.date} time={v.time} />
        <WeatherLine title="Destination weather" place={v.destination} date={v.date} time={v.time} />
      </div>
    </div>
  );
}

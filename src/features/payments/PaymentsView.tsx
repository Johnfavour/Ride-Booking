'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatNaira, formatWhen, paymentLabel } from '@/lib/format';
import { displayStatus } from '@/lib/status';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';

const notExpired = (v: string) => {
  const [mm, yy] = v.split('/').map(Number);
  return new Date(2000 + yy, mm, 1) > new Date(); // valid through the end of the month
};

const cardSchema = z.object({
  brand: z.enum(['Visa', 'Mastercard', 'Verve']),
  last4: z.string().regex(/^\d{4}$/, 'Enter exactly 4 digits'),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY').refine((v) => !/^(0[1-9]|1[0-2])\/\d{2}$/.test(v) || notExpired(v), 'This card has expired'),
});
type CardForm = z.infer<typeof cardSchema>;

export function PaymentsView() {
  const accountLoaded = useAccount((s) => s.loaded);
  const payments = useAccount((s) => s.payments);
  const defaultId = useAccount((s) => s.defaultPaymentId);
  const addCard = useAccount((s) => s.addCard);
  const removePayment = useAccount((s) => s.removePayment);
  const setDefault = useAccount((s) => s.setDefaultPayment);
  const { bookings, loaded: bookingsLoaded } = useBookings();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CardForm>({
    resolver: zodResolver(cardSchema),
    defaultValues: { brand: 'Visa', last4: '', expiry: '' },
  });

  const trips = useMemo(
    () => bookings.filter((b) => displayStatus(b) === 'completed').sort((a, b) => b.date.localeCompare(a.date)),
    [bookings],
  );
  const total = trips.reduce((n, b) => n + b.fare, 0);

  const onAdd = handleSubmit((v) => {
    addCard(v);
    toast.success(`${v.brand} ending ${v.last4} added`);
    reset();
  });

  return (
    <>
      <PageHeader title="Payments" description="Choose how you pay and review what you have spent." />
      <p role="note" className="mb-6 rounded-xl border border-line bg-raised/60 px-4 py-3 text-sm text-dim">
        Demo only: no payments are processed. We only keep a card’s brand, last 4 digits and expiry. Never enter a full card number.
      </p>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card" aria-labelledby="methods-title">
          <h2 id="methods-title" className="font-display text-lg font-bold">Payment methods</h2>
          {!accountLoaded ? (
            <div className="skeleton mt-4 h-24" aria-busy="true" />
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">
                      {paymentLabel(p)}
                      {p.id === defaultId && <span className="ml-2 rounded-full bg-signal/15 px-2 py-0.5 text-xs font-semibold text-signal">Default</span>}
                    </p>
                    {p.expiry && <p className="text-sm text-dim">Expires {p.expiry}</p>}
                  </div>
                  <div className="flex gap-2">
                    {p.id !== defaultId && (
                      <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => setDefault(p.id)}>
                        Make default<span className="sr-only"> {paymentLabel(p)}</span>
                      </button>
                    )}
                    {p.kind === 'card' && (
                      <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => { removePayment(p.id); toast.info('Card removed'); }}>
                        Remove<span className="sr-only"> {paymentLabel(p)}</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="add-card-title">
          <h2 id="add-card-title" className="font-display text-lg font-bold">Add a card</h2>
          <form onSubmit={onAdd} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="brand" className="field-label">Card type</label>
              <select id="brand" className="field-input" {...register('brand')}>
                <option>Visa</option><option>Mastercard</option><option>Verve</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="last4" className="field-label">Last 4 digits</label>
                <input id="last4" inputMode="numeric" maxLength={4} autoComplete="off" className="field-input" aria-invalid={!!errors.last4} {...register('last4')} />
                {errors.last4 && <p className="field-error">{errors.last4.message}</p>}
              </div>
              <div>
                <label htmlFor="expiry" className="field-label">Expiry (MM/YY)</label>
                <input id="expiry" placeholder="08/29" maxLength={5} autoComplete="off" className="field-input" aria-invalid={!!errors.expiry} {...register('expiry')} />
                {errors.expiry && <p className="field-error">{errors.expiry.message}</p>}
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>Add card</button>
          </form>
        </section>
      </div>

      <section className="card mt-6" aria-labelledby="history-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="history-title" className="font-display text-lg font-bold">Trip payments</h2>
          {trips.length > 0 && <p className="text-dim">Total spent <span className="font-semibold text-mist">{formatNaira(total)}</span></p>}
        </div>
        {!bookingsLoaded ? (
          <div className="skeleton mt-4 h-24" aria-busy="true" />
        ) : trips.length === 0 ? (
          <p className="mt-4 text-dim">Completed rides and what you paid will appear here.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {trips.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{b.pickup.label} to {b.destination.label}</span>
                  <span className="block text-sm text-dim">{formatWhen(b.date, b.time)}</span>
                </span>
                <span className="shrink-0 font-display font-bold">{formatNaira(b.fare)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

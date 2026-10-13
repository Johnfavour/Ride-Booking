'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatClock, formatNaira, formatWhen, paymentLabel } from '@/lib/format';
import { PHASE_MS, STEPS, driverFor, type ActivePhase, type Phase } from '@/lib/tracking';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';
import type { Booking } from '@/types/booking';
// import { RouteMap } from './RouteMap';
import { LiveMap } from '@/components/map/LiveMap';

const TICK = 100;

const HEADLINE: Record<Phase, string> = {
  idle: 'Ready when you are',
  searching: 'Finding you a driver…',
  assigned: 'Driver assigned',
  arriving: 'Your driver is on the way',
  in_trip: 'On the way to your destination',
  completed: 'You have arrived',
  cancelled: 'Ride cancelled',
};

export function TrackingView({ id }: { id: string }) {
  const loaded = useBookings((s) => s.loaded);
  const booking = useBookings((s) => s.bookings.find((b) => b.id === id));

  if (!loaded) return <div className="card" aria-busy="true"><div className="skeleton h-80" /></div>;
  if (!booking) {
    return (
      <div className="card text-center">
        <h1 className="font-display text-xl font-bold">We couldn’t find that ride</h1>
        <p className="mt-2 text-dim">It may have been deleted.</p>
        <Link href="/customer/tracking" className="btn-primary mt-5">Back to tracking</Link>
      </div>
    );
  }
  return <Tracker booking={booking} />;
}

function Tracker({ booking }: { booking: Booking }) {
  const driver = useMemo(() => driverFor(booking.id), [booking.id]);
  const cancelRide = useBookings((s) => s.cancel);
  const rate = useBookings((s) => s.rate);
  const notify = useAccount((s) => s.notify);
  const payments = useAccount((s) => s.payments);
  const defaultId = useAccount((s) => s.defaultPaymentId);
  const method = payments.find((p) => p.id === defaultId) ?? payments[0];

  const [sim, setSim] = useState<{ phase: Phase; progress: number }>({ phase: 'idle', progress: 0 });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const notified = useRef(new Set<Phase>());
  const { phase, progress } = sim;
  const alreadyCancelled = booking.status === 'cancelled' || phase === 'cancelled';

  // Timed phases: wait, then move on.
  useEffect(() => {
    if (phase === 'searching' || phase === 'assigned') {
      const t = setTimeout(() => setSim({ phase: phase === 'searching' ? 'assigned' : 'arriving', progress: 0 }), PHASE_MS[phase]);
      return () => clearTimeout(t);
    }
    if (phase === 'arriving' || phase === 'in_trip') {
      const active: ActivePhase = phase;
      const t = setInterval(() => {
        setSim((s) => {
          if (s.phase !== active) return s;
          const next = s.progress + TICK / PHASE_MS[active];
          if (next < 1) return { phase: active, progress: next };
          return active === 'arriving' ? { phase: 'in_trip', progress: 0 } : { phase: 'completed', progress: 1 };
        });
      }, TICK);
      return () => clearInterval(t);
    }
  }, [phase]);

  // One notification per phase, even when React StrictMode re-runs effects in development.
  useEffect(() => {
    const messages: Partial<Record<Phase, [string, string]>> = {
      assigned: ['Driver assigned', `${driver.name} is coming in a ${driver.vehicle}.`],
      arriving: ['Your driver is on the way', `Look for plate ${driver.plate}.`],
      completed: ['Trip completed', 'Thanks for riding with RideIn. Rate your driver.'],
    };
    const m = messages[phase];
    if (!m || notified.current.has(phase)) return;
    notified.current.add(phase);
    notify({ kind: 'ride', title: m[0], body: m[1] });
  }, [phase, driver, notify]);

  const remaining =
    phase === 'arriving' || phase === 'in_trip' ? (1 - progress) * PHASE_MS[phase] : 0;
  const stepIndex = STEPS.findIndex((s) => s.phase === phase);
  const canCancel = phase === 'searching' || phase === 'assigned' || phase === 'arriving';

  const doCancel = async () => {
    setConfirmCancel(false);
    try {
      await cancelRide(booking.id);
      setSim({ phase: 'cancelled', progress: 0 });
      notify({ kind: 'ride', title: 'Ride cancelled', body: `${booking.pickup.label} to ${booking.destination.label}.` });
      toast.info('Ride cancelled');
    } catch {
      toast.error('Could not cancel the ride. Try again.');
    }
  };

  const giveRating = async (n: number) => {
    try {
      await rate(booking.id, n);
      toast.success('Thanks for your feedback');
    } catch {
      toast.error('Could not save your rating. Try again.');
    }
  };

  return (
    <>
      <PageHeader
        title="Ride tracking"
        description={`${booking.pickup.label} to ${booking.destination.label}, ${formatWhen(booking.date, booking.time)}`}
        action={<Link href="/customer/tracking" className="btn-ghost py-2">All rides</Link>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card" aria-label="Route">
          <LiveMap pickup={booking.pickup} destination={booking.destination} phase={phase} progress={progress} routeKey={booking.id} />
          <p className="mt-3 text-sm text-dim">
            Demo mode: this trip is simulated and takes about 30 seconds. The route follows real roads, but the driver and car are not live.
          </p>
        </section>

        <div className="space-y-6">
          <section className="card" aria-labelledby="status-title" aria-live="polite">
            <h2 id="status-title" className="font-display text-xl font-bold">
              {booking.status === 'cancelled' && phase === 'idle' ? 'This ride was cancelled' : HEADLINE[phase]}
            </h2>
            {remaining > 0 && (
              <p className="mt-1 text-dim">
                {phase === 'arriving' ? 'Arrives at pickup in' : 'Arrives at destination in'}{' '}
                <span className="font-semibold text-mist">{formatClock(remaining)}</span> (demo time)
              </p>
            )}

            <ol className="mt-5 space-y-3" aria-label="Trip progress">
              {STEPS.map((s, i) => {
                const done = stepIndex > i || phase === 'completed';
                const current = stepIndex === i && phase !== 'completed';
                return (
                  <li key={s.phase} aria-current={current ? 'step' : undefined} className="flex items-center gap-3">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      done ? 'border-signal bg-signal text-signal-ink' : current ? 'border-signal text-signal' : 'border-line text-dim'
                    }`}>{done ? '✓' : i + 1}</span>
                    <span className={done || current ? 'font-medium' : 'text-dim'}>{s.label}</span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-wrap gap-3">
              {phase === 'idle' && !alreadyCancelled && (
                <button type="button" className="btn-primary" onClick={() => setSim({ phase: 'searching', progress: 0 })}>Start demo trip</button>
              )}
              {canCancel && <button type="button" className="btn-ghost text-danger" onClick={() => setConfirmCancel(true)}>Cancel ride</button>}
              {(phase === 'completed' || phase === 'cancelled') && (
                <Link href="/customer/book" className="btn-primary">Book another ride</Link>
              )}
              {phase === 'completed' && (
                <button type="button" className="btn-ghost" onClick={() => { notified.current.clear(); setSim({ phase: 'idle', progress: 0 }); }}>Run demo again</button>
              )}
            </div>
            {booking.status === 'cancelled' && phase === 'idle' && (
              <p className="mt-4 text-sm text-dim">Cancelled rides can’t be tracked. <Link href={`/customer/book?rebook=${booking.id}`} className="text-signal underline">Book it again</Link>.</p>
            )}
          </section>

          {phase !== 'idle' && phase !== 'searching' && phase !== 'cancelled' && (
            <section className="card" aria-labelledby="driver-title">
              <h2 id="driver-title" className="font-display text-lg font-bold">Your driver</h2>
              <div className="mt-3 flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised font-display text-lg font-bold" aria-hidden="true">
                  {driver.name.split(' ').map((w) => w[0]).join('')}
                </span>
                <div>
                  <p className="font-semibold">{driver.name}</p>
                  <p className="text-sm text-dim">★ {driver.rating.toFixed(1)} · {driver.trips.toLocaleString('en-NG')} trips</p>
                </div>
              </div>
              <dl className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
                <div className="flex justify-between px-4 py-2.5"><dt className="text-dim">Vehicle</dt><dd>{driver.vehicle}</dd></div>
                <div className="flex justify-between px-4 py-2.5"><dt className="text-dim">Plate</dt><dd className="font-semibold tracking-wide">{driver.plate}</dd></div>
              </dl>
            </section>
          )}

          {phase === 'completed' && (
            <section className="card" aria-labelledby="receipt-title">
              <h2 id="receipt-title" className="font-display text-lg font-bold">Receipt</h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-dim">Distance</dt><dd>{booking.distanceKm} km</dd></div>
                <div className="flex justify-between"><dt className="text-dim">Paid with</dt><dd>{method ? paymentLabel(method) : 'Cash'}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd>{formatNaira(booking.fare)}</dd></div>
              </dl>

              <fieldset className="mt-5">
                <legend className="field-label">{booking.rating ? `You rated ${driver.name}` : `Rate ${driver.name}`}</legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const on = (booking.rating ?? 0) >= n;
                    return (
                      <label key={n} className="cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal">
                        <input type="radio" name="rating" value={n} className="sr-only" checked={booking.rating === n} onChange={() => void giveRating(n)} />
                        <span aria-hidden="true" className={`text-3xl ${on ? 'text-signal' : 'text-line hover:text-signal/60'}`}>★</span>
                        <span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this ride?"
        body="Your driver will be released and the ride moves to Cancelled."
        confirmLabel="Cancel ride"
        cancelLabel="Keep ride"
        onConfirm={() => void doCancel()}
        onClose={() => setConfirmCancel(false)}
      />
    </>
  );
}

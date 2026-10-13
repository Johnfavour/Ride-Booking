'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Stars } from '@/components/driver/Stars';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { COMMISSION } from '@/lib/driver';
import { TIERS } from '@/lib/fare';
import { formatClock, formatNaira } from '@/lib/format';
import { useDriver } from '@/store/useDriver';
// import { RouteMap } from '@/features/tracking/RouteMap';
import { LiveMap } from '@/components/map/LiveMap';
import type { ActiveTrip, CompletedTrip } from '@/types/driver';

const TICK = 100;
const DRIVE_MS = { to_pickup: 8000, in_trip: 12000 } as const;

const STEPS = [
  { phase: 'to_pickup', label: 'Heading to pickup' },
  { phase: 'at_pickup', label: 'Arrived at pickup' },
  { phase: 'in_trip', label: 'Trip in progress' },
] as const;

export function CurrentTripView() {
  const loaded = useDriver((s) => s.loaded);
  const trip = useDriver((s) => s.trip);
  const arrive = useDriver((s) => s.arrive);
  const start = useDriver((s) => s.start);
  const complete = useDriver((s) => s.complete);
  const cancelTrip = useDriver((s) => s.cancelTrip);
  const [summary, setSummary] = useState<CompletedTrip | null>(null);
  const [confirm, setConfirm] = useState(false);

  if (!loaded) return <div className="card" aria-busy="true"><div className="skeleton h-80" /></div>;

  if (summary) return <TripSummary trip={summary} />;

  if (!trip) {
    return (
      <>
        <PageHeader title="Current trip" />
        <div className="card py-12 text-center">
          <p className="text-dim">You don’t have an active trip. Accept a request to start one.</p>
          <Link href="/driver/incoming" className="btn-primary mt-4">Go to incoming rides</Link>
        </div>
      </>
    );
  }

  const onComplete = () => {
    const done = complete();
    if (done) {
      setSummary(done);
      toast.success('Trip completed');
    }
  };

  return (
    <>
      {/* Keyed by phase so the drive animation restarts at every step */}
      <ActiveTripPanel
        key={`${trip.request.id}-${trip.phase}`}
        trip={trip}
        onArrive={arrive}
        onStart={start}
        onComplete={onComplete}
        onCancel={() => setConfirm(true)}
      />
      <ConfirmDialog
        open={confirm}
        title="Cancel this trip?"
        body="Cancelling after you accepted counts against your cancellation record, and you earn nothing for this ride."
        confirmLabel="Cancel trip"
        cancelLabel="Keep trip"
        onConfirm={() => { setConfirm(false); cancelTrip(); toast.info('Trip cancelled'); }}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}

interface PanelProps {
  trip: ActiveTrip;
  onArrive: () => void;
  onStart: () => void;
  onComplete: () => void;
  onCancel: () => void;
}

function ActiveTripPanel({ trip, onArrive, onStart, onComplete, onCancel }: PanelProps) {
  const { request, phase } = trip;
  const moving = phase === 'to_pickup' || phase === 'in_trip';
  const duration = phase === 'in_trip' ? DRIVE_MS.in_trip : DRIVE_MS.to_pickup;
  const [progress, setProgress] = useState(moving ? 0 : 1);
  const ready = progress >= 1;

  useEffect(() => {
    if (!moving || ready) return;
    const t = setInterval(() => setProgress((p) => Math.min(1, p + TICK / duration)), TICK);
    return () => clearInterval(t);
  }, [moving, ready, duration]);

  const stepIndex = STEPS.findIndex((s) => s.phase === phase);
  const remaining = formatClock((1 - progress) * duration);

  const action =
    phase === 'to_pickup'
      ? { label: 'I’ve arrived at pickup', onClick: onArrive, disabled: !ready, hint: ready ? 'You’ve reached the pickup point.' : `Driving to pickup, about ${remaining} left (demo time).` }
      : phase === 'at_pickup'
        ? { label: 'Start trip', onClick: onStart, disabled: false, hint: `Wait for ${request.rider} to get in, then start the trip.` }
        : { label: 'Complete trip', onClick: onComplete, disabled: !ready, hint: ready ? 'You’ve reached the destination.' : `Driving to destination, about ${remaining} left (demo time).` };

  return (
    <>
      <PageHeader title="Current trip" description={`${request.pickup.label} to ${request.destination.label}`} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card" aria-label="Route">
          <LiveMap
            pickup={request.pickup}
            destination={request.destination}
            phase={phase === 'in_trip' ? 'in_trip' : 'arriving'}
            progress={progress}
            routeKey={request.id}
            label={phase === 'in_trip' ? 'Driving the rider to the destination' : 'Driving to the pickup point'}
          />
          <p className="mt-3 text-sm text-dim">Demo mode: the drive is simulated. The route follows real roads.</p>
        </section>

        <div className="space-y-6">
          <section className="card" aria-labelledby="rider-title">
            <h2 id="rider-title" className="font-display text-lg font-bold">{request.rider}</h2>
            <p className="text-sm text-dim"><Stars value={request.riderRating} /> {request.riderRating.toFixed(1)} · {request.passengers} {request.passengers === 1 ? 'passenger' : 'passengers'} · {TIERS[request.tier].label}</p>
            <dl className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-dim">Pickup</dt><dd className="text-right">{request.pickup.label}</dd></div>
              <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-dim">Destination</dt><dd className="text-right">{request.destination.label}</dd></div>
              <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-dim">You earn</dt><dd className="font-semibold text-signal">{formatNaira(request.earning)}</dd></div>
            </dl>
          </section>

          <section className="card" aria-labelledby="progress-title" aria-live="polite">
            <h2 id="progress-title" className="font-display text-lg font-bold">Trip progress</h2>
            <ol className="mt-4 space-y-3">
              {STEPS.map((s, i) => {
                const done = stepIndex > i;
                const current = stepIndex === i;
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
            <p className="mt-4 text-sm text-dim">{action.hint}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={action.onClick} disabled={action.disabled}>{action.label}</button>
              {phase !== 'in_trip' && <button type="button" className="btn-ghost text-danger" onClick={onCancel}>Cancel trip</button>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function TripSummary({ trip: t }: { trip: CompletedTrip }) {
  return (
    <>
      <PageHeader title="Trip completed" description={`${t.pickup} to ${t.destination}`} />
      <section className="card max-w-xl" aria-labelledby="summary-title">
        <h2 id="summary-title" className="font-display text-lg font-bold">Earnings summary</h2>
        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-dim">Fare</dt><dd>{formatNaira(t.fare)}</dd></div>
          <div className="flex justify-between"><dt className="text-dim">Commission ({Math.round(COMMISSION * 100)}%)</dt><dd>−{formatNaira(t.commission)}</dd></div>
          {t.tip > 0 && <div className="flex justify-between"><dt className="text-dim">Tip</dt><dd>{formatNaira(t.tip)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>You earned</dt><dd className="text-signal">{formatNaira(t.earning + t.tip)}</dd></div>
        </dl>

        <div className="mt-6 rounded-xl border border-line bg-raised/60 p-4">
          <p className="text-sm text-dim">{t.rider} rated you</p>
          <p className="mt-1 text-2xl"><Stars value={t.rating} /></p>
          {t.comment && <p className="mt-2">“{t.comment}”</p>}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/driver/incoming" className="btn-primary">Find the next ride</Link>
          <Link href="/driver/earnings" className="btn-ghost">View earnings</Link>
        </div>
      </section>
    </>
  );
}

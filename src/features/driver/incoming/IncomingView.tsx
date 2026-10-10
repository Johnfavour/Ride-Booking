'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/shared/PageHeader';
import { Stars } from '@/components/driver/Stars';
import { useCountdown } from '@/hooks/useCountdown';
import { COMMISSION, REQUEST_TTL_MS } from '@/lib/driver';
import { TIERS } from '@/lib/fare';
import { formatNaira } from '@/lib/format';
import { useDriver } from '@/store/useDriver';

export function IncomingView() {
  const router = useRouter();
  const loaded = useDriver((s) => s.loaded);
  const online = useDriver((s) => s.online);
  const request = useDriver((s) => s.request);
  const trip = useDriver((s) => s.trip);
  const setOnline = useDriver((s) => s.setOnline);
  const accept = useDriver((s) => s.accept);
  const decline = useDriver((s) => s.decline);
  const left = useCountdown(request?.expiresAt);

  if (!loaded) return <div className="card" aria-busy="true"><div className="skeleton h-64" /></div>;

  const onAccept = () => {
    if (accept()) {
      toast.success('Ride accepted');
      router.push('/driver/trip');
    } else {
      toast.error('That request has expired.');
    }
  };

  const onDecline = () => {
    decline();
    toast.info('Request declined');
  };

  let body: React.ReactNode;

  if (trip) {
    body = (
      <div className="card py-12 text-center">
        <p className="text-dim">You’re already on a trip. Finish it to receive new requests.</p>
        <Link href="/driver/trip" className="btn-primary mt-4">Open current trip</Link>
      </div>
    );
  } else if (!online) {
    body = (
      <div className="card py-12 text-center">
        <p className="text-dim">You’re offline. Go online to receive ride requests.</p>
        <button type="button" className="btn-primary mt-4" onClick={() => setOnline(true)}>Go online</button>
      </div>
    );
  } else if (!request) {
    body = (
      <div className="card py-12 text-center" role="status">
        <p className="font-display text-xl font-bold">Looking for riders…</p>
        <p className="mt-2 text-dim">A request usually arrives within a few seconds. You can browse other pages while you wait.</p>
      </div>
    );
  } else {
    const secs = Math.ceil(left / 1000);
    body = (
      <section className="card" aria-labelledby="request-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="request-title" className="font-display text-2xl font-bold">{request.rider}</h2>
            <p className="text-dim"><Stars value={request.riderRating} /> {request.riderRating.toFixed(1)} rider rating</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-dim">You earn</p>
            <p className="font-display text-3xl font-extrabold text-signal">{formatNaira(request.earning)}</p>
            <p className="text-xs text-dim">Fare {formatNaira(request.fare)} less {Math.round(COMMISSION * 100)}% commission</p>
          </div>
        </div>

        <ol className="mt-6 space-y-4 border-l-2 border-line pl-4">
          <li><p className="text-sm text-dim">Pickup · {request.pickupDistanceKm} km away, about {request.pickupEtaMin} min</p><p className="font-semibold">{request.pickup.label}</p></li>
          <li><p className="text-sm text-dim">Destination · {request.distanceKm} km trip</p><p className="font-semibold">{request.destination.label}</p></li>
        </ol>

        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div><dt className="text-sm text-dim">Ride type</dt><dd className="font-semibold">{TIERS[request.tier].label}</dd></div>
          <div><dt className="text-sm text-dim">Passengers</dt><dd className="font-semibold">{request.passengers}</dd></div>
          <div><dt className="text-sm text-dim">Distance</dt><dd className="font-semibold">{request.distanceKm} km</dd></div>
        </dl>

        <div className="mt-6" aria-hidden="true">
          <div className="h-2 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-signal" style={{ width: `${(left / REQUEST_TTL_MS) * 100}%` }} />
          </div>
        </div>
        <p className="mt-2 text-sm text-dim">Expires in {secs}s</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={onAccept} disabled={left === 0}>Accept ride</button>
          <button type="button" className="btn-ghost" onClick={onDecline}>Decline</button>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageHeader title="Incoming ride" description="Requests are simulated in this demo." />
      {body}
    </>
  );
}

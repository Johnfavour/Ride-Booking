// import Link from 'next/link';
import { RoleLink } from '@/components/auth/RoleLink';
import { formatNaira } from '@/lib/format';
import { RIDE_TYPES } from '@/lib/site';

const STEPS = [
  { title: 'Set your route', body: 'Search for a pickup and destination, or use your current location.' },
  { title: 'Choose time and ride', body: 'Pick when you want to go, see the forecast, and compare fares for each ride type.' },
  { title: 'Confirm and go', body: 'Review the full fare breakdown, book, and manage the ride from My rides.' },
];

const FEATURES = [
  { title: 'Upfront fares', body: 'See the estimate for every ride type before you book, with each charge itemised.' },
  { title: 'Forecast at pickup', body: 'We check the weather for the time you booked and warn you when rain is on the way.' },
  { title: 'Schedule ahead', body: 'Book from 15 minutes to days ahead, and edit or cancel from one place.' },
  { title: 'Rides you can reuse', body: 'Book the same trip again in a tap from your ride history.' },
];

function TripPreview() {
  return (
    <div className="card" aria-hidden="true">
      <p className="text-sm font-medium text-dim">Sample trip</p>
      <svg viewBox="0 0 320 120" fill="none" className="mt-2 h-28 w-full">
        <path d="M24 92 C 92 18, 168 112, 296 30" stroke="#f5b544" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="24" cy="92" r="7" fill="#f5b544" />
        <circle cx="296" cy="30" r="7" fill="#0b1424" stroke="#f5b544" strokeWidth="3" />
      </svg>
      <div className="mt-2 flex justify-between gap-4">
        <div>
          <p className="font-semibold">Yaba <span className="text-dim">to</span> Lekki</p>
          <p className="text-sm text-dim">Sat, 14:30 · 18.4 km · about 39 min</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-raised/60 px-4 py-3 text-sm">
        <span className="text-2xl">☁️</span>
        <p className="text-dim">27°C, broken clouds at pickup</p>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {[['Economy', '₦3,000', false], ['Comfort', '₦4,400', true], ['XL', '₦6,200', false]].map(([name, price, selected]) => (
          <li key={String(name)} className={`flex justify-between rounded-xl border px-4 py-2.5 ${selected ? 'border-signal bg-raised' : 'border-line'}`}>
            <span className="font-medium">{name}</span>
            <span className="font-display font-bold">{price}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="page grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <div>
          <p className="eyebrow">Ride booking, planned properly</p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-balance sm:text-6xl">
            Book a ride. Know the weather before you go.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-dim">
            See your fare upfront, check the forecast for your pickup time, and schedule rides ahead.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <RoleLink role="rider" className="btn-primary">Book a ride</RoleLink>
            <a href="#how" className="btn-ghost">How it works</a>
          </div>
        </div>
        <TripPreview />
      </section>

      <section id="how" className="page scroll-mt-8 py-16">
        <h2 className="font-display text-3xl font-bold">Three steps to your ride</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span aria-hidden="true" className="font-display text-5xl font-extrabold text-signal/80">{i + 1}</span>
              <h3 className="mt-3 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-dim">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="page py-16">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="font-display text-3xl font-bold">Built around your trip</h2>
            <p className="mt-3 max-w-sm text-dim">The details that usually surprise you are shown before you book.</p>
          </div>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-line pt-4">
                <dt className="font-semibold">{f.title}</dt>
                <dd className="mt-2 text-dim">{f.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="page py-16">
        <h2 className="font-display text-3xl font-bold">Pick the ride that fits</h2>
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel/90">
          {RIDE_TYPES.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7">
              <div>
                <p className="font-display text-xl font-bold">{r.label}</p>
                <p className="text-dim">{r.blurb}</p>
              </div>
              <p className="text-right">
                <span className="block font-semibold">From {formatNaira(r.base)}</span>
                <span className="block text-sm text-dim">+ {formatNaira(r.perKm)} per km</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-dim">Fares are estimates. Busy hours and late nights carry a small adjustment, shown before you confirm.</p>
      </section>

      <section className="page py-16">
        <div className="card flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold">Drive when it suits you</h2>
            <p className="mt-2 max-w-md text-dim">Get ride requests, follow the trip, and track your earnings and ratings in one place.</p>
          </div>
          <RoleLink role="driver" className="btn-ghost">Drive with RideIn</RoleLink>
        </div>
      </section>
    </>
  );
}
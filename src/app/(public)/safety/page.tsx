import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Safety',
  description: 'How RideIn helps you travel with confidence, and what to do in an emergency.',
};

const FEATURES = [
  { title: 'Know the trip first', body: 'Route, distance, estimated time and fare are shown before you book.' },
  { title: 'Weather heads-up', body: 'If rain is forecast for your pickup time, you are told so you can allow extra time or choose another slot.' },
  { title: 'Driver and vehicle details', body: 'See your driver’s name, vehicle and plate number so you can confirm you are getting into the right car.' },
  { title: 'Share your trip', body: 'Send your live trip details to someone you trust while you ride.' },
  { title: 'Ratings both ways', body: 'Riders and drivers rate each trip, which helps keep the community respectful.' },
  { title: 'Support when you need it', body: 'Report a problem from any past ride and our team follows up.' },
];

const CHECKLIST = [
  'Check the driver’s name, vehicle and plate match what the app shows.',
  'Share your trip with a friend or family member.',
  'Wait indoors or somewhere well lit until your driver is close.',
  'Add a clear note about your pickup point to avoid confusion.',
  'If something feels wrong, end the trip somewhere safe and report it.',
];

export default function SafetyPage() {
  return (
    <div className="page py-12 lg:py-20">
      <p className="eyebrow">Safety</p>
      <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl">
        Travel with confidence on every ride.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-dim">
        Good safety is mostly good information. Here is what RideIn shows you, and what you can do to stay safe.
      </p>

      <div role="alert" className="mt-10 rounded-2xl border border-danger/50 bg-danger/10 p-5 sm:p-7">
        <h2 className="font-display text-xl font-bold">In an emergency, call 112</h2>
        <p className="mt-2 max-w-2xl text-mist/90">
          Contact the emergency services first. Once you are safe, report the trip to RideIn support so we can follow up.
        </p>
      </div>

      <dl className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="border-t border-line pt-4">
            <dt className="font-semibold">{f.title}</dt>
            <dd className="mt-2 text-dim">{f.body}</dd>
          </div>
        ))}
      </dl>

      <section className="card mt-16" aria-labelledby="checklist">
        <h2 id="checklist" className="font-display text-2xl font-bold">Before you get in</h2>
        <ul className="mt-4 space-y-3">
          {CHECKLIST.map((c) => (
            <li key={c} className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 text-signal">✓</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-dim">
        Questions about a trip? Visit the <Link href="/help" className="text-signal underline">Help centre</Link>.
      </p>
    </div>
  );
}
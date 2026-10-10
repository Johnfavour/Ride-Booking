import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About',
  description: 'Why RideIn exists and what it is built with.',
};

const PRINCIPLES = [
  { title: 'Clear prices', body: 'Every charge is itemised and shown before you commit. No surprises at the end of the trip.' },
  { title: 'Plan around conditions', body: 'A ride is easier when you know it will rain. We surface the forecast for the time you actually travel.' },
  { title: 'Usable by everyone', body: 'Keyboard navigation, readable contrast and clear error messages are part of the product, not extras.' },
];

const STACK = ['Next.js (App Router)', 'TypeScript', 'Tailwind CSS', 'React Hook Form + Zod', 'Zustand', 'OpenWeatherMap', 'OpenStreetMap'];

export default function AboutPage() {
  return (
    <div className="page py-12 lg:py-20">
      <p className="eyebrow">About RideIn</p>
      <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl">
        Rides planned around real conditions.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-dim">
        RideIn started as a simple form that booked a ride and showed the weather at both ends of the trip. It has grown into a full
        booking platform for riders, drivers and administrators, built to feel as clear as it is fast.
      </p>

      <section className="mt-16" aria-labelledby="principles">
        <h2 id="principles" className="font-display text-2xl font-bold">What we believe</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="border-t border-line pt-4">
              <dt className="font-semibold">{p.title}</dt>
              <dd className="mt-2 text-dim">{p.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card mt-16" aria-labelledby="built">
        <h2 id="built" className="font-display text-2xl font-bold">A frontend showcase</h2>
        <p className="mt-3 max-w-2xl text-dim">
          RideIn is a portfolio project. There is no live fleet: drivers, payments and ride data are simulated in the browser so every
          screen and state can be explored without a backend.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {STACK.map((s) => (
            <li key={s} className="rounded-full border border-line bg-raised px-3 py-1 text-sm">{s}</li>
          ))}
        </ul>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/customer/book" className="btn-primary">Book a ride</Link>
        <Link href="/safety" className="btn-ghost">How we think about safety</Link>
      </div>
    </div>
  );
}
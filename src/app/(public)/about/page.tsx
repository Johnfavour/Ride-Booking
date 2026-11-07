import type { Metadata } from "next";
import Link from "next/link";
import { RoleLink } from '@/components/auth/RoleLink';

export const metadata: Metadata = {
  title: "About",
  description: "Why RideIn exists and what it is built with.",
};

const PRINCIPLES = [
  {
    title: "Clear prices",
    body: "Every charge is itemised and shown before you commit. No surprises at the end of the trip.",
  },
  {
    title: "Plan around conditions",
    body: "A ride is easier when you know it will rain. We surface the forecast for the time you actually travel.",
  },
  {
    title: "Usable by everyone",
    body: "Keyboard navigation, readable contrast and clear error messages are part of the product, not extras.",
  },
];

const FEATURES = [
  {
    title: "Upfront Fare Estimates",
    description: "Know your estimated ride cost before you book.",
  },
  {
    title: "Smarter Pickup Planning",
    description: "Get a forecast of your pickup time to plan ahead.",
  },
  {
    title: "Effortless Booking",
    description:
      "Choose your route and ride options through a simple interface.",
  },
  {
    title: "Journey at a Glance",
    description: "Keep your ride details organized in one place.",
  },
];

export default function AboutPage() {
  return (
    <div className="page py-12 lg:py-20">
      <p className="eyebrow">About RideIn</p>
      <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl">
        Rides planned around real conditions.
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-dim">
        RideIn started as a simple form that booked a ride and showed the
        weather at both ends of the trip. It has grown into a full booking
        platform for riders, drivers and administrators, built to feel as clear
        as it is fast.
      </p>

      <section className="mt-16" aria-labelledby="principles">
        <h2 id="principles" className="font-display text-2xl font-bold">
          What we believe
        </h2>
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
        <h2 id="built" className="font-display text-2xl font-bold">
          Designed around your journey{" "}
        </h2>
        <p className="mt-3 max-w-2xl text-dim">
          RideIn brings convenience and clarity to ride booking. From estimating
          fares to planning pickup times, every detail is designed to help you
          make informed decisions and move with confidence.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-line bg-raised p-5 transition-colors hover:border-signal/50"
            >
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-dim">
                {feature.description}{" "}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <RoleLink role="rider" className="btn-primary">
          Book a ride
        </RoleLink>
        <Link href="/safety" className="btn-ghost">
          How we think about safety
        </Link>
      </div>
    </div>
  );
}

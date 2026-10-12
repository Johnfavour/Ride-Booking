import Link from 'next/link';

const COLUMNS = [
  { title: 'Riders', links: [{ href: '/customer/book', label: 'Book a ride' }, { href: '/customer/rides', label: 'My rides' }] },
  { title: 'Drivers', links: [{ href: '/driver/dashboard', label: 'Drive with RideIn' }] },
  { title: 'Company', links: [{ href: '/about', label: 'About' }, { href: '/safety', label: 'Safety' }, { href: '/help', label: 'Help' }] },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-2xl font-extrabold">Ride<span className="text-signal">In</span></p>
          <p className="mt-3 max-w-xs text-dim">Rides with upfront fares and a forecast for your pickup time.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="font-semibold">{c.title}</p>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="text-dim hover:text-mist">{l.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="page py-5 text-sm text-dim">
          © {new Date().getFullYear()} RideIn. Your journey made simpler with seamless ride booking and upfront fare estimates.
        </p>
      </div>
    </footer>
  );
}

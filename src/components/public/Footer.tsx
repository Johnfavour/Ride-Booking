import Link from 'next/link';
import { RoleLink } from '@/components/auth/RoleLink';

const link = 'text-dim hover:text-mist';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <p className="font-display text-2xl font-extrabold">Ride<span className="text-signal">In</span></p>
          <p className="mt-3 max-w-xs text-dim">Rides with upfront fares and a forecast for your pickup time.</p>
        </div>

        <nav aria-label="Riders">
          <p className="font-semibold">Riders</p>
          <ul className="mt-3 space-y-2">
            <li><RoleLink role="rider" className={link}>Book a ride</RoleLink></li>
            <li><Link href="/customer/rides" className={link}>My rides</Link></li>
          </ul>
        </nav>

        <nav aria-label="Drivers">
          <p className="font-semibold">Drivers</p>
          <ul className="mt-3 space-y-2">
            <li><RoleLink role="driver" className={link}>Drive with RideIn</RoleLink></li>
          </ul>
        </nav>

        <nav aria-label="Account">
          <p className="font-semibold">Account</p>
          <ul className="mt-3 space-y-2">
            <li><Link href="/signin" className={link}>Sign in</Link></li>
            <li><Link href="/signup" className={link}>Create account</Link></li>
          </ul>
        </nav>

        <nav aria-label="Company">
          <p className="font-semibold">Company</p>
          <ul className="mt-3 space-y-2">
            <li><Link href="/about" className={link}>About</Link></li>
            <li><Link href="/safety" className={link}>Safety</Link></li>
            <li><Link href="/help" className={link}>Help</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="page py-5 text-sm text-dim">
          © {new Date().getFullYear()} RideIn. A frontend portfolio project: drivers, payments and rides are simulated.
        </p>
      </div>
    </footer>
  );
}
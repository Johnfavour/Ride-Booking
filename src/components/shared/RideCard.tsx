import Link from 'next/link';
import { formatNaira, formatWhen } from '@/lib/format';
import { displayStatus } from '@/lib/status';
import type { Booking, DisplayStatus } from '@/types/booking';

const BADGE: Record<DisplayStatus, string> = {
  upcoming: 'bg-signal/15 text-signal',
  completed: 'bg-ok/15 text-ok',
  cancelled: 'bg-danger/15 text-danger',
};

interface Props {
  booking: Booking;
  onCancel?: () => void;
  onDelete?: () => void;
}

export function RideCard({ booking: b, onCancel, onDelete }: Props) {
  const status = displayStatus(b);
  const btn = 'btn-ghost px-4 py-1.5 text-sm';

  return (
    <li className="rounded-xl border border-line bg-raised/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{b.pickup.label} <span className="text-dim">to</span> {b.destination.label}</p>
          <p className="text-sm text-dim">
            {formatWhen(b.date, b.time)} · {b.distanceKm} km · {b.passengers} {b.passengers === 1 ? 'passenger' : 'passengers'}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-bold">{formatNaira(b.fare)}</p>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGE[status]}`}>{status}</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {status === 'upcoming' ? (
          <>
            <Link href={`/customer/tracking/${b.id}`} className={btn}>Track</Link>
            <Link href={`/customer/book/${b.id}`} className={btn}>Edit</Link>
            {onCancel && <button type="button" className={`${btn} text-danger`} onClick={onCancel}>Cancel ride</button>}
          </>
        ) : (
          <>
            <Link href={`/customer/book?rebook=${b.id}`} className={btn}>Book again</Link>
            {onDelete && <button type="button" className={`${btn} text-danger`} onClick={onDelete}>Delete</button>}
          </>
        )}
      </div>
    </li>
  );
}

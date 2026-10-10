import type { Booking, DisplayStatus } from '@/types/booking';
import { toDate } from './datetime';

/** "Completed" is derived: a scheduled ride whose time has passed. */
export function displayStatus(b: Booking, now = Date.now()): DisplayStatus {
  if (b.status === 'cancelled') return 'cancelled';
  return toDate(b.date, b.time).getTime() < now ? 'completed' : 'upcoming';
}

import type { PaymentMethod } from '@/types/account';
import { toDate, toISODate } from './datetime';

export const formatNaira = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

export const shortLabel = (name: string) => name.split(',').slice(0, 2).join(',').trim();

export const formatWhen = (date: string, time: string) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
    toDate(date, time),
  );

function relative(diffMin: number): string {
  const abs = Math.abs(diffMin);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (abs < 60) return rtf.format(diffMin, 'minute');
  if (abs < 60 * 24) return rtf.format(Math.round(diffMin / 60), 'hour');
  return rtf.format(Math.round(diffMin / 1440), 'day');
}

export const formatRelative = (date: string, time: string, now = Date.now()) =>
  relative(Math.round((toDate(date, time).getTime() - now) / 60000));

export const timeAgo = (iso: string, now = Date.now()) =>
  relative(Math.round((new Date(iso).getTime() - now) / 60000));

/** "Today", "Tomorrow" or a long date, for grouping rides. */
export function dayLabel(date: string, now = new Date()): string {
  if (date === toISODate(now)) return 'Today';
  if (date === toISODate(new Date(now.getTime() + 86400000))) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${date}T00:00`));
}

export const paymentLabel = (m: PaymentMethod) => (m.kind === 'cash' ? 'Cash' : `${m.brand} ending ${m.last4}`);

export const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'R';

export const formatClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** For plain YYYY-MM-DD strings (avoids the UTC shift of `new Date('2026-10-14')`). */
export const formatDay = (ymd: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${ymd}T00:00`));

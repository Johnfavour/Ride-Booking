'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { timeAgo } from '@/lib/format';
import { useAccount } from '@/store/useAccount';
import type { NotificationKind } from '@/types/account';

const KIND: Record<NotificationKind, { label: string; style: string }> = {
  ride: { label: 'Ride', style: 'bg-signal/15 text-signal' },
  weather: { label: 'Weather', style: 'bg-sky-400/15 text-sky-300' },
  payment: { label: 'Payment', style: 'bg-ok/15 text-ok' },
  system: { label: 'RideIn', style: 'bg-raised text-dim' },
};

export function NotificationsView() {
  const loaded = useAccount((s) => s.loaded);
  const items = useAccount((s) => s.notifications);
  const markRead = useAccount((s) => s.markRead);
  const markAllRead = useAccount((s) => s.markAllRead);
  const clear = useAccount((s) => s.clearNotifications);
  const unread = items.filter((n) => !n.read).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        description={loaded ? (unread ? `${unread} unread` : 'You’re all caught up.') : undefined}
        action={
          items.length > 0 && (
            <div className="flex gap-2">
              <button type="button" className="btn-ghost py-2 text-sm" onClick={markAllRead} disabled={unread === 0}>Mark all read</button>
              <button type="button" className="btn-ghost py-2 text-sm text-danger" onClick={clear}>Clear all</button>
            </div>
          )
        }
      />

      {!loaded ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading notifications"><div className="skeleton h-20" /><div className="skeleton h-20" /></div>
      ) : items.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-dim">No notifications yet. Ride updates and weather alerts will appear here.</p>
          <p className="mt-2 text-sm text-dim">You can choose what you receive in <Link href="/customer/settings" className="text-signal underline">Settings</Link>.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => (
            <li key={n.id} className={`rounded-xl border p-4 ${n.read ? 'border-line bg-panel/60' : 'border-signal/50 bg-raised'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${KIND[n.kind].style}`}>{KIND[n.kind].label}</span>
                    <span className="font-semibold">{n.title}</span>
                    {!n.read && <span className="sr-only">(unread)</span>}
                  </p>
                  <p className="mt-1 text-dim">{n.body}</p>
                </div>
                <div className="flex items-center gap-3 text-sm text-dim">
                  <time dateTime={n.createdAt}>{timeAgo(n.createdAt)}</time>
                  {!n.read && (
                    <button type="button" className="font-medium text-signal hover:underline" onClick={() => markRead(n.id)}>
                      Mark read<span className="sr-only">: {n.title}</span>
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { RideCard } from '@/components/shared/RideCard';
import { toDate } from '@/lib/datetime';
import { displayStatus } from '@/lib/status';
import { useBookings } from '@/store/useBookings';
import { useRideActions } from './useRideActions';

type Tab = 'all' | 'completed' | 'cancelled';
const TABS: { key: Tab; label: string; empty: string }[] = [
  { key: 'all', label: 'All', empty: 'You have not booked any rides yet.' },
  { key: 'completed', label: 'Completed', empty: 'Finished rides will appear here.' },
  { key: 'cancelled', label: 'Cancelled', empty: 'You have not cancelled any rides.' },
];

export function MyRidesView() {
  const { bookings, loaded } = useBookings();
  const { askCancel, del, dialog } = useRideActions();
  const [tab, setTab] = useState<Tab>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: bookings.length, completed: 0, cancelled: 0 };
    bookings.forEach((b) => {
      const s = displayStatus(b);
      if (s !== 'upcoming') c[s]++;
    });
    return c;
  }, [bookings]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => tab === 'all' || displayStatus(b) === tab)
      .filter((b) => !q || `${b.pickup.label} ${b.destination.label}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const d = toDate(b.date, b.time).getTime() - toDate(a.date, a.time).getTime();
        return sort === 'newest' ? d : -d;
      });
  }, [bookings, tab, search, sort]);

  return (
    <>
      <PageHeader title="My rides" description="Your full ride history." action={<Link href="/customer/book" className="btn-primary py-2">New booking</Link>} />
      <div className="card">
        <div role="tablist" aria-label="Ride status" className="mb-4 flex gap-1 border-b border-line">
          {TABS.map((t) => (
            <button key={t.key} role="tab" id={`tab-${t.key}`} aria-selected={tab === t.key} aria-controls="rides-panel" onClick={() => setTab(t.key)}
              className={`-mb-px border-b-2 px-4 py-2.5 font-medium ${tab === t.key ? 'border-signal text-signal' : 'border-transparent text-dim hover:text-mist'}`}>
              {t.label} <span className="text-sm opacity-70">{counts[t.key]}</span>
            </button>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <input type="search" aria-label="Search rides by place" placeholder="Search by place" className="field-input min-w-0 flex-1"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Sort rides" className="field-input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <div id="rides-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {!loaded ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading rides">
              <div className="skeleton h-28" /><div className="skeleton h-28" />
            </div>
          ) : visible.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-dim">{search ? 'No rides match your search.' : TABS.find((t) => t.key === tab)!.empty}</p>
              {tab === 'all' && !search && <Link href="/customer/book" className="btn-primary mt-4">Book a ride</Link>}
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((b) => (
                <RideCard key={b.id} booking={b} onCancel={() => askCancel(b)} onDelete={() => void del(b)} />
              ))}
            </ul>
          )}
        </div>
      </div>
      {dialog}
    </>
  );
}

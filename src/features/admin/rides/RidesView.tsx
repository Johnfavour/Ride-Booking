'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { TableWrap, Td, Th } from '@/components/admin/table';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { TIERS } from '@/lib/fare';
import { formatDateTime, formatNaira } from '@/lib/format';
import { inRange, rangeDays } from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';
import type { AdminRide, RideStatus } from '@/types/admin';

const PAGE = 12;
const STATUSES: ('all' | RideStatus)[] = ['all', 'in_progress', 'scheduled', 'completed', 'cancelled'];
const PERIODS = [{ v: 'all', l: 'All time' }, { v: '90', l: 'Last 90 days' }, { v: '30', l: 'Last 30 days' }, { v: '7', l: 'Last 7 days' }];
const cancellable = (r: AdminRide) => r.status === 'scheduled' || r.status === 'in_progress';

export function RidesView() {
  const loaded = useAdmin((s) => s.loaded);
  const rides = useAdmin((s) => s.rides);
  const users = useAdmin((s) => s.users);
  const drivers = useAdmin((s) => s.drivers);
  const cancelRide = useAdmin((s) => s.cancelRide);

  const [status, setStatus] = useState<'all' | RideStatus>('all');
  const [period, setPeriod] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'fare'>('newest');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<AdminRide | null>(null);

  const userName = useMemo(() => new Map(users.map((u) => [u.id, u.name])), [users]);
  const driverName = useMemo(() => new Map(drivers.map((d) => [d.id, d.name])), [drivers]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Past periods only look backwards, so upcoming rides stay visible under "All time".
    const range = period === 'all' ? null : rangeDays(Number(period), new Date());
    return rides
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => !range || inRange(r.at, range))
      .filter((r) => !q || `${r.id} ${userName.get(r.userId) ?? ''} ${r.driverId ? driverName.get(r.driverId) ?? '' : ''} ${r.pickup} ${r.destination}`.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'fare' ? b.fare - a.fare : b.at.localeCompare(a.at)));
  }, [rides, status, period, search, sort, userName, driverName]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const selected = rides.find((r) => r.id === selectedId) ?? null;
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <>
      <PageHeader title="Rides" description="Every ride on the platform, past, live and upcoming." />

      <div className="card">
        <div className="mb-5 flex flex-wrap gap-3">
          <input type="search" aria-label="Search rides" placeholder="Search ID, rider, driver or place" className="field-input min-w-0 flex-1"
            value={search} onChange={(e) => reset(setSearch)(e.target.value)} />
          <select aria-label="Filter by status" className="field-input w-auto" value={status} onChange={(e) => reset(setStatus)(e.target.value as typeof status)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s.replace('_', ' ')}</option>)}
          </select>
          <select aria-label="Filter by period" className="field-input w-auto" value={period} onChange={(e) => reset(setPeriod)(e.target.value)}>
            {PERIODS.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}
          </select>
          <select aria-label="Sort rides" className="field-input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="newest">Newest first</option><option value="fare">Highest fare</option>
          </select>
        </div>

        {!loaded ? (
          <div className="skeleton h-72" aria-busy="true" />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-dim">No rides match your filters.</p>
        ) : (
          <>
            <TableWrap label="Rides">
              <thead>
                <tr><Th>Ride</Th><Th>When</Th><Th>Rider</Th><Th>Driver</Th><Th>Route</Th><Th right>Fare</Th><Th>Status</Th><Th right>Actions</Th></tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <Td><button type="button" onClick={() => setSelectedId(r.id)} className="font-medium text-signal hover:underline">{r.id}</button></Td>
                    <Td className="whitespace-nowrap">{formatDateTime(r.at)}</Td>
                    <Td>{userName.get(r.userId) ?? '—'}</Td>
                    <Td>{r.driverId ? driverName.get(r.driverId) ?? '—' : <span className="text-dim">Unassigned</span>}</Td>
                    <Td className="max-w-[16rem]"><span className="block truncate">{r.pickup} to {r.destination}</span></Td>
                    <Td right>{formatNaira(r.fare)}</Td>
                    <Td><StatusBadge status={r.status} /></Td>
                    <Td right>
                      {cancellable(r) ? (
                        <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => setToCancel(r)}>Cancel<span className="sr-only"> ride {r.id}</span></button>
                      ) : <span className="text-dim">—</span>}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
            <Pagination page={current} pageSize={PAGE} total={rows.length} onPage={setPage} />
          </>
        )}
      </div>

      <Modal open={!!selected} title={selected ? `Ride ${selected.id}` : 'Ride'} onClose={() => setSelectedId(null)}>
        {selected && (
          <div className="space-y-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-dim">Status</dt><dd><StatusBadge status={selected.status} /></dd></div>
              <div><dt className="text-dim">When</dt><dd className="font-medium">{formatDateTime(selected.at)}</dd></div>
              <div><dt className="text-dim">Rider</dt><dd className="font-medium">{userName.get(selected.userId) ?? '—'}</dd></div>
              <div><dt className="text-dim">Driver</dt><dd className="font-medium">{selected.driverId ? driverName.get(selected.driverId) : 'Unassigned'}</dd></div>
              <div><dt className="text-dim">Pickup</dt><dd className="font-medium">{selected.pickup}</dd></div>
              <div><dt className="text-dim">Destination</dt><dd className="font-medium">{selected.destination}</dd></div>
              <div><dt className="text-dim">Ride type</dt><dd className="font-medium">{TIERS[selected.tier].label} · {selected.distanceKm} km</dd></div>
              <div><dt className="text-dim">Payment</dt><dd className="font-medium capitalize">{selected.method}</dd></div>
              {selected.rating && <div><dt className="text-dim">Rider’s rating</dt><dd className="font-medium">{selected.rating} ★</dd></div>}
            </dl>
            <dl className="space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-dim">Fare</dt><dd>{formatNaira(selected.fare)}</dd></div>
              <div className="flex justify-between"><dt className="text-dim">Platform commission</dt><dd>{formatNaira(selected.commission)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Driver’s share</dt><dd>{formatNaira(selected.fare - selected.commission)}</dd></div>
            </dl>
            {cancellable(selected) && (
              <button type="button" className="btn-danger" onClick={() => { setToCancel(selected); setSelectedId(null); }}>Cancel this ride</button>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toCancel}
        title={`Cancel ride ${toCancel?.id ?? ''}?`}
        body="The rider and driver are told it was cancelled by support, and any held card payment is released."
        confirmLabel="Cancel ride"
        cancelLabel="Keep ride"
        onConfirm={() => { if (toCancel) { cancelRide(toCancel.id); toast.info(`Ride ${toCancel.id} cancelled`); } setToCancel(null); }}
        onClose={() => setToCancel(null)}
      />
    </>
  );
}

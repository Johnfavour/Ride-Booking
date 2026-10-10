'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/components/admin/Modal';
import { Pagination } from '@/components/admin/Pagination';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { TableWrap, Td, Th } from '@/components/admin/table';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDate, formatDateTime, formatNaira } from '@/lib/format';
import { userStats } from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';
import type { AdminUser, UserStatus } from '@/types/admin';

const PAGE = 10;

export function UsersView() {
  const loaded = useAdmin((s) => s.loaded);
  const users = useAdmin((s) => s.users);
  const rides = useAdmin((s) => s.rides);
  const setStatus = useAdmin((s) => s.setUserStatus);

  const [search, setSearch] = useState('');
  const [status, setFilter] = useState<'all' | UserStatus>('all');
  const [sort, setSort] = useState<'newest' | 'rides' | 'spent'>('newest');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toSuspend, setToSuspend] = useState<AdminUser | null>(null);

  const stats = useMemo(() => userStats(rides), [rides]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const get = (id: string) => stats.get(id) ?? { rides: 0, spent: 0 };
    return users
      .filter((u) => status === 'all' || u.status === status)
      .filter((u) => !q || `${u.name} ${u.email} ${u.phone} ${u.id}`.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === 'rides' ? get(b.id).rides - get(a.id).rides : sort === 'spent' ? get(b.id).spent - get(a.id).spent : b.joinedAt.localeCompare(a.joinedAt),
      );
  }, [users, stats, search, status, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const selected = users.find((u) => u.id === selectedId) ?? null;

  const reactivate = (u: AdminUser) => { setStatus(u.id, 'active'); toast.success(`${u.name} reactivated`); };

  return (
    <>
      <PageHeader title="Users" description="Riders on the platform." />

      <div className="card">
        <div className="mb-5 flex flex-wrap gap-3">
          <input type="search" aria-label="Search users" placeholder="Search name, email, phone or ID" className="field-input min-w-0 flex-1"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select aria-label="Filter by status" className="field-input w-auto" value={status} onChange={(e) => { setFilter(e.target.value as typeof status); setPage(1); }}>
            <option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option>
          </select>
          <select aria-label="Sort users" className="field-input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="newest">Newest first</option><option value="rides">Most rides</option><option value="spent">Highest spend</option>
          </select>
        </div>

        {!loaded ? (
          <div className="skeleton h-72" aria-busy="true" />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-dim">No users match your filters.</p>
        ) : (
          <>
            <TableWrap label="Users">
              <thead>
                <tr><Th>Rider</Th><Th>Phone</Th><Th>Joined</Th><Th right>Rides</Th><Th right>Spent</Th><Th>Status</Th><Th right>Actions</Th></tr>
              </thead>
              <tbody>
                {visible.map((u) => {
                  const s = stats.get(u.id) ?? { rides: 0, spent: 0 };
                  return (
                    <tr key={u.id}>
                      <Td>
                        <button type="button" onClick={() => setSelectedId(u.id)} className="text-left font-medium text-signal hover:underline">{u.name}</button>
                        <span className="block text-xs text-dim">{u.email}</span>
                      </Td>
                      <Td className="whitespace-nowrap">{u.phone}</Td>
                      <Td className="whitespace-nowrap">{formatDate(u.joinedAt)}</Td>
                      <Td right>{s.rides}</Td>
                      <Td right>{formatNaira(s.spent)}</Td>
                      <Td><StatusBadge status={u.status} /></Td>
                      <Td right>
                        {u.status === 'active' ? (
                          <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => setToSuspend(u)}>Suspend<span className="sr-only"> {u.name}</span></button>
                        ) : (
                          <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => reactivate(u)}>Reactivate<span className="sr-only"> {u.name}</span></button>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
            <Pagination page={current} pageSize={PAGE} total={rows.length} onPage={setPage} />
          </>
        )}
      </div>

      <Modal open={!!selected} title={selected?.name ?? 'Rider'} onClose={() => setSelectedId(null)}>
        {selected && <UserDetail user={selected} />}
      </Modal>

      <ConfirmDialog
        open={!!toSuspend}
        title={`Suspend ${toSuspend?.name ?? 'this rider'}?`}
        body="They won’t be able to book rides until you reactivate them. Their ride history is kept."
        confirmLabel="Suspend"
        cancelLabel="Cancel"
        onConfirm={() => { if (toSuspend) { setStatus(toSuspend.id, 'suspended'); toast.info(`${toSuspend.name} suspended`); } setToSuspend(null); }}
        onClose={() => setToSuspend(null)}
      />
    </>
  );
}

function UserDetail({ user }: { user: AdminUser }) {
  const rides = useAdmin((s) => s.rides);
  const mine = rides.filter((r) => r.userId === user.id);
  const done = mine.filter((r) => r.status === 'completed');

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-dim">User ID</dt><dd className="font-medium">{user.id}</dd></div>
        <div><dt className="text-dim">Status</dt><dd><StatusBadge status={user.status} /></dd></div>
        <div><dt className="text-dim">Email</dt><dd className="font-medium">{user.email}</dd></div>
        <div><dt className="text-dim">Phone</dt><dd className="font-medium">{user.phone}</dd></div>
        <div><dt className="text-dim">City</dt><dd className="font-medium">{user.city}</dd></div>
        <div><dt className="text-dim">Joined</dt><dd className="font-medium">{formatDate(user.joinedAt)}</dd></div>
        <div><dt className="text-dim">Completed rides</dt><dd className="font-medium">{done.length}</dd></div>
        <div><dt className="text-dim">Total spent</dt><dd className="font-medium">{formatNaira(done.reduce((n, r) => n + r.fare, 0))}</dd></div>
      </dl>

      <section aria-labelledby="user-rides">
        <h3 id="user-rides" className="font-display text-base font-bold">Recent rides</h3>
        {mine.length === 0 ? (
          <p className="mt-2 text-dim">No rides yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {mine.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0"><span className="block truncate">{r.pickup} to {r.destination}</span><span className="text-dim">{formatDateTime(r.at)}</span></span>
                <span className="shrink-0 text-right"><span className="block">{formatNaira(r.fare)}</span><StatusBadge status={r.status} /></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

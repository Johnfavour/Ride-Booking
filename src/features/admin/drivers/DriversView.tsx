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
import { formatDate, formatNaira } from '@/lib/format';
import { docsNeedingAttention, driverStats } from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';
import type { AdminDriver, DriverStatus } from '@/types/admin';

const PAGE = 10;
const TABS: { key: 'all' | DriverStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'active', label: 'Active' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'rejected', label: 'Rejected' },
];

type Pending = { driver: AdminDriver; status: DriverStatus; title: string; body: string; confirm: string; done: string };

export function DriversView() {
  const loaded = useAdmin((s) => s.loaded);
  const drivers = useAdmin((s) => s.drivers);
  const rides = useAdmin((s) => s.rides);
  const setStatus = useAdmin((s) => s.setDriverStatus);

  const [tab, setTab] = useState<'all' | DriverStatus>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const stats = useMemo(() => driverStats(rides), [rides]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: drivers.length, pending: 0, active: 0, suspended: 0, rejected: 0 };
    drivers.forEach((d) => c[d.status]++);
    return c;
  }, [drivers]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers
      .filter((d) => tab === 'all' || d.status === tab)
      .filter((d) => !q || `${d.name} ${d.email} ${d.plate} ${d.vehicle} ${d.id}`.toLowerCase().includes(q))
      // Applications waiting for a decision come first, then the busiest drivers.
      .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || (stats.get(b.id)?.trips ?? 0) - (stats.get(a.id)?.trips ?? 0));
  }, [drivers, tab, search, stats]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);
  const selected = drivers.find((d) => d.id === selectedId) ?? null;

  const act = (driver: AdminDriver, status: DriverStatus, toastMsg: string) => { setStatus(driver.id, status); toast.success(toastMsg); };
  const ask = (driver: AdminDriver, status: DriverStatus, title: string, body: string, confirm: string, done: string) => setPending({ driver, status, title, body, confirm, done });

  return (
    <>
      <PageHeader title="Drivers" description="Approve applications and manage the driver community." />

      <div className="card">
        <div role="tablist" aria-label="Driver status" className="mb-4 flex flex-wrap gap-1 border-b border-line">
          {TABS.map((t) => (
            <button key={t.key} role="tab" id={`dtab-${t.key}`} aria-selected={tab === t.key} aria-controls="drivers-panel"
              onClick={() => { setTab(t.key); setPage(1); }}
              className={`-mb-px border-b-2 px-4 py-2.5 font-medium ${tab === t.key ? 'border-signal text-signal' : 'border-transparent text-dim hover:text-mist'}`}>
              {t.label} <span className="text-sm opacity-70">{counts[t.key]}</span>
            </button>
          ))}
        </div>

        <input type="search" aria-label="Search drivers" placeholder="Search name, plate, vehicle or ID" className="field-input mb-5"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

        <div id="drivers-panel" role="tabpanel" aria-labelledby={`dtab-${tab}`}>
          {!loaded ? (
            <div className="skeleton h-72" aria-busy="true" />
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-dim">No drivers match.</p>
          ) : (
            <>
              <TableWrap label="Drivers">
                <thead>
                  <tr><Th>Driver</Th><Th>Vehicle</Th><Th right>Rating</Th><Th right>Trips</Th><Th right>Earned</Th><Th>Documents</Th><Th>Status</Th><Th right>Actions</Th></tr>
                </thead>
                <tbody>
                  {visible.map((d) => {
                    const s = stats.get(d.id);
                    const attn = docsNeedingAttention(d);
                    return (
                      <tr key={d.id}>
                        <Td>
                          <button type="button" onClick={() => setSelectedId(d.id)} className="text-left font-medium text-signal hover:underline">{d.name}</button>
                          <span className="block text-xs text-dim">{d.id}</span>
                        </Td>
                        <Td><span className="block">{d.vehicle}</span><span className="text-xs text-dim">{d.plate}</span></Td>
                        <Td right>{s?.rating ? `${s.rating.toFixed(2)} ★` : '—'}</Td>
                        <Td right>{s?.trips ?? 0}</Td>
                        <Td right>{formatNaira(s?.earnings ?? 0)}</Td>
                        <Td>{attn === 0 ? <span className="text-ok">All verified</span> : <span className="text-signal">{attn} to review</span>}</Td>
                        <Td><StatusBadge status={d.status} /></Td>
                        <Td right className="whitespace-nowrap">
                          {d.status === 'pending' && (
                            <>
                              <button type="button" className="btn-primary mr-2 px-3 py-1 text-sm" onClick={() => act(d, 'active', `${d.name} approved`)}>Approve<span className="sr-only"> {d.name}</span></button>
                              <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => ask(d, 'rejected', `Reject ${d.name}?`, 'The application will be closed. They can be approved again later.', 'Reject', `${d.name} rejected`)}>Reject<span className="sr-only"> {d.name}</span></button>
                            </>
                          )}
                          {d.status === 'active' && (
                            <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => ask(d, 'suspended', `Suspend ${d.name}?`, 'They will stop receiving ride requests until reactivated.', 'Suspend', `${d.name} suspended`)}>Suspend<span className="sr-only"> {d.name}</span></button>
                          )}
                          {(d.status === 'suspended' || d.status === 'rejected') && (
                            <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => act(d, 'active', `${d.name} is active again`)}>{d.status === 'rejected' ? 'Approve' : 'Reactivate'}<span className="sr-only"> {d.name}</span></button>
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
      </div>

      <Modal open={!!selected} title={selected?.name ?? 'Driver'} onClose={() => setSelectedId(null)}>
        {selected && <DriverDetail driver={selected} />}
      </Modal>

      <ConfirmDialog
        open={!!pending}
        title={pending?.title ?? ''}
        body={pending?.body ?? ''}
        confirmLabel={pending?.confirm ?? 'Confirm'}
        cancelLabel="Cancel"
        onConfirm={() => { if (pending) act(pending.driver, pending.status, pending.done); setPending(null); }}
        onClose={() => setPending(null)}
      />
    </>
  );
}

function DriverDetail({ driver }: { driver: AdminDriver }) {
  const rides = useAdmin((s) => s.rides);
  const s = driverStats(rides).get(driver.id);
  const docs: [string, keyof AdminDriver['documents']][] = [['Driver’s licence', 'licence'], ['Vehicle registration', 'registration'], ['Vehicle insurance', 'insurance']];

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-dim">Driver ID</dt><dd className="font-medium">{driver.id}</dd></div>
        <div><dt className="text-dim">Status</dt><dd><StatusBadge status={driver.status} /></dd></div>
        <div><dt className="text-dim">Email</dt><dd className="font-medium">{driver.email}</dd></div>
        <div><dt className="text-dim">Phone</dt><dd className="font-medium">{driver.phone}</dd></div>
        <div><dt className="text-dim">Vehicle</dt><dd className="font-medium">{driver.vehicle} · {driver.plate}</dd></div>
        <div><dt className="text-dim">Joined</dt><dd className="font-medium">{formatDate(driver.joinedAt)}</dd></div>
        <div><dt className="text-dim">Ride types</dt><dd className="font-medium">{driver.tiers.map((t) => TIERS[t].label).join(', ')}</dd></div>
        <div><dt className="text-dim">Trips · earned · rating</dt><dd className="font-medium">{s?.trips ?? 0} · {formatNaira(s?.earnings ?? 0)} · {s?.rating ? s.rating.toFixed(2) : '—'}</dd></div>
      </dl>

      <section aria-labelledby="driver-docs">
        <h3 id="driver-docs" className="font-display text-base font-bold">Documents</h3>
        <ul className="mt-2 divide-y divide-line text-sm">
          {docs.map(([label, key]) => (
            <li key={key} className="flex items-center justify-between gap-3 py-2.5">
              <span>{label}</span>
              <StatusBadge status={driver.documents[key]} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

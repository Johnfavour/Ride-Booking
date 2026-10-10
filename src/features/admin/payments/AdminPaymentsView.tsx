'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Pagination } from '@/components/admin/Pagination';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { TableWrap, Td, Th } from '@/components/admin/table';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDateTime, formatNaira } from '@/lib/format';
import { paymentTotals } from '@/lib/reports';
import { useAdmin } from '@/store/useAdmin';
import type { AdminPayment, PaymentStatus } from '@/types/admin';

const PAGE = 12;
const STATUSES: ('all' | PaymentStatus)[] = ['all', 'paid', 'pending', 'failed', 'refunded'];

export function AdminPaymentsView() {
  const loaded = useAdmin((s) => s.loaded);
  const payments = useAdmin((s) => s.payments);
  const users = useAdmin((s) => s.users);
  const refund = useAdmin((s) => s.refundPayment);
  const retry = useAdmin((s) => s.retryPayment);

  const [status, setStatus] = useState<'all' | PaymentStatus>('all');
  const [method, setMethod] = useState<'all' | 'cash' | 'card'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [toRefund, setToRefund] = useState<AdminPayment | null>(null);

  const userName = useMemo(() => new Map(users.map((u) => [u.id, u.name])), [users]);
  const totals = useMemo(() => paymentTotals(payments), [payments]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => status === 'all' || p.status === status)
      .filter((p) => method === 'all' || p.method === method)
      .filter((p) => !q || `${p.id} ${p.rideId} ${userName.get(p.userId) ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [payments, status, method, search, userName]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages);
  const visible = rows.slice((current - 1) * PAGE, current * PAGE);

  const tiles: [string, PaymentStatus][] = [['Collected', 'paid'], ['Pending', 'pending'], ['Refunded', 'refunded'], ['Failed', 'failed']];

  return (
    <>
      <PageHeader title="Payments" description="Money in, refunds, and anything that needs fixing." />

      <dl className="card mb-6 grid grid-cols-2 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line">
        {tiles.map(([label, key]) => (
          <div key={key} className="sm:px-5 sm:first:pl-0">
            <dt className="text-sm text-dim">{label}</dt>
            <dd className="font-display text-2xl font-extrabold">{formatNaira(totals.amounts[key])}</dd>
            <p className="text-xs text-dim">{totals.counts[key]} {totals.counts[key] === 1 ? 'payment' : 'payments'}</p>
          </div>
        ))}
      </dl>

      <div className="card">
        <div className="mb-5 flex flex-wrap gap-3">
          <input type="search" aria-label="Search payments" placeholder="Search payment, ride or rider" className="field-input min-w-0 flex-1"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select aria-label="Filter by status" className="field-input w-auto" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
            {STATUSES.map((s) => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>)}
          </select>
          <select aria-label="Filter by method" className="field-input w-auto" value={method} onChange={(e) => { setMethod(e.target.value as typeof method); setPage(1); }}>
            <option value="all">All methods</option><option value="card">Card</option><option value="cash">Cash</option>
          </select>
        </div>

        {!loaded ? (
          <div className="skeleton h-72" aria-busy="true" />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-dim">No payments match your filters.</p>
        ) : (
          <>
            <TableWrap label="Payments">
              <thead>
                <tr><Th>Payment</Th><Th>Ride</Th><Th>Rider</Th><Th right>Amount</Th><Th>Method</Th><Th>Status</Th><Th>Date</Th><Th right>Actions</Th></tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id}>
                    <Td className="font-medium">{p.id}</Td>
                    <Td>{p.rideId}</Td>
                    <Td>{userName.get(p.userId) ?? '—'}</Td>
                    <Td right>{formatNaira(p.amount)}</Td>
                    <Td className="capitalize">{p.method}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td className="whitespace-nowrap">{formatDateTime(p.at)}</Td>
                    <Td right>
                      {p.status === 'paid' && (
                        <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => setToRefund(p)}>Refund<span className="sr-only"> {p.id}</span></button>
                      )}
                      {p.status === 'failed' && (
                        <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => { retry(p.id); toast.success(`${p.id} collected`); }}>Retry<span className="sr-only"> {p.id}</span></button>
                      )}
                      {(p.status === 'pending' || p.status === 'refunded') && <span className="text-dim">—</span>}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
            <Pagination page={current} pageSize={PAGE} total={rows.length} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!toRefund}
        title={`Refund ${toRefund ? formatNaira(toRefund.amount) : ''}?`}
        body={toRefund ? `Payment ${toRefund.id} for ride ${toRefund.rideId} will be returned to the rider.` : ''}
        confirmLabel="Refund"
        cancelLabel="Cancel"
        onConfirm={() => { if (toRefund) { refund(toRefund.id); toast.info(`${toRefund.id} refunded`); } setToRefund(null); }}
        onClose={() => setToRefund(null)}
      />
    </>
  );
}

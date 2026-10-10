'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Modal } from '@/components/admin/Modal';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { TableWrap, Td, Th } from '@/components/admin/table';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { formatDay, formatNaira } from '@/lib/format';
import { discountLabel, promoState } from '@/lib/promotions';
import { useAdmin } from '@/store/useAdmin';
import type { Promotion } from '@/types/admin';
import { emptyPromo, PromotionForm } from './PromotionForm';

export function PromotionsView() {
  const loaded = useAdmin((s) => s.loaded);
  const promotions = useAdmin((s) => s.promotions);
  const save = useAdmin((s) => s.savePromotion);
  const togglePaused = useAdmin((s) => s.togglePromoPaused);
  const remove = useAdmin((s) => s.deletePromotion);

  // `editing` is a promotion, `null` means "create new", `undefined` means the form is closed.
  const [editing, setEditing] = useState<Promotion | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<Promotion | null>(null);

  const now = useMemo(() => new Date(), []);
  const open = editing !== undefined;

  return (
    <>
      <PageHeader
        title="Promotions"
        description="Discount codes riders can apply at checkout."
        action={<button type="button" className="btn-primary py-2" onClick={() => setEditing(null)}>New promotion</button>}
      />

      <div className="card">
        {!loaded ? (
          <div className="skeleton h-64" aria-busy="true" />
        ) : promotions.length === 0 ? (
          <p className="py-10 text-center text-dim">No promotions yet. Create one to get started.</p>
        ) : (
          <TableWrap label="Promotions">
            <thead>
              <tr><Th>Code</Th><Th>Discount</Th><Th>Usage</Th><Th>Runs</Th><Th>Status</Th><Th right>Actions</Th></tr>
            </thead>
            <tbody>
              {promotions.map((p) => {
                const state = promoState(p, now);
                const pct = Math.min(100, Math.round((p.used / p.maxUses) * 100));
                const locked = state === 'expired' || state === 'exhausted';
                return (
                  <tr key={p.id}>
                    <Td>
                      <span className="block font-semibold tracking-wide">{p.code}</span>
                      <span className="block text-xs text-dim">{p.description}</span>
                    </Td>
                    <Td className="whitespace-nowrap">
                      {discountLabel(p)}
                      {p.minFare > 0 && <span className="block text-xs text-dim">min. fare {formatNaira(p.minFare)}</span>}
                    </Td>
                    <Td className="min-w-[8rem]">
                      <span className="block text-xs text-dim">{p.used} of {p.maxUses}</span>
                      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-raised" role="img" aria-label={`${pct}% of uses taken`}>
                        <span className="block h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{formatDay(p.startsAt)}<br />to {formatDay(p.endsAt)}</Td>
                    <Td><StatusBadge status={state} /></Td>
                    <Td right className="whitespace-nowrap">
                      <button type="button" className="btn-ghost mr-2 px-3 py-1 text-sm" onClick={() => setEditing(p)}>Edit<span className="sr-only"> {p.code}</span></button>
                      {!locked && (
                        <button type="button" className="btn-ghost mr-2 px-3 py-1 text-sm" onClick={() => { togglePaused(p.id); toast.info(`${p.code} ${p.paused ? 'resumed' : 'paused'}`); }}>
                          {p.paused ? 'Resume' : 'Pause'}<span className="sr-only"> {p.code}</span>
                        </button>
                      )}
                      <button type="button" className="btn-ghost px-3 py-1 text-sm text-danger" onClick={() => setToDelete(p)}>Delete<span className="sr-only"> {p.code}</span></button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </div>

      <Modal open={open} title={editing ? `Edit ${editing.code}` : 'New promotion'} onClose={() => setEditing(undefined)}>
        {open && (
          <PromotionForm
            key={editing?.id ?? 'new'}
            editing={!!editing}
            initial={editing ? { code: editing.code, description: editing.description, type: editing.type, value: editing.value, minFare: editing.minFare, maxUses: editing.maxUses, startsAt: editing.startsAt, endsAt: editing.endsAt } : emptyPromo()}
            onCancel={() => setEditing(undefined)}
            onSubmit={(values) => {
              const result = save(values, editing?.id);
              if (!result.ok) return result.error;
              toast.success(editing ? `${values.code} updated` : `${values.code} created`);
              setEditing(undefined);
              return null;
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete ${toDelete?.code ?? 'promotion'}?`}
        body="Riders will no longer be able to use this code. Past rides keep their discount."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onConfirm={() => { if (toDelete) { remove(toDelete.id); toast.info(`${toDelete.code} deleted`); } setToDelete(null); }}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

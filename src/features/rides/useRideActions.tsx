'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { formatWhen } from '@/lib/format';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';
import type { Booking } from '@/types/booking';

/** Cancel (with confirmation) and delete (with undo), shared by My rides and Scheduled rides. */
export function useRideActions() {
  const cancel = useBookings((s) => s.cancel);
  const remove = useBookings((s) => s.remove);
  const restore = useBookings((s) => s.restore);
  const notify = useAccount((s) => s.notify);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const confirmCancel = async () => {
    if (!toCancel) return;
    const b = toCancel;
    setToCancel(null);
    try {
      await cancel(b.id);
      notify({ kind: 'ride', title: 'Ride cancelled', body: `${b.pickup.label} to ${b.destination.label}, ${formatWhen(b.date, b.time)}.` });
      toast.info('Ride cancelled');
    } catch {
      toast.error('Could not cancel the ride. It has been restored.');
    }
  };

  const del = async (b: Booking) => {
    try {
      const removed = await remove(b.id);
      toast(({ closeToast }) => (
        <span>
          Ride deleted{' '}
          <button className="ml-2 font-semibold text-signal underline" onClick={() => { if (removed) void restore(removed); closeToast?.(); }}>
            Undo
          </button>
        </span>
      ), { autoClose: 6000 });
    } catch {
      toast.error('Could not delete the ride. Try again.');
    }
  };

  const dialog = (
    <ConfirmDialog
      open={!!toCancel}
      title="Cancel this ride?"
      confirmLabel="Cancel ride"
      cancelLabel="Keep ride"
      body={toCancel ? `${toCancel.pickup.label} to ${toCancel.destination.label}, ${formatWhen(toCancel.date, toCancel.time)}.` : ''}
      onConfirm={() => void confirmCancel()}
      onClose={() => setToCancel(null)}
    />
  );

  return { askCancel: setToCancel, del, dialog };
}

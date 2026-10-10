'use client';

import { useEffect, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Native <dialog>: focus trap, Esc to close and an inert background come for free. */
export function Modal({ open, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }} // click on the backdrop
      aria-label={title}
      className="m-auto max-h-[88vh] w-[min(94vw,40rem)] overflow-y-auto rounded-2xl border border-line bg-panel p-0 text-mist backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <button type="button" onClick={onClose} className="btn-ghost px-3 py-1 text-sm" aria-label="Close">✕</button>
      </div>
      <div className="px-6 py-5">{open && children}</div>
    </dialog>
  );
}

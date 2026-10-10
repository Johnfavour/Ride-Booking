const STYLES: Record<string, string> = {
  // generic
  active: 'bg-ok/15 text-ok',
  completed: 'bg-ok/15 text-ok',
  paid: 'bg-ok/15 text-ok',
  verified: 'bg-ok/15 text-ok',
  in_progress: 'bg-sky-400/15 text-sky-300',
  scheduled: 'bg-signal/15 text-signal',
  pending: 'bg-signal/15 text-signal',
  paused: 'bg-signal/15 text-signal',
  cancelled: 'bg-danger/15 text-danger',
  suspended: 'bg-danger/15 text-danger',
  rejected: 'bg-danger/15 text-danger',
  failed: 'bg-danger/15 text-danger',
  expired: 'bg-danger/15 text-danger',
  refunded: 'bg-raised text-dim',
  exhausted: 'bg-raised text-dim',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLES[status] ?? 'bg-raised text-dim'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

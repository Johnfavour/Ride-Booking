export const STEPS = ['Route', 'Schedule', 'Ride', 'Confirm'] as const;

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-7 flex items-center" aria-label="Booking progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const isCurrent = i === current;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none" aria-current={isCurrent ? 'step' : undefined}>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
                done ? 'border-signal bg-signal text-signal-ink' : isCurrent ? 'border-signal text-signal' : 'border-line text-dim'
              }`}
            >
              {done ? '✓' : i + 1}
            </span>
            <span className={`ml-2 hidden text-sm sm:inline ${isCurrent ? 'font-semibold' : 'text-dim'}`}>
              {label}
              {done && <span className="sr-only"> (completed)</span>}
            </span>
            {i < STEPS.length - 1 && <span className={`mx-3 h-px flex-1 ${done ? 'bg-signal' : 'bg-line'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

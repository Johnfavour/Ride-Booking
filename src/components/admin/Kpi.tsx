interface Props {
  label: string;
  value: string;
  /** Percentage change versus the previous period, or null when there is no baseline */
  delta?: number | null;
  /** Set when a rise is bad news (for example cancellations) */
  invert?: boolean;
}

export function Kpi({ label, value, delta, invert }: Props) {
  const flat = delta === null || delta === undefined || delta === 0;
  const up = !flat && delta! > 0;
  const good = flat ? null : invert ? !up : up;

  return (
    <div className="sm:px-5 sm:first:pl-0">
      <dt className="text-sm text-dim">{label}</dt>
      <dd className="font-display text-2xl font-extrabold">{value}</dd>
      {delta !== undefined && (
        <p className={`mt-0.5 text-xs font-medium ${good === null ? 'text-dim' : good ? 'text-ok' : 'text-danger'}`}>
          {delta === null ? 'No earlier data' : (
            <>
              <span aria-hidden="true">{flat ? '–' : up ? '▲' : '▼'} </span>
              {Math.abs(delta)}%
              <span className="sr-only"> {flat ? 'no change' : up ? 'up' : 'down'}</span>
              <span className="text-dim"> vs previous period</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

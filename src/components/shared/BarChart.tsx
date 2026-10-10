interface Props {
  data: { label: string; value: number }[];
  /** Spoken summary, because the bars themselves are decorative */
  ariaLabel: string;
  /** Show a label under every Nth bar (useful for 30-day charts) */
  labelEvery?: number;
  format?: (n: number) => string;
}

export function BarChart({ data, ariaLabel, labelEvery = 1, format }: Props) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div role="img" aria-label={ariaLabel} className="flex h-40 items-end gap-1.5 sm:gap-2">
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <div
            className="w-full rounded-t-md bg-signal"
            style={{ height: `${Math.max(d.value ? 6 : 2, (d.value / max) * 100)}%`, opacity: d.value ? 1 : 0.25 }}
            title={format ? `${d.label}: ${format(d.value)}` : undefined}
          />
          <span className="h-4 text-xs text-dim">{i % labelEvery === 0 ? d.label : ''}</span>
        </div>
      ))}
    </div>
  );
}

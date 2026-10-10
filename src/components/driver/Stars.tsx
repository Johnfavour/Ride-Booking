export function Stars({ value, className = '' }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5 stars`} className={className}>
      <span aria-hidden="true" className="text-signal">{'★'.repeat(full)}</span>
      <span aria-hidden="true" className="text-line">{'★'.repeat(5 - full)}</span>
    </span>
  );
}

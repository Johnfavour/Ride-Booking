/** Small table primitives so every admin table looks and behaves the same. */
export function TableWrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table aria-label={label} className="w-full min-w-[680px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return <th scope="col" className={`bg-raised/60 px-4 py-3 font-semibold text-dim ${right ? 'text-right' : ''}`}>{children}</th>;
}

export function Td({ children, right, className = '' }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={`border-t border-line px-4 py-3 align-middle ${right ? 'text-right' : ''} ${className}`}>{children}</td>;
}

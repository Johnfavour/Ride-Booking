interface Props {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onPage }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-dim" role="status">Showing {from} to {to} of {total}</p>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-ghost px-3 py-1.5 text-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span className="text-dim">Page {page} of {pages}</span>
        <button type="button" className="btn-ghost px-3 py-1.5 text-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </nav>
  );
}

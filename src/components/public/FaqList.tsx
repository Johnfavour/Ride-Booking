'use client';

import { useId, useMemo, useState } from 'react';
import type { Faq } from '@/lib/faqs';

export function FaqList({ faqs }: { faqs: Faq[] }) {
  const searchId = useId();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const s = query.trim().toLowerCase();
    return s ? faqs.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(s)) : faqs;
  }, [faqs, query]);

  const groups = useMemo(() => {
    const map = new Map<string, Faq[]>();
    for (const f of results) map.set(f.category, [...(map.get(f.category) ?? []), f]);
    return [...map.entries()];
  }, [results]);

  return (
    <div>
      <label htmlFor={searchId} className="mb-1.5 block text-sm font-medium text-dim">Search help articles</label>
      <input
        id={searchId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Try “cancel”, “fare” or “forecast”"
        className="w-full rounded-xl border border-line bg-raised px-4 py-3 text-mist placeholder:text-dim/70"
      />
      <p role="status" className="mt-2 text-sm text-dim">
        {query ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : ''}
      </p>

      {groups.length === 0 && <p className="py-10 text-center text-dim">No answers match your search. Try a different word or contact support below.</p>}

      {groups.map(([category, items]) => (
        <section key={category} className="mt-8" aria-labelledby={`faq-${category}`}>
          <h2 id={`faq-${category}`} className="font-display text-xl font-bold">{category}</h2>
          <div className="mt-2 border-t border-line">
            {items.map((f) => (
              <details key={f.q} className="group border-b border-line py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-xl text-signal transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-dim">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
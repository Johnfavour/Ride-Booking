'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { reversePlace, searchPlaces } from '@/lib/geocode';
import { useDebounce } from '@/hooks/useDebounce';
import type { Place } from '@/types/booking';

interface Props {
  label: string;
  value?: Place;
  onChange: (place: Place | undefined) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  allowCurrentLocation?: boolean;
}

export function LocationInput({ label, value, onChange, onBlur, error, placeholder, allowCurrentLocation }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState(value?.label ?? '');
  const [options, setOptions] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const debounced = useDebounce(query, 450);
  // Set when a suggestion is picked: the debounced text is briefly stale, and must not trigger another search.
  const skipNextSearch = useRef(false);

  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }

    if (
      debounced.trim().length < 3 ||
      debounced === value?.label
    ) {
      return;
    }

    const ctrl = new AbortController();

    // Start the search asynchronously so state updates do not
    // happen synchronously inside the effect.
    Promise.resolve()
      .then(() => {
        if (ctrl.signal.aborted) return undefined;

        setLoading(true);
        setLookupError('');

        return searchPlaces(debounced, ctrl.signal);
      })
      .then((results) => {
        if (!results || ctrl.signal.aborted) return;

        setOptions(results);
        setOpen(true);
        setActive(-1);
      })
      .catch((error: unknown) => {
        if (
          !ctrl.signal.aborted &&
          error instanceof Error &&
          error.name !== 'AbortError'
        ) {
          setLookupError(error.message);
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
        }
      });

    return () => ctrl.abort();
  }, [debounced, value?.label]);


  const canShowOptions =
    debounced.trim().length >= 3 &&
    debounced !== value?.label;

  const select = (p: Place) => {
    skipNextSearch.current = true;
    setQuery(p.label);
    setOpen(false);
    onChange(p);
  };

  const useMyLocation = () => {
    setLookupError('');
    if (!navigator.geolocation) return setLookupError('Your browser does not support location.');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          select(await reversePlace(coords.latitude, coords.longitude));
        } catch (e) {
          setLookupError((e as Error).message);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setLookupError('Location access was blocked. Search for an address instead.');
      },
    );
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' && options.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === 'ArrowUp' && options.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    } else if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault();
      select(options[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const message = error || lookupError;

  return (
    <div className="relative">
      <div className="flex items-end justify-between">
        <label htmlFor={id} className="field-label">{label}</label>
        {allowCurrentLocation && (
          <button type="button" onClick={useMyLocation} className="mb-1.5 text-sm font-medium text-signal hover:underline">
            Use my location
          </button>
        )}
      </div>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
        aria-invalid={!!message}
        aria-describedby={message ? `${id}-err` : undefined}
        autoComplete="off"
        className="field-input"
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          skipNextSearch.current = false;
          setQuery(e.target.value);
          setOptions([]);
          setActive(-1);

          if (value) onChange(undefined);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setTimeout(() => setOpen(false), 120);
          onBlur?.();
        }}
      />
      {loading && <p className="mt-1.5 text-sm text-dim" role="status">Searching…</p>}
      {open && canShowOptions && options.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-raised shadow-2xl">
          {options.map((o, i) => (
            <li
              key={`${o.lat}-${o.lon}`}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                select(o);
              }}
              className={`cursor-pointer px-4 py-2.5 ${i === active ? 'bg-line' : 'hover:bg-line/60'}`}
            >
              <span className="block font-medium">{o.label}</span>
              <span className="block truncate text-sm text-dim">{o.address}</span>
            </li>
          ))}
        </ul>
      )}
      {message && <p id={`${id}-err`} className="field-error">{message}</p>}
    </div>
  );
}
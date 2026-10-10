'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { LocationInput } from '@/components/shared/LocationInput';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAccount } from '@/store/useAccount';
import type { PlaceKind } from '@/types/account';
import type { Place } from '@/types/booking';

const MAX_PLACES = 8;
const KIND_LABEL: Record<PlaceKind, string> = { home: 'Home', work: 'Work', other: 'Other' };

export function PlacesView() {
  const loaded = useAccount((s) => s.loaded);
  const places = useAccount((s) => s.places);
  const addPlace = useAccount((s) => s.addPlace);
  const removePlace = useAccount((s) => s.removePlace);

  const [kind, setKind] = useState<PlaceKind>('home');
  const [name, setName] = useState('');
  const [place, setPlace] = useState<Place | undefined>();
  const [errors, setErrors] = useState<{ name?: string; place?: string }>({});
  const [formKey, setFormKey] = useState(0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = kind === 'other' ? name.trim() : KIND_LABEL[kind];
    const next = {
      name: kind === 'other' && label.length < 2 ? 'Give this place a name' : undefined,
      place: place ? undefined : 'Choose a location from the suggestions',
    };
    setErrors(next);
    if (next.name || next.place || !place) return;

    addPlace({ label, kind, place });
    toast.success(`${label} saved`);
    setName('');
    setPlace(undefined);
    setFormKey((n) => n + 1);
  };

  const full = places.length >= MAX_PLACES;

  return (
    <>
      <PageHeader title="Saved places" description="Save the places you go to most and fill them in with one tap when you book." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="card" aria-labelledby="add-title">
          <h2 id="add-title" className="font-display text-lg font-bold">Add a place</h2>
          {full ? (
            <p className="mt-3 text-dim">You can save up to {MAX_PLACES} places. Remove one to add another.</p>
          ) : (
            <form key={formKey} onSubmit={submit} noValidate className="mt-4 space-y-4">
              <div>
                <label htmlFor="kind" className="field-label">Type</label>
                <select id="kind" className="field-input" value={kind} onChange={(e) => setKind(e.target.value as PlaceKind)}>
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
                {kind !== 'other' && <p className="mt-1.5 text-sm text-dim">Saving a new {KIND_LABEL[kind]} replaces the old one.</p>}
              </div>
              {kind === 'other' && (
                <div>
                  <label htmlFor="place-name" className="field-label">Name</label>
                  <input id="place-name" className="field-input" placeholder="e.g. Gym, Mum’s house" value={name}
                    aria-invalid={!!errors.name} onChange={(e) => setName(e.target.value)} />
                  {errors.name && <p className="field-error">{errors.name}</p>}
                </div>
              )}
              <LocationInput label="Address" placeholder="Search an address or area" value={place} onChange={setPlace} error={errors.place} />
              <button type="submit" className="btn-primary">Save place</button>
            </form>
          )}
        </section>

        <section className="card" aria-labelledby="list-title">
          <h2 id="list-title" className="font-display text-lg font-bold">Your places</h2>
          {!loaded ? (
            <div className="skeleton mt-4 h-20" aria-busy="true" />
          ) : places.length === 0 ? (
            <p className="mt-4 text-dim">No saved places yet. Add Home or Work to book faster.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {places.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {p.label} <span className="ml-1 rounded-full bg-raised px-2 py-0.5 text-xs font-medium text-dim">{KIND_LABEL[p.kind]}</span>
                    </p>
                    <p className="truncate text-sm text-dim">{p.place.address ?? p.place.label}</p>
                  </div>
                  <button type="button" className="btn-ghost shrink-0 px-3 py-1 text-sm text-danger"
                    onClick={() => { removePlace(p.id); toast.info(`${p.label} removed`); }}>
                    Remove<span className="sr-only"> {p.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

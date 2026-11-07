'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { TIERS } from '@/lib/fare';
import { initials } from '@/lib/format';
import { useDriver } from '@/store/useDriver';
import type { RideTier } from '@/types/booking';
import type { DriverProfile } from '@/types/driver';
import { isValidPhone, PHONE_MESSAGE } from '@/lib/validation';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(60),
  phone: z.string().trim().refine(isValidPhone, PHONE_MESSAGE),
  email: z.string().trim().email('Enter a valid email address'),
  vehicle: z.string().trim().min(2, 'Enter your car make and model'),
  color: z.string().trim().min(2, 'Enter the car colour'),
  plate: z.string().trim().regex(/^[A-Za-z]{3}-?\d{3}[A-Za-z]{2}$/, 'Use a format like ABC-123DE'),
  tiers: z.array(z.enum(['economy', 'comfort', 'xl'])).min(1, 'Accept at least one ride type'),
});

/** Demo documents: a real product would verify these on the server. */
const DOCUMENTS = [
  { name: 'Driver’s licence', status: 'Verified', ok: true },
  { name: 'Vehicle registration', status: 'Verified', ok: true },
  { name: 'Vehicle insurance', status: 'Renewal due soon', ok: false },
];

export function DriverProfileView() {
  const loaded = useDriver((s) => s.loaded);
  const profile = useDriver((s) => s.profile);

  return (
    <>
      <PageHeader title="Profile" description="Riders see your name, car and plate when you accept their ride." />
      {loaded ? <ProfileForm profile={profile} /> : <div className="card" aria-busy="true"><div className="skeleton h-96" /></div>}
    </>
  );
}

function ProfileForm({ profile }: { profile: DriverProfile }) {
  const updateProfile = useDriver((s) => s.updateProfile);
  const loadSample = useDriver((s) => s.loadSample);
  const clearHistory = useDriver((s) => s.clearHistory);
  const historyCount = useDriver((s) => s.history.length);
  const [confirmClear, setConfirmClear] = useState(false);

  const { register, control, handleSubmit, reset, formState: { errors, isDirty, isSubmitting } } = useForm<DriverProfile>({
    resolver: zodResolver(schema),
    defaultValues: profile,
  });
  const name = useWatch({
    control,
    name: 'name',
  });

  const onSubmit = handleSubmit((v) => {
    const saved = { ...v, plate: v.plate.toUpperCase() };
    updateProfile(saved);
    reset(saved);
    toast.success('Profile saved');
  });

  const field = (id: keyof Omit<DriverProfile, 'tiers'>, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} className="field-input" aria-invalid={!!errors[id]} {...props} {...register(id)} />
      {errors[id] && <p className="field-error">{errors[id]?.message}</p>}
    </div>
  );

  return (
    <div className="max-w-2xl space-y-6">
      <form onSubmit={onSubmit} noValidate className="card space-y-8">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-signal font-display text-2xl font-extrabold text-signal-ink" aria-hidden="true">
            {initials(name)}
          </span>
          <p className="text-dim">Your initials are used as your avatar.</p>
        </div>

        <fieldset className="space-y-4">
          <legend className="font-display text-lg font-bold">Personal details</legend>
          {field('name', 'Full name', { autoComplete: 'name' })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', placeholder: '+234 801 234 5678' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="font-display text-lg font-bold">Vehicle</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('vehicle', 'Make and model', { placeholder: 'Toyota Corolla' })}
            {field('color', 'Colour', { placeholder: 'Silver' })}
          </div>
          {field('plate', 'Plate number', { placeholder: 'ABC-123DE', autoCapitalize: 'characters' })}
        </fieldset>

        <fieldset>
          <legend className="font-display text-lg font-bold">Ride types you accept</legend>
          <p className="mt-1 text-sm text-dim">You only receive requests for the types you tick.</p>
          <Controller
            name="tiers"
            control={control}
            render={({ field }) => (
              <div className="mt-3 space-y-2">
                {(Object.keys(TIERS) as RideTier[]).map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-signal"
                      checked={field.value.includes(t)}
                      onChange={(e) => field.onChange(e.target.checked ? [...field.value, t] : field.value.filter((x) => x !== t))}
                    />
                    <span><span className="font-medium">{TIERS[t].label}</span> <span className="text-sm text-dim">· {TIERS[t].blurb}</span></span>
                  </label>
                ))}
              </div>
            )}
          />
          {errors.tiers && <p className="field-error">{errors.tiers.message}</p>}
        </fieldset>

        <div className="flex items-center gap-4">
          <button type="submit" className="btn-primary" disabled={!isDirty || isSubmitting}>Save changes</button>
          {!isDirty && <span className="text-sm text-dim" role="status">All changes saved</span>}
        </div>
      </form>

      <section className="card" aria-labelledby="docs-title">
        <h2 id="docs-title" className="font-display text-lg font-bold">Documents</h2>
        <ul className="mt-3 divide-y divide-line">
          {DOCUMENTS.map((d) => (
            <li key={d.name} className="flex items-center justify-between gap-3 py-3">
              <span>{d.name}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.ok ? 'bg-ok/15 text-ok' : 'bg-signal/15 text-signal'}`}>{d.status}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-dim">Demo only: document checks are not performed.</p>
      </section>

      <section className="rounded-2xl border border-line bg-panel/60 p-5 sm:p-7" aria-labelledby="demo-title">
        <h2 id="demo-title" className="font-display text-lg font-bold">Demo data</h2>
        <p className="mt-2 text-dim">Add sample trips to explore earnings, ratings and history, or clear everything you have recorded. You have {historyCount} {historyCount === 1 ? 'trip' : 'trips'}.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="btn-ghost" onClick={() => { loadSample(); toast.success('Sample trips added'); }}>Load sample trips</button>
          <button type="button" className="btn-ghost text-danger" onClick={() => setConfirmClear(true)} disabled={historyCount === 0}>Clear trip history</button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all trip history?"
        body="This removes every completed trip and resets your acceptance numbers. It cannot be undone."
        confirmLabel="Clear history"
        cancelLabel="Cancel"
        onConfirm={() => { clearHistory(); setConfirmClear(false); toast.info('Trip history cleared'); }}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { Switch } from '@/components/shared/Switch';
import { TIERS } from '@/lib/fare';
import { useAdmin } from '@/store/useAdmin';
import type { PlatformSettings } from '@/types/admin';
import type { RideTier } from '@/types/booking';

const num = z.number({ invalid_type_error: 'Enter a number' });
const fare = z.object({ base: num.min(0, 'Cannot be negative'), perKm: num.min(0, 'Cannot be negative') });

const schema = z.object({
  commissionPct: num.int('Whole numbers only').min(5, 'At least 5%').max(40, 'At most 40%'),
  cancellationFee: num.min(0, 'Cannot be negative'),
  surgeEnabled: z.boolean(),
  surgeMultiplier: num.min(1, 'At least 1.0').max(3, 'At most 3.0'),
  supportEmail: z.string().trim().email('Enter a valid email address'),
  maintenanceMode: z.boolean(),
  fares: z.object({ economy: fare, comfort: fare, xl: fare }),
});

export function AdminSettingsView() {
  const loaded = useAdmin((s) => s.loaded);
  const settings = useAdmin((s) => s.settings);

  return (
    <>
      <PageHeader title="Settings" description="Platform-wide rules for fares, fees and availability." />
      {loaded ? <SettingsForm settings={settings} /> : <div className="card" aria-busy="true"><div className="skeleton h-96" /></div>}
    </>
  );
}

function SettingsForm({ settings }: { settings: PlatformSettings }) {
  const update = useAdmin((s) => s.updateSettings);
  const resetDemo = useAdmin((s) => s.resetDemo);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const {control, register, handleSubmit, reset, formState: { errors, isDirty, isSubmitting } } = useForm<PlatformSettings>({
    resolver: zodResolver(schema),
    defaultValues: settings,
  });
  const surge = useWatch({
    control,
    name: 'surgeEnabled',
  });

  const onSubmit = handleSubmit((v) => {
    update(v);
    reset(v);
    toast.success('Settings saved');
  });

  const doReset = async () => {
    setConfirmReset(false);
    setResetting(true);
    await resetDemo();
    setResetting(false);
    toast.success('Demo data regenerated');
  };

  const numberField = (id: string, label: string, error: string | undefined, input: React.ReactNode) => (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {input}
      {error && <p className="field-error">{error}</p>}
    </div>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <section className="card" aria-labelledby="money-title">
          <h2 id="money-title" className="font-display text-lg font-bold">Commission and fees</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {numberField('commissionPct', 'Platform commission (%)', errors.commissionPct?.message,
              <input id="commissionPct" type="number" className="field-input" aria-invalid={!!errors.commissionPct} {...register('commissionPct', { valueAsNumber: true })} />)}
            {numberField('cancellationFee', 'Late cancellation fee (₦)', errors.cancellationFee?.message,
              <input id="cancellationFee" type="number" className="field-input" aria-invalid={!!errors.cancellationFee} {...register('cancellationFee', { valueAsNumber: true })} />)}
          </div>
        </section>

        <section className="card" aria-labelledby="fares-title">
          <h2 id="fares-title" className="font-display text-lg font-bold">Fares by ride type</h2>
          <div className="mt-4 space-y-4">
            {(Object.keys(TIERS) as RideTier[]).map((t) => (
              <fieldset key={t} className="grid items-start gap-4 sm:grid-cols-[8rem_1fr_1fr]">
                <legend className="sr-only">{TIERS[t].label} fares</legend>
                <p className="pt-2.5 font-medium" aria-hidden="true">{TIERS[t].label}</p>
                {numberField(`${t}-base`, 'Base fare (₦)', errors.fares?.[t]?.base?.message,
                  <input id={`${t}-base`} type="number" className="field-input" aria-invalid={!!errors.fares?.[t]?.base} {...register(`fares.${t}.base` as const, { valueAsNumber: true })} />)}
                {numberField(`${t}-km`, 'Per kilometre (₦)', errors.fares?.[t]?.perKm?.message,
                  <input id={`${t}-km`} type="number" className="field-input" aria-invalid={!!errors.fares?.[t]?.perKm} {...register(`fares.${t}.perKm` as const, { valueAsNumber: true })} />)}
              </fieldset>
            ))}
          </div>
        </section>

        <section className="card" aria-labelledby="surge-title">
          <h2 id="surge-title" className="font-display text-lg font-bold">Busy-hour pricing</h2>
          <Controller name="surgeEnabled" control={control} render={({ field }) => (
            <Switch id="surgeEnabled" label="Busy-hour adjustment" hint="Charge more at rush hours and late at night." checked={field.value} onChange={field.onChange} />
          )} />
          {surge && (
            <div className="max-w-xs">
              {numberField('surgeMultiplier', 'Peak multiplier', errors.surgeMultiplier?.message,
                <input id="surgeMultiplier" type="number" step="0.1" className="field-input" aria-invalid={!!errors.surgeMultiplier} {...register('surgeMultiplier', { valueAsNumber: true })} />)}
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="platform-title">
          <h2 id="platform-title" className="font-display text-lg font-bold">Platform</h2>
          <div className="mt-4 max-w-md">
            {numberField('supportEmail', 'Support email', errors.supportEmail?.message,
              <input id="supportEmail" type="email" className="field-input" aria-invalid={!!errors.supportEmail} {...register('supportEmail')} />)}
          </div>
          <Controller name="maintenanceMode" control={control} render={({ field }) => (
            <Switch id="maintenanceMode" label="Maintenance mode" hint="Shows a maintenance notice instead of the booking flow." checked={field.value} onChange={field.onChange} />
          )} />
        </section>

        <div className="flex items-center gap-4">
          <button type="submit" className="btn-primary" disabled={!isDirty || isSubmitting}>Save settings</button>
          {!isDirty && <span className="text-sm text-dim" role="status">All changes saved</span>}
        </div>
        <p className="text-sm text-dim">
          These settings are stored for the admin console. The rider and driver demos still use the built-in fares and commission until a backend connects them.
        </p>
      </form>

      <section className="rounded-2xl border border-danger/40 bg-danger/5 p-5 sm:p-7" aria-labelledby="data-title">
        <h2 id="data-title" className="font-display text-lg font-bold">Demo data</h2>
        <p className="mt-2 text-dim">Regenerate the demo platform with fresh riders, drivers, rides and payments dated around today. Your changes and the activity log are discarded.</p>
        <button type="button" className="btn-danger mt-4" onClick={() => setConfirmReset(true)} disabled={resetting}>{resetting ? 'Regenerating…' : 'Regenerate demo data'}</button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Regenerate demo data?"
        body="This replaces everything in the admin console with a freshly generated platform."
        confirmLabel="Regenerate"
        cancelLabel="Cancel"
        onConfirm={() => void doReset()}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}

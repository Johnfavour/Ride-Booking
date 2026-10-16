'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { resetAll } from '@/api/accountApi';
import { TIERS } from '@/lib/fare';
import { useAccount } from '@/store/useAccount';
import type { Settings } from '@/types/account';
import type { RideTier } from '@/types/booking';
import { useRouter } from 'next/navigation';

type ToggleKey = 'rideUpdates' | 'weatherAlerts' | 'promotions';

const TOGGLES: { key: ToggleKey; label: string; hint: string }[] = [
  { key: 'rideUpdates', label: 'Ride updates', hint: 'Booking confirmations, driver assignments and trip status.' },
  { key: 'weatherAlerts', label: 'Weather alerts', hint: 'A heads-up when rain is forecast for your pickup time.' },
  { key: 'promotions', label: 'Offers and promotions', hint: 'Occasional discounts and news.' },
];

function Switch({ id, checked, onChange, label, hint }: { id: string; checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
 
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p id={`${id}-label`} className="font-medium">{label}</p>
        <p id={`${id}-hint`} className="text-sm text-dim">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-7 w-12 shrink-0 rounded-full border transition-colors ${checked ? 'border-signal bg-signal' : 'border-line bg-raised'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${checked ? 'left-6 bg-signal-ink' : 'left-0.5 bg-dim'}`} />
      </button>
    </div>
  );
}

export function SettingsView() {
  const router = useRouter();
  const loaded = useAccount((s) => s.loaded);
  const settings = useAccount((s) => s.settings);
  const updateSettings = useAccount((s) => s.updateSettings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateSettings({ ...settings, [key]: value });

  const doReset = async () => {
    setResetting(true);
    await resetAll();
    router.push('/customer/dashboard'); // full reload so every store starts clean
  };

  return (
    <>
      <PageHeader title="Settings" description="Changes save automatically." />
      {!loaded ? (
        <div className="card" aria-busy="true"><div className="skeleton h-72" /></div>
      ) : (
        <div className="max-w-2xl space-y-6">
          <section className="card" aria-labelledby="defaults-title">
            <h2 id="defaults-title" className="font-display text-lg font-bold">Booking defaults</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tier" className="field-label">Preferred ride type</label>
                <select id="tier" className="field-input" value={settings.defaultTier} onChange={(e) => set('defaultTier', e.target.value as RideTier)}>
                  {(Object.keys(TIERS) as RideTier[]).map((t) => <option key={t} value={t}>{TIERS[t].label}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pax" className="field-label">Usual passengers</label>
                <select id="pax" className="field-input" value={settings.defaultPassengers} onChange={(e) => set('defaultPassengers', Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="card" aria-labelledby="notif-title">
            <h2 id="notif-title" className="font-display text-lg font-bold">Notifications</h2>
            <div className="mt-2 divide-y divide-line">
              {TOGGLES.map((t) => (
                <Switch key={t.key} id={t.key} label={t.label} hint={t.hint} checked={settings[t.key]} onChange={(v) => set(t.key, v)} />
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-danger/40 bg-danger/5 p-5 sm:p-7" aria-labelledby="data-title">
            <h2 id="data-title" className="font-display text-lg font-bold">Demo data</h2>
            <p className="mt-2 text-dim">Everything in this demo is stored in your browser. Reset it to remove your rides, places, cards, profile and notifications.</p>
            <button type="button" className="btn-danger mt-4" onClick={() => setConfirmReset(true)} disabled={resetting}>
              {resetting ? 'Resetting…' : 'Reset demo data'}
            </button>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset all demo data?"
        body="This permanently deletes your rides, saved places, cards, profile and notifications from this browser."
        confirmLabel="Reset everything"
        cancelLabel="Cancel"
        onConfirm={() => void doReset()}
        onClose={() => setConfirmReset(false)}
      />
    </>
  );
}

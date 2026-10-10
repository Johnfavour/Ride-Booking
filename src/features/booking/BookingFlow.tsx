'use client';

import { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { getForecast } from '@/api/weather';
import { PageHeader } from '@/components/shared/PageHeader';
import { defaultSchedule } from '@/lib/datetime';
import { computeFare, roadDistanceKm } from '@/lib/fare';
import { formatWhen } from '@/lib/format';
import { useAccount } from '@/store/useAccount';
import { useBookings } from '@/store/useBookings';
import type { Settings } from '@/types/account';
import type { Booking } from '@/types/booking';
import { bookingSchema, type BookingFormValues } from './schema';
import { Stepper, STEPS } from './Stepper';
import { TripSummary } from './TripSummary';
import { RouteStep } from './steps/RouteStep';
import { ScheduleStep } from './steps/ScheduleStep';
import { RideStep } from './steps/RideStep';
import { ConfirmStep } from './steps/ConfirmStep';

type FieldName = keyof BookingFormValues;
const STEP_FIELDS: FieldName[][] = [['pickup', 'destination'], ['date', 'time'], ['tier', 'passengers', 'notes'], []];
const TITLES = ['Where are you going?', 'When should we pick you up?', 'Pick your ride', 'Review and confirm'];
const LAST = STEPS.length - 1;

const blank = (s: Settings): Partial<BookingFormValues> => ({ ...defaultSchedule(), tier: s.defaultTier, passengers: s.defaultPassengers, notes: '' });

function fromBooking(b: Booking, keepSchedule: boolean): Partial<BookingFormValues> {
  const { pickup, destination, tier, passengers, notes } = b;
  return { pickup, destination, tier, passengers, notes, ...(keepSchedule ? { date: b.date, time: b.time } : defaultSchedule()) };
}

/** Resolves what the form starts with: new booking, edit (/customer/book/[id]) or rebook (?rebook=id). */
export function BookingFlow({ editId }: { editId?: string }) {
  const params = useSearchParams();
  const rebookId = params.get('rebook');
  const { bookings, loaded: bookingsLoaded } = useBookings();
  const accountLoaded = useAccount((s) => s.loaded);
  const settings = useAccount((s) => s.settings);

  const sourceId = editId ?? rebookId;
  if (!accountLoaded || (sourceId && !bookingsLoaded)) {
    return <div className="card" aria-busy="true"><div className="skeleton h-72" /></div>;
  }

  const source = sourceId ? bookings.find((b) => b.id === sourceId) : undefined;
  if (sourceId && !source) {
    return (
      <div className="card text-center">
        <h1 className="font-display text-xl font-bold">We couldn’t find that ride</h1>
        <p className="mt-2 text-dim">It may have been deleted. Start a new booking from the Book ride page.</p>
      </div>
    );
  }

  const initial = source ? fromBooking(source, !!editId) : blank(settings);
  return <BookingForm key={sourceId ?? 'new'} initial={initial} editId={editId} />;
}

function BookingForm({ initial, editId }: { initial: Partial<BookingFormValues>; editId?: string }) {
  const router = useRouter();
  const add = useBookings((s) => s.add);
  const edit = useBookings((s) => s.edit);
  const notify = useAccount((s) => s.notify);
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const methods = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: initial as BookingFormValues,
    mode: 'onTouched',
  });

  // Move focus to the step heading so keyboard and screen-reader users land in the right place.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus();
  }, [step]);

  const next = async () => {
    if (await methods.trigger(STEP_FIELDS[step])) setStep((s) => s + 1);
  };

  const submit = methods.handleSubmit(async (v) => {
    const distanceKm = roadDistanceKm(v.pickup, v.destination);
    const payload = { ...v, distanceKm, fare: computeFare(distanceKm, v.tier, v.time).total };
    try {
      if (editId) {
        await edit(editId, payload);
        notify({ kind: 'ride', title: 'Ride updated', body: `${v.pickup.label} to ${v.destination.label}, ${formatWhen(v.date, v.time)}.` });
        toast.success('Ride updated');
        router.push('/customer/scheduled');
        return;
      }
      const booking = await add(payload);
      notify({ kind: 'ride', title: 'Ride booked', body: `${v.pickup.label} to ${v.destination.label}, ${formatWhen(v.date, v.time)}.` });
      toast.success('Ride booked');
      // Fire-and-forget: warn about rain, but never block or fail the booking.
      getForecast(v.pickup, v.date, v.time)
        .then((slot) => slot?.isRain && notify({ kind: 'weather', title: 'Rain expected for your ride', body: `${v.pickup.label} on ${formatWhen(v.date, v.time)}. Allow extra time.` }))
        .catch(() => {});
      router.push(`/customer/tracking/${booking.id}`);
    } catch (e) {
      toast.error((e as Error).message || 'Could not save your ride. Try again.');
    }
  });

  const StepBody = [RouteStep, ScheduleStep, RideStep, ConfirmStep][step];
  const submitting = methods.formState.isSubmitting;

  return (
    <FormProvider {...methods}>
      <PageHeader title={editId ? 'Edit ride' : 'Book a ride'} />
      <form
        noValidate
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]"
        onSubmit={(e) => {
          e.preventDefault(); // Enter must advance the step, never book early
          if (step < LAST) void next();
          else void submit(e);
        }}
      >
        <section className="card" aria-labelledby="step-title">
          <Stepper current={step} />
          <h2 id="step-title" ref={headingRef} tabIndex={-1} className="mb-5 font-display text-2xl font-bold outline-none">
            {TITLES[step]}
          </h2>
          <div key={step} className="step-enter">
            <StepBody />
          </div>
          <div className="mt-8 flex justify-between gap-3">
            <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || submitting}>
              Back
            </button>
            {step < LAST ? (
              <button type="submit" className="btn-primary">Continue</button>
            ) : (
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Saving…' : editId ? 'Save changes' : 'Book ride'}
              </button>
            )}
          </div>
        </section>
        <TripSummary />
      </form>
    </FormProvider>
  );
}

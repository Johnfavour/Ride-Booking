import { z } from 'zod';
import { distanceKm, MIN_LEAD_MINUTES, TIERS } from '@/lib/fare';
import { isAtLeastMinutesAhead, todayISO } from '@/lib/datetime';

const PLACE_MSG = 'Choose a location from the suggestions';

const place = z.object(
  { label: z.string(), address: z.string().optional(), lat: z.number(), lon: z.number() },
  { required_error: PLACE_MSG, invalid_type_error: PLACE_MSG },
);

export const bookingSchema = z
  .object({
    pickup: place,
    destination: place,
    date: z.string().min(1, 'Pick a date'),
    time: z.string().min(1, 'Pick a time'),
    tier: z.enum(['economy', 'comfort', 'xl']),
    passengers: z.number().int().min(1).max(6),
    notes: z.string().max(200, 'Keep notes under 200 characters'),
  })
  .superRefine((v, ctx) => {
    if (distanceKm(v.pickup, v.destination) < 0.2) {
      ctx.addIssue({ code: 'custom', path: ['destination'], message: 'Destination must be different from pickup' });
    }
    if (v.date < todayISO()) {
      ctx.addIssue({ code: 'custom', path: ['date'], message: 'Pick today or a later date' });
    } else if (!isAtLeastMinutesAhead(v.date, v.time, MIN_LEAD_MINUTES)) {
      ctx.addIssue({ code: 'custom', path: ['time'], message: `Pick a time at least ${MIN_LEAD_MINUTES} minutes from now` });
    }
    const tier = TIERS[v.tier];
    if (v.passengers > tier.seats) {
      ctx.addIssue({
        code: 'custom',
        path: ['passengers'],
        message: `${tier.label} seats up to ${tier.seats}. Choose XL for more passengers`,
      });
    }
  });

export type BookingFormValues = z.infer<typeof bookingSchema>;

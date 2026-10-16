'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm , useWatch} from 'react-hook-form';
import { z } from 'zod';
import { toISODate } from '@/lib/datetime';
import type { PromoInput } from '@/store/useAdmin';

const num = z.number({ invalid_type_error: 'Enter a number' });

export const promoSchema = z
  .object({
    code: z.string().trim().regex(/^[A-Za-z0-9]{4,12}$/, 'Use 4 to 12 letters or numbers'),
    description: z.string().trim().min(5, 'Add a short description').max(80, 'Keep it under 80 characters'),
    type: z.enum(['percent', 'fixed']),
    value: num.positive('Must be more than 0'),
    minFare: num.min(0, 'Cannot be negative'),
    maxUses: num.int('Whole numbers only').min(1, 'At least 1'),
    startsAt: z.string().min(1, 'Pick a start date'),
    endsAt: z.string().min(1, 'Pick an end date'),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'percent' && v.value > 100) ctx.addIssue({ code: 'custom', path: ['value'], message: 'A percentage can’t exceed 100' });
    if (v.type === 'fixed' && v.value < 100) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Fixed discounts start at ₦100' });
    if (v.startsAt && v.endsAt && v.endsAt < v.startsAt) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'End date must be on or after the start date' });
  });

export type PromoFormValues = z.infer<typeof promoSchema>;

export const emptyPromo = (): PromoFormValues => ({
  code: '',
  description: '',
  type: 'percent',
  value: 10,
  minFare: 0,
  maxUses: 100,
  startsAt: toISODate(new Date()),
  endsAt: toISODate(new Date(Date.now() + 30 * 86400000)),
});

interface Props {
  initial: PromoFormValues;
  editing: boolean;
  onSubmit: (values: PromoInput) => string | null;
  onCancel: () => void;
}

export function PromotionForm({ initial, editing, onSubmit, onCancel }: Props) {
  const {control, register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<PromoFormValues>({
    resolver: zodResolver(promoSchema),
    defaultValues: initial,
  });
  const type = useWatch({
    control,
    name: 'type',
  });

  const submit = handleSubmit((v) => {
    const error = onSubmit({ ...v, code: v.code.toUpperCase() });
    if (error) setError(error.includes('already in use') ? 'code' : 'maxUses', { message: error });
  });

  const err = (name: keyof PromoFormValues) => errors[name] && <p className="field-error">{errors[name]?.message}</p>;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="code" className="field-label">Code</label>
          <input id="code" className="field-input uppercase" autoCapitalize="characters" aria-invalid={!!errors.code} {...register('code')} />
          {err('code')}
        </div>
        <div>
          <label htmlFor="type" className="field-label">Discount type</label>
          <select id="type" className="field-input" {...register('type')}>
            <option value="percent">Percentage off</option>
            <option value="fixed">Fixed amount off (₦)</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="field-label">Description</label>
        <input id="description" className="field-input" aria-invalid={!!errors.description} {...register('description')} />
        {err('description')}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="value" className="field-label">{type === 'percent' ? 'Percent off' : 'Amount off (₦)'}</label>
          <input id="value" type="number" step="any" className="field-input" aria-invalid={!!errors.value} {...register('value', { valueAsNumber: true })} />
          {err('value')}
        </div>
        <div>
          <label htmlFor="minFare" className="field-label">Minimum fare (₦)</label>
          <input id="minFare" type="number" className="field-input" aria-invalid={!!errors.minFare} {...register('minFare', { valueAsNumber: true })} />
          {err('minFare')}
        </div>
        <div>
          <label htmlFor="maxUses" className="field-label">Max uses</label>
          <input id="maxUses" type="number" className="field-input" aria-invalid={!!errors.maxUses} {...register('maxUses', { valueAsNumber: true })} />
          {err('maxUses')}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startsAt" className="field-label">Starts</label>
          <input id="startsAt" type="date" className="field-input" aria-invalid={!!errors.startsAt} {...register('startsAt')} />
          {err('startsAt')}
        </div>
        <div>
          <label htmlFor="endsAt" className="field-label">Ends</label>
          <input id="endsAt" type="date" className="field-input" aria-invalid={!!errors.endsAt} {...register('endsAt')} />
          {err('endsAt')}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>{editing ? 'Save changes' : 'Create promotion'}</button>
      </div>
    </form>
  );
}

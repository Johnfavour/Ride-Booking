'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { PageHeader } from '@/components/shared/PageHeader';
import { initials } from '@/lib/format';
import { useAccount } from '@/store/useAccount';
import type { Profile } from '@/types/account';
import { isValidPhone, PHONE_MESSAGE } from '@/lib/validation';

// const PHONE = /^\+?[0-9 ]{7,15}$/;

const profileSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(60),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().refine(isValidPhone, PHONE_MESSAGE),
    emergencyName: z.string().trim().max(60),
    emergencyPhone: z.string().trim().refine((v) => v === '' || isValidPhone(v), PHONE_MESSAGE),
  })
  .superRefine((v, ctx) => {
    if (v.emergencyName && !v.emergencyPhone) ctx.addIssue({ code: 'custom', path: ['emergencyPhone'], message: 'Add a phone number for your emergency contact' });
    if (v.emergencyPhone && !v.emergencyName) ctx.addIssue({ code: 'custom', path: ['emergencyName'], message: 'Add a name for your emergency contact' });
  });

export function ProfileView() {
  const loaded = useAccount((s) => s.loaded);
  const profile = useAccount((s) => s.profile);

  return (
    <>
      <PageHeader title="Profile" description="Your details help drivers find you and let us reach someone in an emergency." />
      {loaded ? <ProfileForm profile={profile} /> : <div className="card" aria-busy="true"><div className="skeleton h-72" /></div>}
    </>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const updateProfile = useAccount((s) => s.updateProfile);
  const { control, register, handleSubmit, reset, formState: { errors, isDirty, isSubmitting } } = useForm<Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  });
  const name = useWatch({
    control,
    name: 'name',
  });

  const onSubmit = handleSubmit((v) => {
    updateProfile(v);
    reset(v); // clears the dirty state
    toast.success('Profile saved');
  });

  const field = (id: keyof Profile, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} className="field-input" aria-invalid={!!errors[id]} {...props} {...register(id)} />
      {errors[id] && <p className="field-error">{errors[id]?.message}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="card max-w-2xl space-y-8">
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
          {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
          {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', placeholder: '+234 801 234 5678' })}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-lg font-bold">Emergency contact</legend>
        <p className="text-sm text-dim">Optional. Someone we can reach, and who you can share your trip with.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('emergencyName', 'Contact name')}
          {field('emergencyPhone', 'Contact phone', { type: 'tel', autoComplete: 'off' })}
        </div>
      </fieldset>

      <div className="flex items-center gap-4">
        <button type="submit" className="btn-primary" disabled={!isDirty || isSubmitting}>Save changes</button>
        {!isDirty && <span className="text-sm text-dim" role="status">All changes saved</span>}
      </div>
    </form>
  );
}

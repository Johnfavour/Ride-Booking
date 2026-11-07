'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { safeNext } from '@/lib/auth';
import { useAuth } from '@/store/useAuth';
import type { Role } from '@/types/auth';
import { PasswordField } from './PasswordField';
import { signInSchema, type SignInValues } from './schemas';

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');

  const ready = useAuth((s) => s.ready);
  const user = useAuth((s) => s.user);
  const init = useAuth((s) => s.init);
  const signIn = useAuth((s) => s.signIn);
  const signInDemo = useAuth((s) => s.signInDemo);
  const [formError, setFormError] = useState('');
  const [demoBusy, setDemoBusy] = useState<Role | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });

  useEffect(() => { init(); }, [init]);

  useEffect(() => {
    if (ready && user) router.replace(safeNext(next, user.role));
  }, [ready, user, next, router]);

  const onSubmit = handleSubmit(async (v) => {
    setFormError('');
    const result = await signIn(v.email, v.password);
    if (!result.ok) return setFormError(result.error);
    router.replace(safeNext(next, result.user.role));
  });

//   const useDemo = async (role: Role) => {
//     setFormError('');
//     setDemoBusy(role);
//     const result = await signInDemo(role);
//     if (!result.ok) {
//       setDemoBusy(null);
//       return setFormError(result.error);
//     }
//     router.replace(safeNext(next, result.user.role));
//   };

    const handleDemoSignIn = async (role: Role) => {
    setFormError('');
    setDemoBusy(role);

    const result = await signInDemo(role);

    if (!result.ok) {
        setDemoBusy(null);
        return setFormError(result.error);
    }

    router.replace(safeNext(next, result.user.role));
    };

  if (ready && user) {
    return <p role="status" className="card text-center text-dim">Taking you to your dashboard…</p>;
  }

  const signUpHref = `/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  const busy = isSubmitting || demoBusy !== null;

  return (
    <div className="card">
      <h1 className="font-display text-3xl font-extrabold">Welcome back</h1>
      <p className="mt-2 text-dim">Sign in to your RideIn account.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input id="email" type="email" autoComplete="email" className="field-input" aria-invalid={!!errors.email} {...register('email')} />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </div>

        <PasswordField label="Password" autoComplete="current-password" registration={register('password')} error={errors.password?.message} />

        {formError && <div role="alert" className="rounded-xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm">{formError}</div>}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-dim">
        New to RideIn? <Link href={signUpHref} className="font-semibold text-signal underline">Create an account</Link>
      </p>

      <section className="mt-8 border-t border-line pt-6" aria-labelledby="demo-title">
        <h2 id="demo-title" className="font-display text-base font-bold">Just looking around?</h2>
        <p className="mt-1 text-sm text-dim">Skip the form and explore with a ready-made demo account.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" className="btn-ghost" onClick={() => void handleDemoSignIn('rider')} disabled={busy}>
            {demoBusy === 'rider' ? 'Opening…' : 'Use demo rider'}
          </button>
          <button type="button" className="btn-ghost" onClick={() => void handleDemoSignIn('driver')} disabled={busy}>
            {demoBusy === 'driver' ? 'Opening…' : 'Use demo driver'}
          </button>
        </div>
      </section>
    </div>
  );
}
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SignInView } from '@/features/auth/SignInView';

export const metadata: Metadata = { title: 'Sign in' };

export default function Page() {
  return (
    <Suspense fallback={<div className="card" aria-busy="true"><div className="skeleton h-80" /></div>}>
      <SignInView />
    </Suspense>
  );
}
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SignUpView } from '@/features/auth/SignUpView';

export const metadata: Metadata = { title: 'Create account' };

// SignUpView reads ?role= and ?next= from the URL, which needs a Suspense boundary.
export default function Page() {
  return (
    <Suspense fallback={<div className="card" aria-busy="true"><div className="skeleton h-96" /></div>}>
      <SignUpView />
    </Suspense>
  );
}
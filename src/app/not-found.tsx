import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page flex min-h-screen flex-col items-center justify-center text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold">This page took a wrong turn</h1>
      <p className="mt-3 max-w-md text-dim">The page you’re looking for doesn’t exist or hasn’t been built yet.</p>
      <Link href="/" className="btn-primary mt-8">Back to home</Link>
    </main>
  );
}
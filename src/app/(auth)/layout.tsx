import Image from 'next/image';
import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-signal focus:px-4 focus:py-2 focus:text-signal-ink">
        Skip to content
      </a>
      <header className="page flex items-center justify-between py-5">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
          <Image src="/ride.png" alt="" width={32} height={20} className="h-5 w-auto" />
          <span>Ride<span className="text-signal">In</span></span>
        </Link>
        <Link href="/" className="text-sm text-dim hover:text-mist">Back to home</Link>
      </header>
      <main id="main" className="page flex flex-1 items-start justify-center pb-16 pt-2">
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
}
import { useEffect, useState } from 'react';

/** Milliseconds left until `expiresAt` (0 when there is none or it has passed). */
export function useCountdown(expiresAt?: number): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [expiresAt]);

  return expiresAt ? Math.max(0, expiresAt - now) : 0;
}

import { useEffect } from 'react';
import { generateRequest } from '@/lib/driver';
import { useDriver } from '@/store/useDriver';

/**
 * Simulates the dispatch system. While the driver is online and free, a new
 * request arrives after a few seconds, and an unanswered one expires.
 */
export function useRequestGenerator() {
  const loaded = useDriver((s) => s.loaded);
  const online = useDriver((s) => s.online);
  const request = useDriver((s) => s.request);
  const hasTrip = useDriver((s) => !!s.trip);
  const tiers = useDriver((s) => s.profile.tiers);
  const offer = useDriver((s) => s.offer);
  const expire = useDriver((s) => s.expire);

  useEffect(() => {
    if (!loaded || !online || request || hasTrip) return;
    const t = setTimeout(() => offer(generateRequest(Math.random, new Date(), tiers)), 4000 + Math.random() * 5000);
    return () => clearTimeout(t);
  }, [loaded, online, request, hasTrip, tiers, offer]);

  const expiresAt = request?.expiresAt;
  useEffect(() => {
    if (!expiresAt) return;
    const t = setTimeout(expire, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [expiresAt, expire]);
}

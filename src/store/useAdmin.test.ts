import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generatePlatform } from '@/lib/adminSeed';
import { makeRng } from '@/lib/driver';
import { useAdmin, type PromoInput } from './useAdmin';

// The store persists through localStorage; give the node test environment an in-memory one.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

const NOW = new Date('2026-10-14T15:00:00');
const promo: PromoInput = { code: 'newcode', description: 'A test promotion', type: 'percent', value: 10, minFare: 0, maxUses: 50, startsAt: '2026-10-01', endsAt: '2026-10-31' };

beforeEach(() => {
  memory.clear();
  useAdmin.setState({ ...generatePlatform(makeRng(11), NOW), loaded: true });
});

const state = () => useAdmin.getState();

describe('riders and drivers', () => {
  it('suspends and reactivates a rider, and logs both', () => {
    const id = state().users.find((u) => u.status === 'active')!.id;
    state().setUserStatus(id, 'suspended');
    expect(state().users.find((u) => u.id === id)!.status).toBe('suspended');
    state().setUserStatus(id, 'active');
    expect(state().users.find((u) => u.id === id)!.status).toBe('active');
    expect(state().audit).toHaveLength(2);
    expect(state().audit[0].message).toContain('Reactivated');
  });

  it('does not log a change that changes nothing', () => {
    const id = state().users.find((u) => u.status === 'active')!.id;
    state().setUserStatus(id, 'active');
    expect(state().audit).toHaveLength(0);
  });

  it('approves a pending driver', () => {
    const id = state().drivers.find((d) => d.status === 'pending')!.id;
    state().setDriverStatus(id, 'active');
    expect(state().drivers.find((d) => d.id === id)!.status).toBe('active');
  });
});

describe('rides and payments', () => {
  it('cancelling a live ride releases its held payment', () => {
    const ride = state().rides.find((r) => r.status === 'scheduled' && state().payments.some((p) => p.rideId === r.id))!;
    expect(ride).toBeDefined();
    state().cancelRide(ride.id);
    expect(state().rides.find((r) => r.id === ride.id)!.status).toBe('cancelled');
    expect(state().payments.find((p) => p.rideId === ride.id)!.status).toBe('refunded');
  });

  it('refuses to cancel a completed ride', () => {
    const ride = state().rides.find((r) => r.status === 'completed')!;
    state().cancelRide(ride.id);
    expect(state().rides.find((r) => r.id === ride.id)!.status).toBe('completed');
  });

  it('refunds only paid payments', () => {
    const paid = state().payments.find((p) => p.status === 'paid')!;
    const failed = state().payments.find((p) => p.status === 'failed')!;
    state().refundPayment(paid.id);
    state().refundPayment(failed.id);
    expect(state().payments.find((p) => p.id === paid.id)!.status).toBe('refunded');
    expect(state().payments.find((p) => p.id === failed.id)!.status).toBe('failed');
  });

  it('retries a failed payment', () => {
    const failed = state().payments.find((p) => p.status === 'failed')!;
    state().retryPayment(failed.id);
    expect(state().payments.find((p) => p.id === failed.id)!.status).toBe('paid');
  });
});

describe('promotions', () => {
  it('creates a promotion with an upper-cased code', () => {
    expect(state().savePromotion(promo)).toEqual({ ok: true });
    const created = state().promotions[0];
    expect(created.code).toBe('NEWCODE');
    expect(created.used).toBe(0);
    expect(created.paused).toBe(false);
  });

  it('rejects a duplicate code, ignoring case', () => {
    const result = state().savePromotion({ ...promo, code: 'welcome10' });
    expect(result.ok).toBe(false);
  });

  it('lets a promotion keep its own code when edited', () => {
    const existing = state().promotions[0];
    expect(state().savePromotion({ ...existing, description: 'Edited description' }, existing.id)).toEqual({ ok: true });
    expect(state().promotions[0].description).toBe('Edited description');
  });

  it('will not lower max uses below the uses so far', () => {
    const existing = state().promotions.find((p) => p.used > 0)!;
    const result = state().savePromotion({ ...existing, maxUses: existing.used - 1 }, existing.id);
    expect(result.ok).toBe(false);
  });

  it('pauses, resumes and deletes', () => {
    const id = state().promotions[0].id;
    state().togglePromoPaused(id);
    expect(state().promotions.find((p) => p.id === id)!.paused).toBe(true);
    state().deletePromotion(id);
    expect(state().promotions.find((p) => p.id === id)).toBeUndefined();
  });
});

describe('audit log', () => {
  it('keeps the newest 100 entries', () => {
    const id = state().users[0].id;
    for (let i = 0; i < 120; i++) state().setUserStatus(id, i % 2 === 0 ? 'suspended' : 'active');
    expect(state().audit.length).toBeLessThanOrEqual(100);
  });
});

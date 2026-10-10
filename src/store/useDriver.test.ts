import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateRequest, makeRng } from '@/lib/driver';
import { useDriver } from './useDriver';

// The store persists through localStorage; give the node test environment an in-memory one.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

const freshRequest = () => generateRequest(makeRng(5), new Date(), ['economy']);

beforeEach(() => {
  memory.clear();
  useDriver.setState({
    loaded: true, online: true, request: null, trip: null, history: [],
    stats: { offered: 0, accepted: 0, cancelled: 0 },
  });
});

describe('ride request lifecycle', () => {
  it('counts an offered request', () => {
    useDriver.getState().offer(freshRequest());
    expect(useDriver.getState().request).not.toBeNull();
    expect(useDriver.getState().stats.offered).toBe(1);
  });

  it('accepting starts a trip heading to pickup', () => {
    useDriver.getState().offer(freshRequest());
    expect(useDriver.getState().accept()).toBe(true);
    const s = useDriver.getState();
    expect(s.request).toBeNull();
    expect(s.trip?.phase).toBe('to_pickup');
    expect(s.stats.accepted).toBe(1);
  });

  it('refuses to accept an expired request', () => {
    useDriver.getState().offer({ ...freshRequest(), expiresAt: Date.now() - 1 });
    expect(useDriver.getState().accept()).toBe(false);
    expect(useDriver.getState().trip).toBeNull();
  });

  it('declining clears the request without starting a trip', () => {
    useDriver.getState().offer(freshRequest());
    useDriver.getState().decline();
    expect(useDriver.getState().request).toBeNull();
    expect(useDriver.getState().trip).toBeNull();
  });
});

describe('trip lifecycle', () => {
  const startTrip = () => {
    useDriver.getState().offer(freshRequest());
    useDriver.getState().accept();
  };

  it('moves through every phase and records the finished trip', () => {
    startTrip();
    useDriver.getState().arrive();
    expect(useDriver.getState().trip?.phase).toBe('at_pickup');
    useDriver.getState().start();
    expect(useDriver.getState().trip?.phase).toBe('in_trip');

    const done = useDriver.getState().complete();
    expect(done?.earning).toBeGreaterThan(0);
    expect(useDriver.getState().trip).toBeNull();
    expect(useDriver.getState().history).toHaveLength(1);
  });

  it('cancelling earns nothing and is counted', () => {
    startTrip();
    useDriver.getState().cancelTrip();
    expect(useDriver.getState().history).toHaveLength(0);
    expect(useDriver.getState().stats.cancelled).toBe(1);
  });

  it('cannot go offline mid-trip', () => {
    startTrip();
    useDriver.getState().setOnline(false);
    expect(useDriver.getState().online).toBe(true);
  });

  it('going offline clears any pending request', () => {
    useDriver.getState().offer(freshRequest());
    useDriver.getState().setOnline(false);
    expect(useDriver.getState().online).toBe(false);
    expect(useDriver.getState().request).toBeNull();
  });
});

describe('demo data', () => {
  it('loads sample trips and clears them again', () => {
    useDriver.getState().loadSample();
    expect(useDriver.getState().history.length).toBeGreaterThan(0);
    useDriver.getState().clearHistory();
    expect(useDriver.getState().history).toHaveLength(0);
  });
});

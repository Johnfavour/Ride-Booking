import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingApi } from './bookingApi';
import { accountApi, DEFAULT_ACCOUNT } from './accountApi';
import { driverApi, DEFAULT_DRIVER } from './driverApi';
import type { NewBooking } from '@/types/booking';

const memory = new Map<string, string>();
vi.stubGlobal('window', {}); // the storage helper only reads when it believes it is in a browser
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});

const place = { label: 'Yaba, Lagos', lat: 6.5, lon: 3.4 };
const input: NewBooking = {
  pickup: place, destination: { ...place, label: 'Lekki, Lagos', lat: 6.4 }, date: '2030-01-01', time: '10:00',
  tier: 'economy', passengers: 1, notes: '', distanceKm: 10, fare: 2000,
};

beforeEach(() => { memory.clear(); vi.useFakeTimers(); });

/** Start a call but don't let its artificial latency elapse. Whatever is stored now survives a reload. */
describe('data is saved before the simulated latency, so a quick reload loses nothing', () => {
  it('creating a booking', async () => {
    const pending = bookingApi.create(input);
    const stored = JSON.parse(memory.get('ridein:bookings:v2')!);
    expect(stored).toHaveLength(1);
    await vi.runAllTimersAsync();
    expect((await pending).id).toBe(stored[0].id);
  });

  it('cancelling a booking', async () => {
    const created = bookingApi.create(input);
    await vi.runAllTimersAsync();
    const { id } = await created;

    const pending = bookingApi.cancel(id);
    expect(JSON.parse(memory.get('ridein:bookings:v2')!)[0].status).toBe('cancelled');
    await vi.runAllTimersAsync();
    await pending;
  });

  it('saving the account and the driver', async () => {
    const a = accountApi.save({ ...DEFAULT_ACCOUNT, profile: { ...DEFAULT_ACCOUNT.profile, name: 'Ada' } });
    expect(JSON.parse(memory.get('ridein:account:v1')!).profile.name).toBe('Ada');
    const d = driverApi.save({ ...DEFAULT_DRIVER, online: true });
    expect(JSON.parse(memory.get('ridein:driver:v1')!).online).toBe(true);
    await vi.runAllTimersAsync();
    await Promise.all([a, d]);
  });

  it('updating a booking that does not exist fails straight away', async () => {
    await expect(bookingApi.update('missing', input)).rejects.toThrow('no longer exists');
  });
});
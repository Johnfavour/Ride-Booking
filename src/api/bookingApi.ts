import type { Booking, NewBooking } from '@/types/booking';
import { read, remove, wait, write } from './storage';

/**
 * Mock API. It persists to localStorage and adds latency so loading and
 * error states are real. When a backend exists, only the api/ folder changes.
 */
const KEY = 'ridein:bookings:v2';

const all = () => read<Booking[]>(KEY, []);

export const bookingApi = {
  async list(): Promise<Booking[]> {
    await wait();
    return all();
  },
  async create(input: NewBooking): Promise<Booking> {
    await wait(600);
    const booking: Booking = { ...input, id: crypto.randomUUID(), status: 'scheduled', createdAt: new Date().toISOString() };
    write(KEY, [booking, ...all()]);
    return booking;
  },
  async update(id: string, input: NewBooking): Promise<Booking> {
    await wait(600);
    const items = all();
    const i = items.findIndex((b) => b.id === id);
    if (i < 0) throw new Error('This booking no longer exists.');
    items[i] = { ...items[i], ...input };
    write(KEY, items);
    return items[i];
  },
  async cancel(id: string): Promise<void> {
    await wait();
    write(KEY, all().map((b) => (b.id === id ? { ...b, status: 'cancelled' as const } : b)));
  },
  async rate(id: string, rating: number): Promise<void> {
    await wait(200);
    write(KEY, all().map((b) => (b.id === id ? { ...b, rating } : b)));
  },
  async remove(id: string): Promise<void> {
    await wait(150);
    write(KEY, all().filter((b) => b.id !== id));
  },
  async restore(booking: Booking): Promise<void> {
    await wait(150);
    write(KEY, [booking, ...all().filter((b) => b.id !== booking.id)]);
  },
  clear() {
    remove(KEY);
  },
};

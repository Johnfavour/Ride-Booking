import type { Booking, NewBooking } from '@/types/booking';
import { read, remove, wait, write } from './storage';

/**
 * Mock API. It persists to localStorage and adds latency so loading and error
 * states are real. Writes happen first and the delay after, like a server that
 * saves before it replies, so a reload straight after an action never loses it.
 * When a backend exists, only the api/ folder changes.
 */
const KEY = 'ridein:bookings:v2';

const all = () => read<Booking[]>(KEY, []);

export const bookingApi = {
  async list(): Promise<Booking[]> {
    await wait();
    return all();
  },
  async create(input: NewBooking): Promise<Booking> {
    const booking: Booking = { ...input, id: crypto.randomUUID(), status: 'scheduled', createdAt: new Date().toISOString() };
    write(KEY, [booking, ...all()]);
    await wait(600);
    return booking;
  },
  async update(id: string, input: NewBooking): Promise<Booking> {
    const items = all();
    const i = items.findIndex((b) => b.id === id);
    if (i < 0) throw new Error('This booking no longer exists.');
    items[i] = { ...items[i], ...input };
    write(KEY, items);
    await wait(600);
    return items[i];
  },
  async cancel(id: string): Promise<void> {
    write(KEY, all().map((b) => (b.id === id ? { ...b, status: 'cancelled' as const } : b)));
    await wait();
  },
  async rate(id: string, rating: number): Promise<void> {
    write(KEY, all().map((b) => (b.id === id ? { ...b, rating } : b)));
    await wait(200);
  },
  async remove(id: string): Promise<void> {
    write(KEY, all().filter((b) => b.id !== id));
    await wait(150);
  },
  async restore(booking: Booking): Promise<void> {
    write(KEY, [booking, ...all().filter((b) => b.id !== booking.id)]);
    await wait(150);
  },
  clear() {
    remove(KEY);
  },
};
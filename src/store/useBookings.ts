import { create } from 'zustand';
import { bookingApi } from '@/api/bookingApi';
import type { Booking, NewBooking } from '@/types/booking';

interface BookingState {
  bookings: Booking[];
  loaded: boolean;
  load: () => Promise<void>;
  add: (input: NewBooking) => Promise<Booking>;
  edit: (id: string, input: NewBooking) => Promise<void>;
  cancel: (id: string) => Promise<void>;
  rate: (id: string, rating: number) => Promise<void>;
  remove: (id: string) => Promise<Booking | undefined>;
  restore: (booking: Booking) => Promise<void>;
}

export const useBookings = create<BookingState>((set, get) => ({
  bookings: [],
  loaded: false,

  async load() {
    if (get().loaded) return;
    set({ bookings: await bookingApi.list(), loaded: true });
  },

  async add(input) {
    const booking = await bookingApi.create(input);
    set((s) => ({ bookings: [booking, ...s.bookings] }));
    return booking;
  },

  async edit(id, input) {
    const updated = await bookingApi.update(id, input);
    set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? updated : b)) }));
  },

  // Optimistic: update the UI first, roll back if the "server" fails.
  async cancel(id) {
    const previous = get().bookings;
    set({ bookings: previous.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)) });
    try {
      await bookingApi.cancel(id);
    } catch (e) {
      set({ bookings: previous });
      throw e;
    }
  },

  async rate(id, rating) {
    const previous = get().bookings;
    set({ bookings: previous.map((b) => (b.id === id ? { ...b, rating } : b)) });
    try {
      await bookingApi.rate(id, rating);
    } catch (e) {
      set({ bookings: previous });
      throw e;
    }
  },

  async remove(id) {
    const previous = get().bookings;
    const removed = previous.find((b) => b.id === id);
    set({ bookings: previous.filter((b) => b.id !== id) });
    try {
      await bookingApi.remove(id);
      return removed;
    } catch (e) {
      set({ bookings: previous });
      throw e;
    }
  },

  async restore(booking) {
    set((s) => ({ bookings: [booking, ...s.bookings] }));
    await bookingApi.restore(booking);
  },
}));

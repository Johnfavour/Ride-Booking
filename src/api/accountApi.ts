import type { AccountData } from '@/types/account';
import { bookingApi } from './bookingApi';
import { read, remove, wait, write } from './storage';

const KEY = 'ridein:account:v1';

export const DEFAULT_ACCOUNT: AccountData = {
  profile: { name: '', email: '', phone: '', emergencyName: '', emergencyPhone: '' },
  settings: { defaultTier: 'economy', defaultPassengers: 1, rideUpdates: true, weatherAlerts: true, promotions: false },
  places: [],
  payments: [{ id: 'cash', kind: 'cash' }],
  defaultPaymentId: 'cash',
  notifications: [],
};

export const accountApi = {
  async load(): Promise<AccountData> {
    await wait(250);
    const stored = read<Partial<AccountData> | null>(KEY, null);
    if (stored) return { ...DEFAULT_ACCOUNT, ...stored };

    const fresh: AccountData = {
      ...DEFAULT_ACCOUNT,
      notifications: [
        {
          id: 'welcome',
          kind: 'system',
          title: 'Welcome to RideIn',
          body: 'Book your first ride and your updates will show up here.',
          createdAt: new Date().toISOString(),
          read: false,
        },
      ],
    };
    write(KEY, fresh);
    return fresh;
  },
  async save(data: AccountData): Promise<void> {
    write(KEY, data); // persist first, then simulate network latency
    await wait(150);
  },
};

/** Wipes every piece of demo data and starts fresh. */
export async function resetAll(): Promise<void> {
  remove(KEY);
  bookingApi.clear();
  await wait(300);
}
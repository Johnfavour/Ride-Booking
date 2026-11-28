import type { DriverData } from '@/types/driver';
import { read, remove, wait, write } from './storage';

const KEY = 'ridein:driver:v1';

export const DEFAULT_DRIVER: DriverData = {
  profile: { name: '', phone: '', email: '', vehicle: '', color: '', plate: '', tiers: ['economy', 'comfort'] },
  online: false,
  history: [],
  stats: { offered: 0, accepted: 0, cancelled: 0 },
  trip: null,
};

/** Mock driver API backed by localStorage. will swap this file for a real backend later. */
export const driverApi = {
  async load(): Promise<DriverData> {
    await wait(250);
    return { ...DEFAULT_DRIVER, ...read<Partial<DriverData>>(KEY, {}) };
  },
  async save(data: DriverData): Promise<void> {
    write(KEY, data);
    await wait(150);
  },
  clear() {
    remove(KEY);
  },
};